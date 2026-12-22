// Silent bars: the whole band stops for a few bars, drums and click too, and the player keeps the time alone.

import type { BreakSpan } from './breaks'
import { toTicks } from './events'
import type { Bar } from './timeline'

/** How many bars are silent: the last of every four, the last two of every four, or the last four of every eight. */
export type SilentBars = 1 | 2 | 4

export function markSilence(bars: Bar[], silent: SilentBars): Bar[] {
  const round = silent === 4 ? 8 : 4
  let n = 0
  return bars.map((bar) => {
    if (bar.measure < 0 || bar.intro) return bar
    return n++ % round >= round - silent ? { ...bar, silent: true as const } : bar
  })
}

// Notes for the next bar may come a hair early
const EARLY = 24

export function silentSpans(bars: Bar[]): BreakSpan[] {
  return bars
    .filter((bar) => bar.silent)
    .map((bar) => ({ hit: toTicks(bar.start) - EARLY - 1, silent: toTicks(bar.start), end: toTicks(bar.start + bar.beats) - EARLY }))
}
