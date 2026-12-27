// Theme mode (System / Paper / Stage) and accent colour persistence

export const THEME_MODES = ['system', 'paper', 'stage'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export const THEME_KEY = 'openstand:theme'
export const DEFAULT_THEME: ThemeMode = 'system'

export const ACCENT_COLORS = ['#F2B84B', '#FFDE3B', '#7CC4A4', '#E58A6B'] as const
export type AccentColor = (typeof ACCENT_COLORS)[number]

export const ACCENT_KEY = 'openstand:accent'
export const DEFAULT_ACCENT: AccentColor = '#F2B84B'

export function parseTheme(value: unknown): ThemeMode {
  if (value === 'paper' || value === 'stage' || value === 'system') return value
  return DEFAULT_THEME
}

export function loadTheme(): ThemeMode {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_THEME
    return parseTheme(localStorage.getItem(THEME_KEY))
  } catch {
    return DEFAULT_THEME
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function parseAccent(value: unknown): AccentColor {
  if (typeof value !== 'string') return DEFAULT_ACCENT
  const upper = value.trim().toUpperCase()
  const match = ACCENT_COLORS.find((c) => c === upper)
  return match ?? DEFAULT_ACCENT
}

export function loadAccent(): AccentColor {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_ACCENT
    return parseAccent(localStorage.getItem(ACCENT_KEY))
  } catch {
    return DEFAULT_ACCENT
  }
}

export function saveAccent(accent: AccentColor): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(ACCENT_KEY, accent)
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function resolveEffectiveTheme(theme: ThemeMode, prefersDark: boolean): 'paper' | 'stage' {
  if (theme === 'paper' || theme === 'stage') return theme
  return prefersDark ? 'stage' : 'paper'
}

export function applyTheme(theme: ThemeMode, accent: AccentColor): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.setProperty('--accent', accent)
}
