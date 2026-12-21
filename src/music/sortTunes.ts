import type { Tune } from './songs'

export type TuneSort = 'title' | 'composer' | 'style' | 'key'

const VALID_SORTS = new Set<TuneSort>(['title', 'composer', 'style', 'key'])

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i') // Turkish: "isik" finds "Işık"

/** Return true if a tune's title, composer, or resolved style name matches the search query. */
export function tuneMatchesQuery(tune: Tune, query: string, styleNameOf: (t: Tune) => string): boolean {
  const q = fold(query.trim())
  if (!q) return true
  if (fold(`${tune.chart.title} ${tune.chart.composer ?? ''} ${styleNameOf(tune)}`).includes(q)) return true
  // A few letters or more also find a tune by its words, even across bars
  return q.length >= 3 && lyricsText(tune).includes(q)
}

const lyricsCache = new WeakMap<object, string>()

function lyricsText(tune: Tune): string {
  const { chart } = tune
  let text = lyricsCache.get(chart)
  if (text === undefined) {
    text = fold(
      chart.bars
        .map((b) => b.lyrics?.trim() ?? '')
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' '),
    )
    lyricsCache.set(chart, text)
  }
  return text
}

/** Normalize an untrusted sort value (e.g. from localStorage) to a valid TuneSort. */
export function parseTuneSort(value: unknown): TuneSort {
  return typeof value === 'string' && VALID_SORTS.has(value as TuneSort) ? (value as TuneSort) : 'title'
}

// One collator for all comparisons: far faster than localeCompare on a library of thousands
const compareText = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }).compare

/** Return a new array of tunes sorted by title, composer, style, or key. */
export function sortTunes(tunes: readonly Tune[], sort: TuneSort, styleNameOf: (t: Tune) => string): Tune[] {
  return [...tunes].sort((a, b) => {
    if (sort === 'composer') {
      const ca = (a.chart.composer ?? '').trim()
      const cb = (b.chart.composer ?? '').trim()
      if (!ca && cb) return 1
      if (ca && !cb) return -1
      if (ca && cb) {
        const diff = compareText(ca, cb)
        if (diff !== 0) return diff
      }
    } else if (sort === 'style') {
      const diff = compareText(styleNameOf(a), styleNameOf(b))
      if (diff !== 0) return diff
    } else if (sort === 'key') {
      const keyDiff = (((a.chart.key % 12) + 12) % 12) - (((b.chart.key % 12) + 12) % 12)
      if (keyDiff !== 0) return keyDiff
      const modeDiff = (a.chart.minor ? 1 : 0) - (b.chart.minor ? 1 : 0)
      if (modeDiff !== 0) return modeDiff
    }
    return compareText(a.chart.title, b.chart.title)
  })
}
