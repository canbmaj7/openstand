// What the player writes down for themselves about a tune. Kept in this browser, and in backups.

export type TuneNotes = Record<string, string> // by tune id

const KEY = 'openstand:tune-notes'
const LONGEST = 4000

export function parseTuneNotes(raw: string | null): TuneNotes {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== '')
        .map(([id, text]) => [id, text.slice(0, LONGEST)]),
    )
  } catch {
    return {}
  }
}

export function loadTuneNotes(): TuneNotes {
  try {
    return parseTuneNotes(localStorage.getItem(KEY))
  } catch {
    return {}
  }
}

/** False when the browser has no room for it. */
export function saveTuneNotes(notes: TuneNotes): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes))
    return true
  } catch {
    return false
  }
}

export function saveTuneNote(id: string, text: string): boolean {
  const { [id]: _, ...rest } = loadTuneNotes()
  return saveTuneNotes(text.trim() ? { ...rest, [id]: text.slice(0, LONGEST) } : rest)
}

/** Notes from a backup; where both have one, what is written here now stays. */
export function mergeTuneNotes(notes: TuneNotes, restored: TuneNotes, ids: ReadonlyMap<string, string>): TuneNotes {
  return { ...Object.fromEntries(Object.entries(restored).map(([id, text]) => [ids.get(id) ?? id, text])), ...notes }
}
