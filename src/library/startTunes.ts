// What the start page shows before the whole library has been downloaded: the tunes played last, kept in this
// browser, or on a first visit the first four to learn, kept here too (a test checks that they are the library's own).

import type { Tune } from '../music/songs'
import { OPENING_TUNE } from './openingTune'
import type { PracticeLog } from './practiceLog'
import { firstTunes } from './startingLists'
import { isLibraryTune, readSong } from './tuneLibrary'

const KEY = 'openstand:start-tunes'
export const START_ROWS = 4

const SONGS = [
  'Blue Bossa=Dorham Kenny==Bossa Nova=C-==1r34LbKcu7KQyX7-7XyQX9b7G|QyX7hDZLl cKQyX7-FZL lcKyQ|C-C44T[-C|QyEb-7X|QyX7hDZL lcKQXy7^bD|QyX7bA|QyG7b9XZL lc7XyQ|Dh7 G7b9 Z==0=0',
  'Blue Monk=Monk Thelonious==Medium Swing=Bb==1r34LbKcu7cKQyXb7XyQ lcKQyX7bEZL lKcQyX7bB|QyX7bE|LZBb7B44T[l LZF7XyQKcl LZBb7XyQKcl  Z==0=0',
  "Now's The Time=Parker Charlie==Medium Swing=F==1r34LbKcu7QyX7F7XyQ|oB|QyX7bBZL7F -7C|QyX7F|QyX7bB7XyQ|F44T[|A-7 D7LZG-7XyQ|C7XyQ|F7 D7LZG-7 C7 Z==0=0",
]
export const FIRST_FOUR: Tune[] = [OPENING_TUNE, ...SONGS.map((song) => readSong(song, OPENING_TUNE.playlist!)!)]

/** Library tunes that can be opened before the library is in. */
export function recallStartTunes(): Tune[] {
  let kept: Tune[] = []
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (Array.isArray(saved)) kept = (saved as Tune[]).filter((t) => t && isLibraryTune(String(t.id)) && Array.isArray(t.chart?.bars))
  } catch {
    // Storage may be disabled in private browsing
  }
  return [...kept, ...FIRST_FOUR.filter((t) => !kept.some((k) => k.id === t.id))]
}

export function rememberStartTunes(rows: Tune[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows.filter((t) => isLibraryTune(t.id))))
  } catch {
    // Storage may be full, or disabled in private browsing
  }
}

/**
 * The tunes played last, or the first ones to learn. Null while one of them may still come with the library:
 * the rows appear once and stay as they are.
 */
export function startTunes(tunes: Tune[], log: PracticeLog, complete: boolean): Tune[] | null {
  const byId = new Map(tunes.map((t) => [t.id, t]))
  const rows: Tune[] = []
  for (const [id] of Object.entries(log).sort(([, a], [, b]) => b.last - a.last)) {
    const tune = byId.get(id)
    if (tune) rows.push(tune)
    else if (!complete && isLibraryTune(id)) return null // otherwise it was deleted
    if (rows.length === START_ROWS) break
  }
  return rows.length ? rows : firstTunes(tunes, START_ROWS)
}
