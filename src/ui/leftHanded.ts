// Whether fretboards are drawn for a left-handed player.

const KEY = 'openstand:left-handed'
let known: boolean | undefined

export function loadLeftHanded(): boolean {
  if (known === undefined) {
    try {
      known = localStorage.getItem(KEY) === 'on'
    } catch {
      known = false
    }
  }
  return known
}

export function saveLeftHanded(on: boolean): void {
  known = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Storage may be disabled in private browsing
  }
}
