// Show or hide the staff with the melody; kept between visits

const SHOW_MELODY_KEY = 'openstand:show-melody'

export function loadShowMelody(): boolean {
  try {
    return localStorage.getItem(SHOW_MELODY_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveShowMelody(show: boolean): void {
  try {
    if (show) localStorage.removeItem(SHOW_MELODY_KEY)
    else localStorage.setItem(SHOW_MELODY_KEY, 'off')
  } catch {
    // Storage may be disabled in private browsing
  }
}
