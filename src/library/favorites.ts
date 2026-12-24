// Favourite tunes, by id, the newest first. Kept in this browser.

export const FAVORITES_KEY = 'openstand:favorites'

export function parseFavorites(raw: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string'))] : []
  } catch {
    return []
  }
}

export function loadFavorites(): string[] {
  try {
    return parseFavorites(localStorage.getItem(FAVORITES_KEY))
  } catch {
    return []
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export const toggleFavorite = (ids: string[], id: string): string[] => (ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids])
