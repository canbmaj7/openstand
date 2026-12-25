// Pure data types and operations for user-created setlists.

import type { Chart } from './chart'
import { keyPrefersFlats, noteName } from './chords'

export interface Setlist {
  id: string
  name: string
  tuneIds: string[]
  updatedAt: number
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createSetlist(name: string, id = newId(), now = Date.now()): Setlist {
  return {
    id,
    name: name.trim() || 'Untitled setlist',
    tuneIds: [],
    updatedAt: now,
  }
}

export function addTune(setlist: Setlist, id: string): Setlist {
  if (setlist.tuneIds.includes(id)) return setlist
  return { ...setlist, tuneIds: [...setlist.tuneIds, id] }
}

export const addTunes = (setlist: Setlist, ids: string[]): Setlist => ids.reduce(addTune, setlist)

export function removeAt(setlist: Setlist, index: number): Setlist {
  if (index < 0 || index >= setlist.tuneIds.length) return setlist
  return { ...setlist, tuneIds: setlist.tuneIds.filter((_, i) => i !== index) }
}

/** Puts a tune back where it was taken from. */
export function insertAt(setlist: Setlist, tuneId: string, index: number): Setlist {
  if (setlist.tuneIds.includes(tuneId)) return setlist
  return { ...setlist, tuneIds: setlist.tuneIds.toSpliced(index, 0, tuneId) }
}

const NAME_MAX = 80

/** The name, numbered when another setlist already has it. */
export function freeName(name: string, others: readonly Setlist[]): string {
  const base = name.trim().slice(0, NAME_MAX).trim()
  const taken = new Set(others.map((s) => s.name.toLowerCase()))
  if (!taken.has(base.toLowerCase())) return base
  for (let n = 2; ; n++) {
    const next = `${base.slice(0, NAME_MAX - ` ${n}`.length).trim()} ${n}`
    if (!taken.has(next.toLowerCase())) return next
  }
}

export function move(setlist: Setlist, from: number, to: number): Setlist {
  if (from === to || from < 0 || from >= setlist.tuneIds.length || to < 0 || to >= setlist.tuneIds.length) {
    return setlist
  }
  const tuneIds = [...setlist.tuneIds]
  const [item] = tuneIds.splice(from, 1)
  tuneIds.splice(to, 0, item)
  return { ...setlist, tuneIds }
}

/** The setlists as the player arranged them; one made since then stands on top. */
export function arranged(setlists: readonly Setlist[], order: readonly string[]): Setlist[] {
  const place = new Map(order.map((id, i) => [id, i]))
  return [...setlists].sort((a, b) => (place.get(a.id) ?? -1) - (place.get(b.id) ?? -1))
}

export type SetlistSort = 'title' | 'composer' | 'style' | 'tempo' | 'key'

/** The setlist put in order; tunes that are not in the library any more stay at the end. */
export function sorted(setlist: Setlist, tunes: { id: string; chart: Chart }[], by: SetlistSort): Setlist {
  const charts = new Map(tunes.map((tune) => [tune.id, tune.chart]))
  const text = (c: Chart) =>
    by === 'tempo' ? String(c.bpm) : by === 'key' ? `${String(c.key).padStart(2, '0')}${c.minor ? 1 : 0}` : ((by === 'title' ? c.title : by === 'composer' ? c.composer : (c.sourceStyle ?? c.style)) ?? '\uffff')
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const known = setlist.tuneIds.filter((id) => charts.has(id))
  const order = known.sort((a, b) => collator.compare(text(charts.get(a)!), text(charts.get(b)!)) || collator.compare(charts.get(a)!.title, charts.get(b)!.title))
  return { ...setlist, tuneIds: [...order, ...setlist.tuneIds.filter((id) => !charts.has(id))] }
}

// With repeat, the tune after the last one is the first one again
export function nextTuneId(setlist: Setlist, currentId: string, repeat = false): string | null {
  const index = setlist.tuneIds.indexOf(currentId)
  if (index === -1) return null
  if (index + 1 >= setlist.tuneIds.length) return repeat ? setlist.tuneIds[0] : null
  return setlist.tuneIds[index + 1]
}

export function prevTuneId(setlist: Setlist, currentId: string): string | null {
  const index = setlist.tuneIds.indexOf(currentId)
  if (index <= 0) return null
  return setlist.tuneIds[index - 1]
}

/** Pick the next unplayed tune id (excluding currentId), starting a new round once all have played. */
export function nextShuffledTuneId(
  tuneIds: string[],
  currentId: string,
  played: ReadonlySet<string>,
  random = Math.random,
): { nextId: string | null; played: Set<string> } {
  const uniqueIds = [...new Set(tuneIds)]
  const pool = uniqueIds.filter((id) => id !== currentId)
  if (pool.length === 0) return { nextId: null, played: new Set() }

  const uniqueSet = new Set(uniqueIds)
  const nextPlayed = new Set([...played].filter((id) => uniqueSet.has(id)))
  if (uniqueSet.has(currentId)) nextPlayed.add(currentId)

  const pick = (items: string[]) => {
    const idx = Math.min(items.length - 1, Math.max(0, Math.floor(random() * items.length)))
    return items[idx]
  }

  const unplayed = pool.filter((id) => !nextPlayed.has(id))
  if (unplayed.length > 0) {
    const nextId = pick(unplayed)
    nextPlayed.add(nextId)
    return { nextId, played: nextPlayed }
  }

  const nextId = pick(pool)
  return { nextId, played: new Set([nextId]) }
}

/** The setlist as plain text, to send to the band: "1. Blue Bossa (Kenny Dorham), Cm". */
export function setlistText(name: string, charts: Chart[]): string {
  const lines = charts.map((c, i) => `${i + 1}. ${c.title}${c.composer ? ` (${c.composer})` : ''}, ${noteName(c.key, keyPrefersFlats(c.key))}${c.minor ? 'm' : ''}`)
  return [name, '', ...lines].join('\n')
}
