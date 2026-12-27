const KEY = 'openstand:tune-list'

/** Whether the list of tunes is shown beside the chart. */
export function loadListOpen(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'closed'
  } catch {
    return true
  }
}

export function saveListOpen(open: boolean): void {
  try {
    localStorage.setItem(KEY, open ? 'open' : 'closed')
  } catch {
    // Storage may be disabled in private browsing
  }
}
