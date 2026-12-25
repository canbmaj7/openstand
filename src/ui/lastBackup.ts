// When the library was last saved to a file: a browser may clear what a page keeps, so it is worth knowing.

const KEY = 'openstand:last-backup'

export function saveLastBackup(now = Date.now()): void {
  try {
    localStorage.setItem(KEY, String(now))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function loadLastBackup(): Date | null {
  try {
    const at = Number(localStorage.getItem(KEY))
    return at > 0 ? new Date(at) : null
  } catch {
    return null
  }
}
