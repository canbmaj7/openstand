// Which tunes of an import are in the library already.

import type { Chart } from '../music/chart'
import type { Tune } from '../music/songs'

export type Known = 'same' | 'version' // the same chart, or another chart of a tune with this name

export const nameOf = (title: string) => title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
// Only the music: the space above a row and the name of the style are not a different chart
const musicOf = (chart: Chart) => JSON.stringify([chart.key, chart.bars], (key, value: unknown) => (key === 'gap' ? undefined : value))

/** The chart as text whatever the order of its fields. A style that came with an import is read anew from its name in the source. */
const wholeOf = (chart: Chart) =>
  JSON.stringify({ ...chart, style: chart.sourceStyle ? undefined : chart.style }, (key, value: unknown) => {
    if (key === 'gap') return undefined
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return value
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
  })

/** For each chart the tune that is exactly it, when there is one. */
export function sameCharts(charts: Chart[], tunes: Tune[]): (Tune | undefined)[] {
  const titles = new Set(charts.map((c) => c.title))
  const here = new Map<string, Tune>()
  for (const tune of tunes) {
    if (!titles.has(tune.chart.title)) continue
    const whole = wholeOf(tune.chart)
    if (!here.has(whole)) here.set(whole, tune)
  }
  return charts.map((chart) => here.get(wholeOf(chart)))
}

export function knownCharts(charts: Chart[], tunes: Tune[]): (Known | null)[] {
  const byName = new Map<string, Chart[]>()
  const wanted = new Set(charts.map((c) => nameOf(c.title)))
  for (const { chart } of tunes) {
    const name = nameOf(chart.title)
    if (!wanted.has(name)) continue
    byName.set(name, [...(byName.get(name) ?? []), chart])
  }
  return charts.map((chart) => {
    const here = byName.get(nameOf(chart.title))
    if (!here) return null
    const music = musicOf(chart)
    return here.some((other) => musicOf(other) === music) ? 'same' : 'version'
  })
}
