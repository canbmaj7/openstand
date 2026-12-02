// Show or hide the lyrics line under the bars (Aa menu); kept between visits

const SHOW_LYRICS_KEY = 'openstand:show-lyrics'

export function loadShowLyrics(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true
    return localStorage.getItem(SHOW_LYRICS_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveShowLyrics(show: boolean): void {
  try {
    if (show) localStorage.removeItem(SHOW_LYRICS_KEY)
    else localStorage.setItem(SHOW_LYRICS_KEY, 'off')
  } catch {
    // Storage may be disabled in private browsing
  }
}
