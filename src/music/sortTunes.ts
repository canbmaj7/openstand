import type { Tune } from './songs'

export type TuneSort = 'title' | 'composer' | 'style' | 'tempo' | 'key'

const VALID_SORTS = new Set<TuneSort>(['title', 'composer', 'style', 'tempo', 'key'])

// Japanese kana one way: half and full width, hiragana and katakana, and the voicing marks put back on
const kana = (s: string) =>
  s
    .replace(/[\u3040-\u30ff][\u3099\u309a]/g, (c) => c.normalize('NFC'))
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/・/g, '')

const fold = (s: string) =>
  kana(s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''))
    .toLowerCase()
    .replace(/ı/g, 'i') // Turkish: "isik" finds "Işık"

// Apostrophes vanish (dont = Don't); other signs only part words
export const plain = (s: string) =>
  fold(s)
    .replace(/['’‘`]/g, '')
    .replace(/[^\p{L}\p{N}#]+/gu, ' ')
    .trim()

interface SearchText {
  title: string
  all: string // title, composer and style
  style: string
}

// Folding thousands of titles again for every letter typed is what made typing slow
const searchCache = new WeakMap<Tune, SearchText>()

function searchText(tune: Tune, style: string): SearchText {
  let text = searchCache.get(tune)
  if (!text || text.style !== style) {
    const title = plain(tune.chart.title)
    text = { title, style, all: `${title} ${plain(tune.chart.composer ?? '')} ${plain(style)}` }
    searchCache.set(tune, text)
  }
  return text
}

/**
 * Return true if every word of the query is in a tune's title, composer or style, in any order, or
 * the whole of it in the lyrics. `whole` looks for the query only as it is written: a search for
 * chords (C F G) would otherwise find every tune with those letters.
 */
export function tuneMatchesQuery(tune: Tune, query: string, styleNameOf: (t: Tune) => string, whole = false): boolean {
  const q = plain(query)
  if (!q) return fold(query.trim()) === ''
  const { all } = searchText(tune, styleNameOf(tune))
  if (whole ? all.includes(q) : q.split(' ').every((word) => (word.length < 3 ? ` ${all}`.includes(` ${word}`) : all.includes(word)))) return true
  // A few letters or more also find a tune by its words, even across bars
  const line = fold(query.trim())
  return line.length >= 3 && lyricsText(tune).includes(line)
}

/** One letter wrong, missing, too many, or two swapped. */
function nearly(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y)
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2))
}

/** For a search that found nothing: the same words, each with a slip of the finger allowed. */
export function tuneNearlyMatches(tune: Tune, query: string, styleNameOf: (t: Tune) => string): boolean {
  const words = plain(query).split(' ')
  if (!words.some((w) => w.length >= 4)) return false
  const { all } = searchText(tune, styleNameOf(tune))
  const here = all.split(' ')
  return words.every((word) => (word.length < 4 ? ` ${all}`.includes(` ${word}`) : all.includes(word) || here.some((h) => nearly(word, h))))
}

/** How well the title answers the query, 0 being best: the title itself, its beginning, a part of it, its words, or something else. */
export function matchRank(tune: Tune, query: string, styleNameOf: (t: Tune) => string): number {
  const q = plain(query)
  const { title } = searchText(tune, styleNameOf(tune))
  if (title === q || title === `${q} the` || title === `the ${q}`) return 0
  if (title.startsWith(q)) return 1
  if (` ${title}`.includes(` ${q}`)) return 2
  return q.split(' ').every((word) => title.includes(word)) ? 3 : 4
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

/** Return a new array of tunes sorted by title, composer, style, tempo, or key. */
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
    } else if (sort === 'tempo') {
      if (a.chart.bpm !== b.chart.bpm) return a.chart.bpm - b.chart.bpm
    } else if (sort === 'key') {
      const keyDiff = (((a.chart.key % 12) + 12) % 12) - (((b.chart.key % 12) + 12) % 12)
      if (keyDiff !== 0) return keyDiff
      const modeDiff = (a.chart.minor ? 1 : 0) - (b.chart.minor ? 1 : 0)
      if (modeDiff !== 0) return modeDiff
    }
    return compareText(a.chart.title, b.chart.title)
  })
}
