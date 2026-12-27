// Where a visit begins on a wide screen: on the start page. A reload, by the player or for a new version,
// stays where it was, which is why this is kept for the tab only.

const PLACE_KEY = 'openstand:place'

export function beginsAtStart(): boolean {
  try {
    return sessionStorage.getItem(PLACE_KEY) !== 'tune'
  } catch {
    return true
  }
}

export function savePlace(atStart: boolean): void {
  try {
    sessionStorage.setItem(PLACE_KEY, atStart ? 'start' : 'tune')
  } catch {
    // Storage may be disabled in private browsing
  }
}
