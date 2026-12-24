// The tunes opened lately, by id, the newest first. Kept in this browser.

export const RECENTS_KEY = 'openstand:recent-tunes'
const MOST = 50

export function loadRecents(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string').slice(0, MOST) : []
  } catch {
    return []
  }
}

export function addRecent(ids: string[], id: string): string[] {
  if (ids[0] === id) return ids
  const next = [id, ...ids.filter((x) => x !== id)].slice(0, MOST)
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(next))
  } catch {
    // Storage may be disabled in private browsing
  }
  return next
}
