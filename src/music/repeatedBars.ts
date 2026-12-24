// Which bars only say again what the bars before them said, so they can be written with a repeat sign.

import type { ChartBar } from './chart'

export type RepeatSign = 'one' | 'two' | 'covered' // the bar before, the two before (drawn over the barline), or the second of those

const says = (bar: ChartBar) => bar.chords.map((c) => `${c.symbol}:${c.beats}:${c.alt ?? ''}`).join(' ')
const starts = (bar: ChartBar) => Boolean(bar.section || bar.repeatStart || bar.ending || bar.coda || bar.segno || bar.time || bar.spacer)
const closes = (bar: ChartBar) => Boolean(bar.repeatEnd || bar.barline || bar.directive || bar.end || bar.spacer)

export function repeatSigns(bars: ChartBar[]): Map<number, RepeatSign> {
  const out = new Map<number, RepeatSign>()
  // The band has to come straight from the bar before, or the sign would point at the wrong bar
  const follows = (i: number) => i > 0 && !starts(bars[i]) && !closes(bars[i - 1])
  for (let i = 1; i < bars.length; i++) {
    if (!bars[i].chords.length || !follows(i)) continue
    if (says(bars[i]) === says(bars[i - 1])) out.set(i, 'one')
    else if (
      i >= 2 && i + 1 < bars.length && follows(i - 1) && follows(i + 1) && !bars[i + 1].rowStart &&
      bars[i - 2].chords.length > 0 && bars[i - 1].chords.length > 0 &&
      says(bars[i]) === says(bars[i - 2]) && says(bars[i + 1]) === says(bars[i - 1])
    ) {
      out.set(i, 'two')
      out.set(++i, 'covered')
    }
  }
  return out
}
