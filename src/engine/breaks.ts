// A bar marked "Break": the band plays the first beat together, then leaves the bar to the soloist.

import type { Chart } from '../music/chart'
import { toTicks, type NoteEvent } from './events'
import type { Timeline } from './timeline'

// It may stand next to another note: "Break, 3x"
export const isBreak = (text: string | undefined) => (text ?? '').split(/[,;]/).some((part) => /^\W*((drum|solo|band)\s+)?break\W*$/i.test(part))

export interface BreakSpan {
  hit: number // the last tick a note of the first beat may start on
  silent: number // everything has stopped by now
  end: number // the band is back
}

export function breakSpans(chart: Chart, timeline: Timeline): BreakSpan[] {
  if (!chart.bars.some((bar) => isBreak(bar.comment))) return []
  return (timeline.measures ?? timeline.bars)
    .filter((span) => span.measure >= 0 && isBreak(chart.bars[span.measure]?.comment))
    .map((span) => ({
      hit: toTicks(span.start + 0.12),
      silent: toTicks(span.start + 0.5),
      // The first notes of the next bar may come a hair early
      end: toTicks(span.start + span.beats) - 24,
    }))
}

/** The part with its breaks: only first-beat notes sound in them, and nothing rings on into the silence. */
export function withBreaks(events: NoteEvent[], breaks: BreakSpan[]): NoteEvent[] {
  if (!breaks.length) return events
  return events.flatMap((event) => {
    const inside = breaks.find((b) => event.tick < b.end && event.tick + event.duration > b.silent)
    if (!inside) return breaks.some((b) => event.tick > b.hit && event.tick < b.end) ? [] : [event]
    return event.tick > inside.hit ? [] : [{ ...event, duration: Math.max(1, inside.silent - event.tick) }]
  })
}

/** The sustain pedal comes up when the band stops. */
export function pedalWithBreaks(pedal: { tick: number; value: number }[], breaks: BreakSpan[]): { tick: number; value: number }[] {
  if (!breaks.length) return pedal
  return [
    ...pedal.filter(({ tick }) => !breaks.some((b) => tick > b.hit && tick < b.end)),
    ...breaks.map((b) => ({ tick: b.silent, value: 0 })),
  ].sort((a, b) => a.tick - b.tick)
}
