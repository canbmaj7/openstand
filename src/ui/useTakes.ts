import { useCallback, useEffect, useRef, useState } from 'react'
import type { TakeMix } from '../audio/takeMix'
import { closeMicrophone, openMicrophone, type RunningTake } from '../audio/takeRecorder'
import type { Player } from '../audio/player'
import { loadTakes, removeTake, saveTake, type Take } from '../library/takes'

const SHORTEST = 3 // seconds: a false start isn't kept
const HEADPHONES_KEY = 'openstand:headphones'

interface TakesNow {
  player: () => Player | null
  playing: boolean
  tuneId: string
  title: string
  bpm: number
}

export interface Takes {
  takes: Take[]
  armed: boolean // records whenever the band plays
  recording: boolean
  headphones: boolean // the band can't be heard by the microphone, so it is mixed in
  problem: 'microphone' | 'storage' | null
  arm: (on: boolean) => void
  setHeadphones: (on: boolean) => void
  remove: (id: string) => void
  mix: (take: Take, mix: TakeMix) => void
}

function loadHeadphones(): boolean {
  try {
    return localStorage.getItem(HEADPHONES_KEY) === 'on'
  } catch {
    return false
  }
}

export function useTakes(now: TakesNow): Takes {
  const { playing, tuneId } = now
  const [list, setList] = useState<{ tuneId: string; takes: Take[] }>({ tuneId: '', takes: [] })
  const [mic, setMic] = useState<MediaStream | null>(null)
  const [recording, setRecording] = useState(false)
  const [headphones, setHeadphonesState] = useState(loadHeadphones)
  const [problem, setProblem] = useState<Takes['problem']>(null)
  const latest = useRef({ ...now, headphones })
  useEffect(() => {
    latest.current = { ...now, headphones }
  })

  const reload = useCallback(async (id: string) => {
    const takes = await loadTakes(id)
    if (latest.current.tuneId === id) setList({ tuneId: id, takes })
  }, [])
  useEffect(() => {
    void loadTakes(tuneId).then((takes) => {
      if (latest.current.tuneId === tuneId) setList({ tuneId, takes })
    })
  }, [tuneId])

  // The microphone stays open while armed and is let go right after
  useEffect(() => {
    if (!mic) return
    return () => closeMicrophone(mic)
  }, [mic])

  useEffect(() => {
    const player = latest.current.player()
    if (!mic || !playing || !player) return
    const { title, bpm, headphones: withBand } = latest.current
    let take: RunningTake | null = null
    try {
      take = player.record(mic, withBand)
    } catch {
      take = null
    }
    if (!take) return
    const running = take
    const createdAt = Date.now()
    setRecording(true)
    return () => {
      setRecording(false)
      void running.stop().then(async ({ blob, seconds, parts }) => {
        if (seconds < SHORTEST || !blob.size) return
        try {
          await saveTake({ id: crypto.randomUUID(), tuneId, title, createdAt, seconds, bpm, blob, ...(parts ? { parts } : {}) })
        } catch {
          setProblem('storage')
        }
        await reload(tuneId)
      })
    }
  }, [mic, playing, tuneId, reload])

  const arm = (on: boolean) => {
    setProblem(null)
    if (!on) {
      setMic(null)
      return
    }
    openMicrophone().then(setMic, () => setProblem('microphone'))
  }

  const setHeadphones = (on: boolean) => {
    setHeadphonesState(on)
    try {
      localStorage.setItem(HEADPHONES_KEY, on ? 'on' : 'off')
    } catch {
      // Storage may be disabled in private browsing
    }
  }

  const remove = (id: string) => {
    void removeTake(id)
      .catch(() => setProblem('storage'))
      .then(() => reload(latest.current.tuneId))
  }

  return {
    takes: list.tuneId === tuneId ? list.takes : [],
    armed: mic !== null,
    recording,
    headphones,
    problem,
    arm,
    setHeadphones,
    remove,
    mix: (take, mix) => void saveTake({ ...take, mix }).catch(() => setProblem('storage')),
  }
}
