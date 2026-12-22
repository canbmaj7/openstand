const KEY = 'openstand:list-width'
export const LIST_WIDTH = { min: 220, usual: 272, max: 560 }

export const within = (width: number) => Math.round(Math.max(LIST_WIDTH.min, Math.min(LIST_WIDTH.max, width)))

export function loadListWidth(): number {
  try {
    const saved = Number(localStorage.getItem(KEY))
    return saved ? within(saved) : LIST_WIDTH.usual
  } catch {
    return LIST_WIDTH.usual
  }
}

export function saveListWidth(width: number): void {
  try {
    localStorage.setItem(KEY, String(width))
  } catch {
    // Storage may be disabled in private browsing
  }
}
