type Side = 'tune-list' | 'play-panel' | 'panel-more'

/** Whether a part of the screen beside the chart is shown. */
export function loadOpen(side: Side, fallback = true): boolean {
  try {
    const saved = localStorage.getItem(`openstand:${side}`)
    return saved === null ? fallback : saved === 'open'
  } catch {
    return fallback
  }
}

export function saveOpen(side: Side, open: boolean): void {
  try {
    localStorage.setItem(`openstand:${side}`, open ? 'open' : 'closed')
  } catch {
    // Storage may be disabled in private browsing
  }
}
