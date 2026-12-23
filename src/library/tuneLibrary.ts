// The tune library that comes with the app: chord charts in one text file, downloaded after the app has
// opened and read a few tunes at a time, so the stand never waits for it.

import { parseSong } from '../formats/ireal'
import type { Chart } from '../music/chart'
import type { Tune } from '../music/songs'

const LIBRARY_URL = '/library/tunes.txt'
const LAST_LIBRARY_TUNE = 'openstand:last-library-tune'
const SLICE_MS = 12 // reading pauses after this long, to leave the page responsive

export const isLibraryTune = (id: string) => id.startsWith('lib-')

// The same tune keeps its id in every version of the file: tempo, key and setlists hang on it
function tuneKey(title: string, composer: string | undefined): string {
  let a = 0x811c9dc5
  let b = 0x1b873593
  for (const char of `${title}|${composer ?? ''}`) {
    const c = char.codePointAt(0)!
    a = Math.imul(a ^ c, 0x01000193)
    b = Math.imul(b ^ c, 0x85ebca6b)
  }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).padStart(12, '0')
}

/** One tune of the library file; null when it can't be read. */
export function readSong(song: string, playlist: string): Tune | null {
  const chart = parseSong(song)
  return chart && { id: `lib-${tuneKey(chart.title, chart.composer)}`, chart, source: 'example', playlist, addedAt: 0 }
}

/** Reads the library file: one playlist per line, tunes separated by "===", the playlist's name last. */
export async function readLibrary(
  text: string,
  pause: () => Promise<void> = () => Promise.resolve(),
  onFirst?: (tunes: Tune[]) => void, // the first playlist, while the rest is still being read
): Promise<Tune[]> {
  const tunes: Tune[] = []
  const seen = new Map<string, number>()
  let since = performance.now()
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const songs = line.split('===')
    const playlist = songs.pop()!
    for (const song of songs) {
      const tune = readSong(song, playlist)
      if (!tune) continue
      const n = (seen.get(tune.id) ?? 0) + 1
      seen.set(tune.id, n)
      tunes.push(n > 1 ? { ...tune, id: `${tune.id}-${n}` } : tune)
      if (performance.now() - since > SLICE_MS) {
        await pause()
        since = performance.now()
      }
    }
    if (onFirst && tunes.length) {
      onFirst([...tunes])
      onFirst = undefined
    }
  }
  return tunes
}

/** Downloads and reads the library; an empty list when offline and not cached yet. */
export async function loadTuneLibrary(onFirst?: (tunes: Tune[]) => void): Promise<Tune[]> {
  try {
    const res = await fetch(LIBRARY_URL)
    if (!res.ok) return []
    return await readLibrary(await res.text(), () => new Promise((resolve) => setTimeout(resolve)), onFirst)
  } catch {
    return []
  }
}

const sameTune = (chart: Chart) => `${chart.title}|${chart.composer ?? ''}`.toLowerCase()

/** The library without the tunes the user has imported themselves, so nothing is listed twice. */
export function withoutImported(library: Tune[], tunes: readonly Tune[]): Tune[] {
  const imported = new Set(tunes.filter((t) => t.source === 'import').map((t) => sameTune(t.chart)))
  return imported.size ? library.filter((t) => !imported.has(sameTune(t.chart))) : library
}

// The last library tune opened is kept whole, so the app opens on it before the library has loaded
export function rememberLibraryTune(tune: Tune): void {
  try {
    if (isLibraryTune(tune.id)) localStorage.setItem(LAST_LIBRARY_TUNE, JSON.stringify(tune))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function recallLibraryTune(): Tune[] {
  try {
    const tune = JSON.parse(localStorage.getItem(LAST_LIBRARY_TUNE) ?? 'null') as Tune | null
    return tune && isLibraryTune(tune.id) && Array.isArray(tune.chart?.bars) ? [tune] : []
  } catch {
    return []
  }
}
