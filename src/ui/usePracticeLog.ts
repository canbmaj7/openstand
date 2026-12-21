import { useCallback, useEffect, useRef, useState } from 'react'
import { addPractice, loadPracticeLog, savePracticeLog, type PracticeLog } from '../library/practiceLog'

const SAVE_EVERY = 15_000
const LONGEST_GAP = 90 // seconds: a page asleep for longer wasn't being practised with
const SHORTEST = 10 // seconds: a quick listen isn't practice

export interface PracticeNow {
  playing: boolean
  tuneId: string
  bpm: number
  key: number // concert
  chorus: number // choruses finished in this performance
  looping: boolean // a looped passage counts as time, not as choruses
}

/** Keeps the practice log while the band plays. */
export function usePracticeLog(now: PracticeNow): { log: PracticeLog; reload: () => void } {
  const [log, setLog] = useState(loadPracticeLog)
  const nowRef = useRef(now)
  useEffect(() => {
    nowRef.current = now
  })

  const { playing, tuneId } = now
  useEffect(() => {
    if (!playing) return
    let since = performance.now()
    let seconds = 0
    let counted = 0
    let started = false
    let latest = nowRef.current

    const save = () => {
      const time = performance.now()
      seconds += Math.min(LONGEST_GAP, (time - since) / 1000)
      since = time
      // On the way out the ref may already hold the next tune
      if (nowRef.current.tuneId === tuneId && nowRef.current.playing) latest = nowRef.current
      if (!started && seconds < SHORTEST) return
      started = true
      const choruses = latest.looping ? 0 : Math.max(0, latest.chorus - counted)
      counted = Math.max(counted, latest.chorus)
      // Read again: another tab may have written in the meantime
      const next = addPractice(loadPracticeLog(), tuneId, { seconds, choruses, bpm: latest.bpm, key: latest.key }, Date.now())
      seconds = 0
      savePracticeLog(next)
      setLog(next)
    }
    const watch = window.setInterval(() => {
      if (nowRef.current.tuneId === tuneId && nowRef.current.playing) latest = nowRef.current
    }, 250)
    const timer = window.setInterval(save, SAVE_EVERY)
    window.addEventListener('pagehide', save)
    return () => {
      window.clearInterval(watch)
      window.clearInterval(timer)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [playing, tuneId])

  const reload = useCallback(() => setLog(loadPracticeLog()), [])
  return { log, reload }
}
