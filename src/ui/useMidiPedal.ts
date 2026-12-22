import { useCallback, useEffect, useRef, useState } from 'react'
import {
  assignPedal,
  createPressReader,
  loadPedalSettings,
  PEDAL_ACTIONS,
  savePedalSettings,
  type PedalAction,
  type PedalSettings,
} from './midiPedal'

export interface MidiPedal extends PedalSettings {
  devices: string[]
  refused: boolean // the browser or the player said no to MIDI
  learning: PedalAction | null // waiting for a press to assign
  setOn: (on: boolean) => void
  learn: (action: PedalAction | null) => void
}

export function useMidiPedal(onPress: (action: PedalAction) => void): MidiPedal {
  const [settings, setSettings] = useState(loadPedalSettings)
  const [devices, setDevices] = useState<string[]>([])
  const [refused, setRefused] = useState(false)
  const [learning, setLearning] = useState<PedalAction | null>(null)
  const latest = useRef({ settings, learning, onPress })
  useEffect(() => {
    latest.current = { settings, learning, onPress }
  })

  const update = useCallback((next: PedalSettings) => {
    setSettings(next)
    savePedalSettings(next)
  }, [])

  const { on } = settings
  useEffect(() => {
    if (!on) return
    let active = true
    let access: MIDIAccess | null = null
    const readers = new Map<string, ReturnType<typeof createPressReader>>()

    const connect = () => {
      if (!active || !access) return
      const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected')
      for (const input of inputs) {
        const read = readers.get(input.id) ?? createPressReader()
        readers.set(input.id, read)
        input.onmidimessage = (event) => {
          const source = event.data && read(event.data)
          if (!source) return
          const now = latest.current
          if (now.learning) {
            update({ ...now.settings, map: assignPedal(now.settings.map, now.learning, source) })
            setLearning(null)
            return
          }
          const action = PEDAL_ACTIONS.find((a) => now.settings.map[a] === source)
          if (action) now.onPress(action)
        }
      }
      setDevices(inputs.map((input) => input.name ?? 'MIDI'))
    }

    navigator.requestMIDIAccess?.().then(
      (granted) => {
        if (!active) return
        access = granted
        setRefused(false)
        access.onstatechange = connect
        connect()
      },
      () => {
        if (active) setRefused(true)
      },
    )
    return () => {
      active = false
      if (!access) return
      access.onstatechange = null
      for (const input of access.inputs.values()) input.onmidimessage = null
    }
  }, [on, update])

  const setOn = (next: boolean) => {
    setLearning(null)
    setRefused(false)
    if (!next) setDevices([])
    update({ ...settings, on: next })
  }

  return { ...settings, devices, refused, learning, setOn, learn: setLearning }
}
