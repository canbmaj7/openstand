const KEY = 'openstand:list-width'
export const LIST_WIDTH = { min: 220, max: 760 }

export const within = (width: number) => Math.round(Math.max(LIST_WIDTH.min, Math.min(LIST_WIDTH.max, width)))

/** The width until the player drags the edge: all five columns where the window has room for them. */
export const usualListWidth = (windowWidth: number) => Math.round(Math.max(272, Math.min(520, windowWidth * 0.3875 - 224)))

/** The width the player chose, or null. */
export function loadListWidth(): number | null {
  try {
    const saved = Number(localStorage.getItem(KEY))
    return saved ? within(saved) : null
  } catch {
    return null
  }
}

export function saveListWidth(width: number | null): void {
  try {
    if (width === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, String(width))
  } catch {
    // Storage may be disabled in private browsing
  }
}
