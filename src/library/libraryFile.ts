// The library file is downloaded once and kept in this browser. Its address and its check both come from what is
// in it: a new version is downloaded when there is one, and a copy that was damaged is downloaded again.
// Tunes the player has saved are elsewhere (db.ts) and never touched here.

const CACHE = 'library'
const PATH = '/library/tunes.txt'
const VERSION: string = __LIBRARY_VERSION__ // SHA-256 of the file this version of the app came with
const ADDRESS = `${PATH}?v=${VERSION.slice(0, 12)}`

async function isWhole(text: string): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return true // not on an address without https
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') === VERSION
}

async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(CACHE)
  } catch {
    return null // private browsing, or no https
  }
}

let loading: Promise<string | null> | null = null

/** The text of the library; null when it is neither here nor to be had. */
export function loadLibraryFile(): Promise<string | null> {
  loading ??= load().finally(() => (loading = null))
  return loading
}

async function load(): Promise<string | null> {
  const cache = await openCache()
  const kept = await cache?.match(ADDRESS).catch(() => undefined)
  if (kept) {
    const text = await kept.text().catch(() => '')
    if (await isWhole(text)) return text
    await cache?.delete(ADDRESS).catch(() => false)
  }

  let text: string | null = null
  try {
    const res = await fetch(ADDRESS, { cache: kept ? 'reload' : 'default' })
    if (res.ok) text = await res.text()
  } catch {
    // Offline
  }
  if (text !== null) {
    if (cache && (await isWhole(text))) {
      const older = (await cache.keys().catch(() => [])).filter((r) => !r.url.endsWith(ADDRESS))
      try {
        await cache.put(ADDRESS, new Response(text))
        await Promise.all(older.map((r) => cache.delete(r)))
        await caches.delete('tune-library') // where it was kept before
      } catch {
        // Storage may be full; it is downloaded again next time
      }
    }
    return text
  }

  // Offline right after an update: the version before it is better than nothing
  try {
    const older = await caches.match(PATH, { ignoreSearch: true })
    return older ? await older.text() : null
  } catch {
    return null
  }
}
