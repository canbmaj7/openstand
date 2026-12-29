// What the tune list can show: everything, a smart list, or a playlist.

import type { TranslateFn, TranslationKey } from '../i18n'
import { FIRST_TUNES, JAM_SESSION, listedIds } from '../library/startingLists'
import type { Tune } from '../music/songs'
import { playlistLabel } from './playlistLabel'

// A view is a playlist's name or one of these, which no playlist can be called
export const ALL = ''
export const FAVORITES = '\0favorites'
export const KNOWN = '\0known'
export const VIEWED = '\0viewed'
export const IMPORTED = '\0imported'
export const EDITED = '\0edited'
export const OWN = '\0own'
export const TRASH = '\0trash'
export const JAM = '\0jam'
export const FIRST = '\0first'

export const SMART_VIEWS = [FAVORITES, KNOWN, VIEWED, IMPORTED, EDITED, OWN] as const
const BUILT_IN_LISTS = ['Exercises']

const LABELS: Record<string, TranslationKey> = {
  [ALL]: 'library.allPlaylists',
  [FAVORITES]: 'library.favorites',
  [KNOWN]: 'library.known',
  [VIEWED]: 'library.viewed',
  [IMPORTED]: 'library.imported',
  [EDITED]: 'library.edited',
  [OWN]: 'library.own',
  [TRASH]: 'library.trash',
  [JAM]: 'library.jamSession',
  [FIRST]: 'library.firstTunes',
}

const EMPTY: Record<string, TranslationKey> = {
  [FAVORITES]: 'library.noFavorites',
  [KNOWN]: 'library.noKnown',
  [VIEWED]: 'library.noViewed',
  [IMPORTED]: 'library.noImported',
  [EDITED]: 'library.noEdited',
  [OWN]: 'library.noOwn',
}

export const viewLabel = (view: string, t: TranslateFn): string => (LABELS[view] ? t(LABELS[view]) : playlistLabel(view, t))
export const emptyMessage = (view: string): TranslationKey => EMPTY[view] ?? 'library.empty'

/** Lists in the order things happened, which sorting would only spoil. */
export const isDated = (view: string): boolean => view === VIEWED || view === IMPORTED || view === EDITED

const playlistOf = (tune: Tune) => tune.playlist ?? 'Tunes'

function byId(tunes: Tune[], ids: string[]): Tune[] {
  const map = new Map(tunes.map((tune) => [tune.id, tune]))
  return ids.flatMap((id) => map.get(id) ?? [])
}

/** Every tune once: see twins.ts. */
export const onceEach = (tunes: Tune[]): Tune[] => tunes.filter((tune) => !tune.twin)

export function tunesIn(view: string, tunes: Tune[], favorites: string[], recents: string[], known: string[] = []): Tune[] {
  switch (view) {
    case ALL:
      return onceEach(tunes)
    case FAVORITES:
      return byId(tunes, favorites)
    case KNOWN:
      return byId(tunes, known)
    case VIEWED:
      return byId(tunes, recents)
    case IMPORTED:
      return tunes.filter((tune) => tune.source === 'import' || tune.source === 'link').sort((a, b) => b.addedAt - a.addedAt)
    case EDITED:
      return tunes.filter((tune) => tune.editedAt).sort((a, b) => b.editedAt! - a.editedAt!)
    case OWN:
      return tunes.filter((tune) => tune.source === 'own')
    case JAM:
    case FIRST: {
      const ids = listedIds(tunes, view === JAM ? JAM_SESSION : FIRST_TUNES)
      return tunes.filter((tune) => ids.has(tune.id))
    }
    default:
      return tunes.filter((tune) => playlistOf(tune) === view)
  }
}

export interface ViewGroups {
  start: string[] // lists to start from
  playlists: string[] // brought in or written by the player
  collections: string[] // the tune library's
  counts: Map<string, number>
}

export function groupViews(tunes: Tune[]): ViewGroups {
  const counts = new Map<string, number>([[ALL, onceEach(tunes).length]])
  const personal = new Map<string, number>() // when each list began
  for (const tune of tunes) {
    const name = playlistOf(tune)
    counts.set(name, (counts.get(name) ?? 0) + 1)
    if (tune.source !== 'example') personal.set(name, Math.min(tune.addedAt, personal.get(name) ?? Infinity))
  }
  const names = [...counts.keys()].filter((name) => name !== ALL)
  const start = BUILT_IN_LISTS.filter((name) => counts.has(name))
  if (counts.has('Jazz standards')) {
    for (const view of [JAM, FIRST]) counts.set(view, tunesIn(view, tunes, [], []).length)
    start.unshift(JAM, FIRST)
  }
  return {
    start,
    // The newest list first. The player's own tunes have a view of their own
    playlists: names.filter((name) => personal.has(name) && name !== 'My tunes').sort((a, b) => personal.get(b)! - personal.get(a)!),
    collections: names.filter((name) => !personal.has(name) && !BUILT_IN_LISTS.includes(name)),
    counts,
  }
}
