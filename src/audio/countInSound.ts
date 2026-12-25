import type { DrumName } from '../styles/drums'

const DRUMS = ['sidestick', 'hhPedal', 'claves', 'cowbell'] as const satisfies readonly DrumName[]

/** What the click can use: 'key' only makes sense before the tune. */
export const DRUM_CLICKS: readonly (typeof DRUMS)[number][] = DRUMS
export const COUNT_IN_SOUNDS = [...DRUMS, 'key'] as const
export type CountInSound = (typeof COUNT_IN_SOUNDS)[number]

const KEY = 'openstand:count-in-sound'

export const parseCountInSound = (value: string | null): CountInSound => COUNT_IN_SOUNDS.find((s) => s === value) ?? 'sidestick'

export function loadCountInSound(): CountInSound {
  try {
    return parseCountInSound(localStorage.getItem(KEY))
  } catch {
    return 'sidestick'
  }
}

export function saveCountInSound(sound: CountInSound): void {
  try {
    localStorage.setItem(KEY, sound)
  } catch {
    // Storage may be disabled in private browsing
  }
}
