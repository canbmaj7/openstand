import type { ClickBeats } from '../engine/click'

const CLICK_BEATS_KEY = 'openstand:click-beats'

export function loadClickBeats(): ClickBeats {
  try {
    return localStorage.getItem(CLICK_BEATS_KEY) === 'backbeat' ? 'backbeat' : 'all'
  } catch {
    return 'all'
  }
}

export function saveClickBeats(beats: ClickBeats): void {
  try {
    localStorage.setItem(CLICK_BEATS_KEY, beats)
  } catch {
    // Storage may be disabled in private browsing
  }
}
