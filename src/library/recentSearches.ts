// What was searched for when a tune was found, the newest first. Kept in this browser.

const KEY = 'openstand:recent-searches'
const MOST = 8

export function loadSearches(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((q): q is string => typeof q === 'string').slice(0, MOST) : []
  } catch {
    return []
  }
}

/** Remembers a search that led to a tune. */
export function addSearch(query: string): void {
  const q = query.trim()
  if (q.length < 2) return
  const next = [q, ...loadSearches().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MOST)
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function clearSearches(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Storage may be disabled in private browsing
  }
}
