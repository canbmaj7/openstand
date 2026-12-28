export interface SideWidth {
  at: 'left' | 'right'
  min: number
  max: number
  within: (width: number) => number
  load: () => number | null // the width the player chose, or null
  save: (width: number | null) => void
}

function sideWidth(key: string, at: 'left' | 'right', min: number, max: number): SideWidth {
  const within = (width: number) => Math.round(Math.max(min, Math.min(max, width)))
  return {
    at,
    min,
    max,
    within,
    load: () => {
      try {
        const saved = Number(localStorage.getItem(key))
        return saved ? within(saved) : null
      } catch {
        return null
      }
    },
    save: (width) => {
      try {
        if (width === null) localStorage.removeItem(key)
        else localStorage.setItem(key, String(width))
      } catch {
        // Storage may be disabled in private browsing
      }
    },
  }
}

export const LIST_WIDTH = sideWidth('openstand:list-width', 'left', 240, 1100)
export const PANEL_WIDTH = sideWidth('openstand:panel-width', 'right', 270, 480)
export const USUAL_PANEL_WIDTH = 300

/** The width until the player drags the edge: all five columns where the window has room for them. */
export const usualListWidth = (windowWidth: number) => Math.round(Math.max(272, Math.min(520, windowWidth * 0.3875 - 224)))
