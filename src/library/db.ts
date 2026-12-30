// The tune library, stored in the browser (IndexedDB). Nothing leaves the device.

import { sameCharts } from './duplicates'
import { loadFavorites, loadKnown, saveFavorites, saveKnown } from './favorites'
import { loadPracticeLog, mergePracticeLog, savePracticeLog } from './practiceLog'
import { loadTuneNotes, mergeTuneNotes, saveTuneNotes } from './tuneNotes'
import Dexie, { type EntityTable } from 'dexie'
import { mergeSetlists, type ParsedBackup, type RestoreSummary } from '../formats/backup'
import { mapStyle } from '../formats/ireal'
import type { Chart } from '../music/chart'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { isLibraryTune } from './tuneLibrary'
import type { SheetMusic } from './sheetMusic'
import type { Take } from './takes'
import { mergeMyStyles } from './myStyles'
import { tellOtherTabs } from './otherTabs'

export interface TrashedTune {
  id: string
  tune: Tune
  deletedAt: number
}

const TRASH_DAYS = 30

/** A tune's chart as it was before it was edited. */
export interface TuneVersion {
  id: string
  tuneId: string
  savedAt: number // when this chart was replaced
  chart: Chart
}

const VERSIONS_KEPT = 12

export const db = new Dexie('openstand') as Dexie & {
  tunes: EntityTable<Tune, 'id'>
  setlists: EntityTable<Setlist, 'id'>
  takes: EntityTable<Take, 'id'>
  sheets: EntityTable<SheetMusic, 'tuneId'>
  trash: EntityTable<TrashedTune, 'id'>
  versions: EntityTable<TuneVersion, 'id'>
}

db.version(1).stores({ tunes: 'id, playlist, addedAt' })
db.version(2).stores({ tunes: 'id, playlist, addedAt', setlists: 'id, updatedAt' })
db.version(3).stores({ tunes: 'id, playlist, addedAt', setlists: 'id, updatedAt', takes: 'id, tuneId' })
db.version(4).stores({ tunes: 'id, playlist, addedAt', setlists: 'id, updatedAt', takes: 'id, tuneId', sheets: 'tuneId' })
db.version(5).stores({ tunes: 'id, playlist, addedAt', setlists: 'id, updatedAt', takes: 'id, tuneId', sheets: 'tuneId', trash: 'id, deletedAt' })
db.version(6).stores({ tunes: 'id, playlist, addedAt', setlists: 'id, updatedAt', takes: 'id, tuneId', sheets: 'tuneId', trash: 'id, deletedAt', versions: 'id, tuneId' })

export type { Setlist }

export const STORAGE_ERROR = "Couldn't save to this browser's storage."

export async function loadTunes(): Promise<Tune[]> {
  try {
    const tunes = await db.tunes.orderBy('addedAt').toArray()
    // Imported tunes follow the current style mapping, so new styles reach tunes imported earlier
    return tunes.map((t) =>
      t.chart.sourceStyle ? { ...t, chart: { ...t.chart, style: mapStyle(t.chart.sourceStyle, t.chart.time) } } : t,
    )
  } catch {
    return []
  }
}

// A stable id from the chart's content, so importing the same tune twice doesn't duplicate it
export async function chartId(chart: Chart): Promise<string> {
  // Space between rows was not always read from imports; without it a tune still finds the copy already here
  const data = new TextEncoder().encode(JSON.stringify(chart, (key, value: unknown) => (key === 'gap' ? undefined : value)))
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return Array.from(hash.slice(0, 9), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function addTunes(
  charts: Chart[],
  source: Tune['source'],
  playlist: string,
  onError?: (message: string) => void,
): Promise<Tune[]> {
  const now = Date.now()
  const tunes = await Promise.all(
    charts.map(
      async (chart, i): Promise<Tune> => ({
        // An import finds itself again by what is in it. Two tunes begun from the same form are two tunes, though.
        id: source === 'own' ? `own-${now.toString(36)}-${i}-${Math.random().toString(36).slice(2, 10)}` : await chartId(chart),
        chart,
        source,
        playlist,
        addedAt: now + i,
      }),
    ),
  )
  try {
    await db.tunes.bulkPut(tunes)
    tellOtherTabs('tunes')
  } catch {
    onError?.(STORAGE_ERROR)
  }
  return tunes
}

/** The tunes of a link. One the player has already, exactly as it is, is that one and stays where it is. */
export async function addSharedTunes(charts: Chart[], others: Tune[], onError?: (message: string) => void): Promise<Tune[]> {
  const here = sameCharts(charts, [...others, ...(await loadTunes())])
  const missing = charts.filter((_, i) => !here[i])
  const added = missing.length ? await addTunes(missing, 'link', 'Shared with me', onError) : []
  let next = 0
  return here.map((tune) => tune ?? added[next++])
}

async function moveToTrash(find: () => Promise<Tune[]>): Promise<void> {
  try {
    await db.transaction('rw', db.tunes, db.trash, async () => {
      const tunes = await find()
      const deletedAt = Date.now()
      await db.trash.bulkPut(tunes.map((tune) => ({ id: tune.id, tune, deletedAt })))
      await db.tunes.bulkDelete(tunes.map((tune) => tune.id))
    })
    tellOtherTabs('tunes')
  } catch {
    // Storage may be closed or unavailable
  }
}

export const removePlaylist = (playlist: string): Promise<void> => moveToTrash(() => db.tunes.where('playlist').equals(playlist).toArray())

export const removeTunes = (ids: string[]): Promise<void> => moveToTrash(() => db.tunes.where('id').anyOf(ids).toArray())

/** Deleted tunes, the latest first. After a month they are gone for good. */
export async function loadTrash(): Promise<TrashedTune[]> {
  try {
    await db.trash.where('deletedAt').below(Date.now() - TRASH_DAYS * 86_400_000).delete()
    return await db.trash.orderBy('deletedAt').reverse().toArray()
  } catch {
    return []
  }
}

/** Puts tunes back; one that has been added again meanwhile keeps its newer version. */
export async function restoreTrash(ids: string[]): Promise<void> {
  try {
    await db.transaction('rw', db.tunes, db.trash, async () => {
      const items = (await db.trash.bulkGet(ids)).filter((item) => item !== undefined)
      const present = await db.tunes.bulkGet(items.map((item) => item.id))
      await db.tunes.bulkPut(items.filter((_, i) => !present[i]).map((item) => item.tune))
      await db.trash.bulkDelete(ids)
    })
    tellOtherTabs('tunes')
  } catch {
    // Storage may be closed or unavailable
  }
}

export async function emptyTrash(): Promise<void> {
  try {
    await db.trash.clear()
  } catch {
    // Storage may be closed or unavailable
  }
}

/** Saves a tune of the player. The library's own are never written over: a change to one is saved as a copy. */
export async function saveTune(tune: Tune, onError?: (message: string) => void): Promise<boolean> {
  if (isLibraryTune(tune.id)) throw new Error('Library tunes are saved as a copy')
  try {
    await db.tunes.put(tune)
    tellOtherTabs('tunes')
    return true
  } catch {
    onError?.(STORAGE_ERROR)
    return false
  }
}

/** The charts a tune had before, the latest first. */
export async function loadVersions(tuneId: string): Promise<TuneVersion[]> {
  try {
    const found = await db.versions.where('tuneId').equals(tuneId).toArray()
    return found.sort((a, b) => b.savedAt - a.savedAt)
  } catch {
    return []
  }
}

/** Keeps the chart an edit is about to replace; the oldest ones make room. */
export async function keepVersion(tune: Tune, now = Date.now()): Promise<void> {
  try {
    await db.versions.put({ id: `${tune.id}:${now}`, tuneId: tune.id, savedAt: now, chart: tune.chart })
    const old = (await loadVersions(tune.id)).slice(VERSIONS_KEPT)
    if (old.length) await db.versions.bulkDelete(old.map((v) => v.id))
  } catch {
    // Storage may be closed or unavailable; the edit itself is still saved
  }
}

export async function loadSetlists(onError?: (message: string) => void): Promise<Setlist[]> {
  try {
    return await db.setlists.orderBy('updatedAt').reverse().toArray()
  } catch {
    onError?.(STORAGE_ERROR)
    return []
  }
}

export async function saveSetlist(setlist: Setlist, onError?: (message: string) => void): Promise<boolean> {
  try {
    await db.setlists.put(setlist)
    tellOtherTabs('setlists')
    return true
  } catch {
    onError?.(STORAGE_ERROR)
    return false
  }
}

export async function removeSetlist(id: string, onError?: (message: string) => void): Promise<boolean> {
  try {
    await db.setlists.delete(id)
    tellOtherTabs('setlists')
    return true
  } catch {
    onError?.(STORAGE_ERROR)
    return false
  }
}

export async function restoreBackup(backup: ParsedBackup, onError?: (message: string) => void): Promise<RestoreSummary> {
  // Compute SHA-256 chart ids before opening the Dexie transaction so async crypto never stalls IDB.
  const computed = await Promise.all(backup.tunes.map(async (bt) => ({ bt, newId: await chartId(bt.chart) })))

  try {
    const { tunesAdded, tunesSkipped, setlistsAdded, setlistsSkipped, idMap } = await db.transaction(
      'rw',
      db.tunes,
      db.setlists,
      async () => {
        const existingTunes = await db.tunes.toArray()
        const existingById = new Map(existingTunes.map((t) => [t.id, t]))
        const existingIds = new Set(existingById.keys())
        const idMap = new Map<string, string>()
        const tunesToAdd: Tune[] = []
        let added = 0
        let skipped = 0

        for (const { bt, newId } of computed) {
          const existingSameId = bt.id ? existingById.get(bt.id) : undefined
          if (bt.id && existingSameId && JSON.stringify(existingSameId.chart) === JSON.stringify(bt.chart)) {
            idMap.set(bt.id, bt.id)
            skipped++
            continue
          }
          if (bt.id) idMap.set(bt.id, newId)
          if (existingIds.has(newId)) {
            skipped++
            continue
          }
          existingIds.add(newId)
          tunesToAdd.push({
            id: newId,
            chart: bt.chart,
            source: bt.source,
            ...(bt.playlist !== undefined ? { playlist: bt.playlist } : {}),
            addedAt: bt.addedAt,
          })
          added++
        }

        const existingSetlists = await db.setlists.toArray()
        const setlistMerge = mergeSetlists(existingSetlists, backup.setlists, idMap)

        if (tunesToAdd.length) await db.tunes.bulkPut(tunesToAdd)
        if (setlistMerge.toAdd.length) await db.setlists.bulkPut(setlistMerge.toAdd)

        return {
          tunesAdded: added,
          tunesSkipped: skipped,
          setlistsAdded: setlistMerge.added,
          setlistsSkipped: setlistMerge.skipped,
          idMap,
        }
      },
    )

    const styleMerge = mergeMyStyles(backup.styles)
    if (backup.favorites) {
      saveFavorites([...new Set([...loadFavorites(), ...backup.favorites.map((id) => idMap.get(id) ?? id)])])
    }
    if (backup.known) saveKnown([...new Set([...loadKnown(), ...backup.known.map((id) => idMap.get(id) ?? id)])])
    if (backup.practiceLog) savePracticeLog(mergePracticeLog(loadPracticeLog(), backup.practiceLog, idMap))
    if (backup.notes) saveTuneNotes(mergeTuneNotes(loadTuneNotes(), backup.notes, idMap))
    tellOtherTabs('tunes')
    tellOtherTabs('setlists')
    return {
      tunes: { added: tunesAdded, skipped: tunesSkipped, invalid: backup.invalidTunes },
      setlists: { added: setlistsAdded, skipped: setlistsSkipped },
      styles: { added: styleMerge.added, skipped: styleMerge.skipped },
    }
  } catch {
    onError?.(STORAGE_ERROR)
    throw new Error(STORAGE_ERROR)
  }
}
