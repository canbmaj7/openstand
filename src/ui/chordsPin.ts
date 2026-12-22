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

export interface ChordsSize {
  width: number
  height: number
}

const SIZE_KEY = 'openstand:chords-size'
export const USUAL_SIZE: ChordsSize = { width: 356, height: 480 }

export const sizeWithin = ({ width, height }: ChordsSize): ChordsSize => ({
  width: Math.round(Math.max(300, Math.min(820, width))),
  height: Math.round(Math.max(200, Math.min(1000, height))),
})

export function loadChordsSize(): ChordsSize {
  try {
    const saved = JSON.parse(localStorage.getItem(SIZE_KEY) ?? 'null') as Partial<ChordsSize> | null
    return Number.isFinite(saved?.width) && Number.isFinite(saved?.height) ? sizeWithin(saved as ChordsSize) : USUAL_SIZE
  } catch {
    return USUAL_SIZE
  }
}

export function saveChordsSize(size: ChordsSize): void {
  try {
    localStorage.setItem(SIZE_KEY, JSON.stringify(size))
  } catch {
    // Storage may be disabled in private browsing
  }
}
