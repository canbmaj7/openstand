// The columns of the tune list: which of them there is room for, and how wide each is.

import type { TuneSort } from '../music/sortTunes'

export const COLUMNS: TuneSort[] = ['title', 'composer', 'style', 'tempo', 'key']
/** With less room the last of these goes first; the title and the key are always there. */
const WANTED: TuneSort[] = ['title', 'key', 'composer', 'style', 'tempo']

export const LEAST: Record<TuneSort, number> = { title: 110, composer: 60, style: 60, tempo: 46, key: 38 }
/** What a column asks for until the player gives it a width; the title and those two share what is left. */
const USUAL: Record<TuneSort, number> = { title: 150, composer: 104, style: 96, tempo: 46, key: 38 }
const SHARE: Partial<Record<TuneSort, number>> = { title: 35, composer: 24, style: 22 }
export const MOST = 420
export const GAP = 10

export type Widths = Partial<Record<TuneSort, number>> // of the columns the player has moved

export function visibleColumns(room: number, chosen: Widths, first: readonly TuneSort[] = []): TuneSort[] {
  let left = room + GAP
  const shown = new Set<TuneSort>()
  for (const column of [...new Set<TuneSort>(['title', 'key', ...first, ...WANTED])]) {
    left -= (column === 'title' ? USUAL.title : (chosen[column] ?? USUAL[column])) + GAP
    if (left < 0 && shown.size > 1 && !first.includes(column)) break
    shown.add(column)
  }
  return COLUMNS.filter((column) => shown.has(column))
}

/** The widths as a grid. The title takes what the others leave, so the row is always full. */
export function columnGrid(columns: readonly TuneSort[], chosen: Widths): string {
  return columns
    .map((column) => {
      if (column !== 'title' && chosen[column]) return `minmax(${LEAST[column]}px, ${chosen[column]}px)`
      return SHARE[column] ? `minmax(0, ${SHARE[column]}fr)` : `${USUAL[column]}px`
    })
    .join(' ')
}

const STORE = 'openstand:list-columns'

export function loadWidths(): Widths {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, unknown>
    return Object.fromEntries(COLUMNS.flatMap((c) => (typeof saved[c] === 'number' ? [[c, within(c, saved[c])]] : []))) as Widths
  } catch {
    return {}
  }
}

export function saveWidths(widths: Widths): void {
  try {
    if (Object.keys(widths).length) localStorage.setItem(STORE, JSON.stringify(widths))
    else localStorage.removeItem(STORE)
  } catch {
    // Storage may be disabled in private browsing
  }
}

export const within = (column: TuneSort, width: number) => Math.round(Math.max(LEAST[column], Math.min(MOST, width)))

/** The width the longest of these needs, as the row writes them. */
export function widthOf(texts: Iterable<string>, font: string): number {
  const pen = document.createElement('canvas').getContext('2d')
  if (!pen) return 0
  pen.font = font
  let most = 0
  for (const text of new Set(texts)) most = Math.max(most, pen.measureText(text).width)
  return Math.ceil(most) + 3
}
