// The library's lists overlap: a bossa is among the jazz standards and among the Brazilian tunes. The second
// copy stays in its list, where setlists and favorites may point at it, but all tunes shows the tune once.

import type { Chart } from '../music/chart'
import type { Tune } from '../music/songs'
import { NOTE, notePc } from '../music/transposeChart'
import { nameOf } from './duplicates'

// How a bar looks, or what it is called, does not change what is played
const LOOKS = new Set(['gap', 'rowStart', 'cells', 'section', 'comment', 'lyrics', 'small'])

/** The chords and the form as text, the same in every key: two charts are played alike when these are equal. */
export function harmonyOf(chart: Chart): string {
  let first: number | null = null
  const degree = (note: RegExpExecArray) => {
    const pc = notePc(note[1], note[2])
    first ??= pc
    return `<${(pc - first + 12) % 12}>`
  }
  const relative = (symbol: string) => {
    const root = NOTE.exec(symbol)
    if (!root) return symbol
    const rest = symbol.slice(root[0].length)
    const written = degree(root)
    const slash = rest.lastIndexOf('/')
    const bass = slash < 0 ? null : NOTE.exec(rest.slice(slash + 1))
    // The 9 of "6/9" is no bass note
    return bass && bass[0].length === rest.length - slash - 1 ? `${written}${rest.slice(0, slash)}/${degree(bass)}` : written + rest
  }
  return JSON.stringify([chart.time, chart.bars], (key, value: unknown) =>
    LOOKS.has(key) ? undefined : (key === 'symbol' || key === 'alt') && typeof value === 'string' ? relative(value) : value,
  )
}

/** Marks every tune that an earlier one of the same name already has the chords of. */
export function markTwins(tunes: Tune[]): Tune[] {
  const byName = new Map<string, { first: Chart; harmonies?: Set<string> }>()
  return tunes.map((tune) => {
    const name = nameOf(tune.chart.title)
    const known = byName.get(name)
    if (!known) {
      byName.set(name, { first: tune.chart })
      return tune
    }
    known.harmonies ??= new Set([harmonyOf(known.first)])
    const harmony = harmonyOf(tune.chart)
    if (known.harmonies.has(harmony)) return { ...tune, twin: true }
    known.harmonies.add(harmony)
    return tune
  })
}
