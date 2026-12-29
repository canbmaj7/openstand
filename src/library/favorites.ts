// Favourite tunes, and those the player knows by heart: ids, the newest first. Kept in this browser.

export const FAVORITES_KEY = 'openstand:favorites'
export const KNOWN_KEY = 'openstand:known'

export function parseFavorites(raw: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string'))] : []
  } catch {
    return []
  }
}

function load(key: string): string[] {
  try {
    return parseFavorites(localStorage.getItem(key))
  } catch {
    return []
  }
}

function save(key: string, ids: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export const loadFavorites = () => load(FAVORITES_KEY)
export const saveFavorites = (ids: string[]) => save(FAVORITES_KEY, ids)
export const loadKnown = () => load(KNOWN_KEY)
export const saveKnown = (ids: string[]) => save(KNOWN_KEY, ids)

/** Marks tunes, or takes the mark off them. */
export function mark(ids: string[], changed: string[], on: boolean): string[] {
  if (!on) return ids.filter((id) => !changed.includes(id))
  return [...changed.filter((id) => !ids.includes(id)), ...ids]
}

export const toggleFavorite = (ids: string[], id: string): string[] => mark(ids, [id], !ids.includes(id))
