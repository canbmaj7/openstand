import type { Chart } from '../music/chart'
import { keyPrefersFlats, noteName } from '../music/chords'

/** A form on GitHub about a chart of the library, with the tune and the bar filled in. The player sends it. */
export function reportUrl(chart: Chart, bar: number | null): string {
  const key = `${noteName(chart.key, keyPrefersFlats(chart.key))} ${chart.minor ? 'minor' : 'major'}`
  const url = new URL('https://github.com/canbmaj7/openstand/issues/new')
  url.searchParams.set('template', 'chords.yml')
  url.searchParams.set('title', `Wrong chord: ${chart.title}`)
  url.searchParams.set('tune', [chart.title, chart.composer, key].filter(Boolean).join(', '))
  const shown = bar === null ? undefined : chart.bars[bar]
  if (shown && !shown.spacer) {
    // Numbered as on the chart
    url.searchParams.set('bar', `Bar ${bar! + 1}: ${shown.chords.map((c) => c.symbol).join(' ') || 'no chord written'}`)
  }
  return url.href
}
