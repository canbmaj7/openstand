// Everything the app keeps in this browser, packed up at one address and unpacked at another.
// Unlike a backup it is a full copy: recordings, sheet music, deleted tunes and settings too, with their ids.

import { db } from '../library/db'
import { loadFavorites, parseFavorites, saveFavorites } from '../library/favorites'
import { mergeMyStyles } from '../library/myStyles'
import { loadPracticeLog, mergePracticeLog, parsePracticeLog, savePracticeLog } from '../library/practiceLog'
import { loadTuneNotes, mergeTuneNotes, parseTuneNotes, saveTuneNotes } from '../library/tuneNotes'
import { normalizeLab, type LabStyle } from '../styles/lab'

const PREFIX = 'openstand:'
export const MOVED_KEY = 'openstand:moved'

export interface Belongings {
  settings: Record<string, string>
  tables: Record<string, unknown[]>
}

function settingKeys(): string[] {
  return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => k.startsWith(PREFIX) && k !== MOVED_KEY)
}

export async function hasBelongings(): Promise<boolean> {
  if (settingKeys().length) return true
  const counts = await Promise.all(db.tables.map((table) => table.count()))
  return counts.some((n) => n > 0)
}

export async function pack(): Promise<Belongings> {
  const settings = Object.fromEntries(settingKeys().map((k) => [k, localStorage.getItem(k) ?? '']))
  const tables = Object.fromEntries(await Promise.all(db.tables.map(async (table) => [table.name, await table.toArray()] as const)))
  return { settings, tables }
}

function parseStyles(raw: string): LabStyle[] {
  try {
    return (JSON.parse(raw) as unknown[]).map(normalizeLab).filter((s): s is LabStyle => s !== null)
  } catch {
    return []
  }
}

const SAME_IDS = new Map<string, string>()

// Lists that grow with use are joined
const JOIN: Record<string, (raw: string) => void> = {
  'openstand:favorites': (raw) => saveFavorites([...new Set([...loadFavorites(), ...parseFavorites(raw)])]),
  'openstand:my-styles': (raw) => mergeMyStyles(parseStyles(raw)),
  'openstand:practice-log': (raw) => savePracticeLog(mergePracticeLog(loadPracticeLog(), parsePracticeLog(raw), SAME_IDS)),
  'openstand:tune-notes': (raw) => saveTuneNotes(mergeTuneNotes(loadTuneNotes(), parseTuneNotes(raw), SAME_IDS)),
}

/** Adds what isn't here yet; anything already at this address stays as it is. Throws if the browser can't keep it all. */
export async function unpack({ settings, tables }: Belongings): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = tables[table.name] ?? []
      const key = table.schema.primKey.keyPath as string
      const here = new Set(await table.toCollection().primaryKeys())
      await table.bulkAdd(rows.filter((row) => !here.has((row as Record<string, string>)[key])))
    }
  })
  for (const [key, value] of Object.entries(settings)) {
    if (!key.startsWith(PREFIX) || key === MOVED_KEY) continue
    if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
    else JOIN[key]?.(value)
  }
}
