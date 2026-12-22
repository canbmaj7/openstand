// A MIDI foot controller (or any pad or key) for playing, turning the page and tapping the tempo.
// Each action listens for one message, on any channel, that the player assigns by pressing the pedal.

export type PedalAction = 'toggle' | 'next' | 'previous' | 'tap' | 'loop'
export const PEDAL_ACTIONS: readonly PedalAction[] = ['toggle', 'next', 'previous', 'tap', 'loop']
export type PedalMap = Partial<Record<PedalAction, string>> // action -> "cc 64", "note 60", "program 3"

export interface PedalSettings {
  on: boolean
  map: PedalMap
}

const PEDAL_KEY = 'openstand:midi-pedal'
const SOURCE = /^(cc|note|program) (\d{1,3})$/

export function parsePedalSettings(raw: string | null): PedalSettings {
  const out: PedalSettings = { on: false, map: {} }
  try {
    const data = JSON.parse(raw ?? '{}') as { on?: unknown; map?: Record<string, unknown> } | null
    out.on = data?.on === true
    for (const action of PEDAL_ACTIONS) {
      const source = data?.map?.[action]
      if (typeof source === 'string' && SOURCE.test(source)) out.map[action] = source
    }
  } catch {
    // Broken settings: start again
  }
  return out
}

export function loadPedalSettings(): PedalSettings {
  try {
    return parsePedalSettings(localStorage.getItem(PEDAL_KEY))
  } catch {
    return parsePedalSettings(null)
  }
}

export function savePedalSettings(settings: PedalSettings): void {
  try {
    localStorage.setItem(PEDAL_KEY, JSON.stringify(settings))
  } catch {
    // Storage may be disabled in private browsing
  }
}

/** One source does one thing: assigning it takes it away from the action that had it. */
export function assignPedal(map: PedalMap, action: PedalAction, source: string): PedalMap {
  const rest = Object.fromEntries(Object.entries(map).filter(([, s]) => s !== source))
  return { ...rest, [action]: source }
}

/** Reads a device's messages and names each press once; releases and the way up of an expression pedal are silent. */
export function createPressReader(): (data: ArrayLike<number>) => string | null {
  const down = new Set<string>()
  return (data) => {
    const [status, number, value = 0] = Array.from(data)
    const kind = status & 0xf0
    if (kind === 0xc0) return `program ${number}`
    if (kind === 0x90) return value > 0 ? `note ${number}` : null
    if (kind !== 0xb0 || number >= 120) return null // from 120 up: channel mode messages
    const key = `${status} ${number}`
    if (value < 64) {
      down.delete(key)
      return null
    }
    if (down.has(key)) return null
    down.add(key)
    return `cc ${number}`
  }
}

export const midiSupported = (): boolean => typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator
