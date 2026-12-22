// Whether the chords window stays on screen while the player does other things.

const KEY = 'openstand:chords-pinned'

export function loadChordsPinned(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

export function saveChordsPinned(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Storage may be disabled in private browsing
  }
}
