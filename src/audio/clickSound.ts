import type { ClickSound } from '../engine/click'
import { COUNT_IN_SOUNDS } from './countInSound'

export const CLICK_SOUNDS: readonly ClickSound[] = ['metronome', ...COUNT_IN_SOUNDS]

const KEY = 'openstand:click-sound'

export const parseClickSound = (value: string | null): ClickSound => CLICK_SOUNDS.find((s) => s === value) ?? 'metronome'

export function loadClickSound(): ClickSound {
  try {
    return parseClickSound(localStorage.getItem(KEY))
  } catch {
    return 'metronome'
  }
}

export function saveClickSound(sound: ClickSound): void {
  try {
    localStorage.setItem(KEY, sound)
  } catch {
    // Storage may be disabled in private browsing
  }
}
