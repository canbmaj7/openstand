// Plays the chart's written melody with the band: transposed with it, swung like it.

import type { Chart } from '../music/chart'
import { beatsPerBar } from '../music/chart'
import { timeAt } from '../music/edit'
import { melodyShift } from '../music/melody'
import type { SungNote } from './accents'
import { place, toTicks, type NoteEvent } from './events'
import { chorusKeyOffset } from './keyOrder'
import type { PracticeOptions, Timeline } from './timeline'

export const MELODY_CHANNEL = 2
export const MELODY_PROGRAM = 11 // vibraphone: clear over the band, and nobody's own part

const VELOCITY = 92

interface PlayedNote extends SungNote {
  start: number // where it sounds, with the swing
  stop: number
  pitch: number
}

/** Every note of the melody the band plays, tied ones joined. */
export function melodyNotes(chart: Chart, timeline: Timeline, swingAt: number | ((at: { measure: number; chorus: number }) => number), transpose: number, choruses: number, practice: PracticeOptions): PlayedNote[] {
  const headOnly = practice.melody === 'head' && !practice.loop && choruses > 2
  const swingOf = typeof swingAt === 'number' ? () => swingAt : swingAt
  const notes: PlayedNote[] = []
  let b = 0
  for (const span of timeline.measures ?? timeline.bars) {
    const melody = span.measure >= 0 ? chart.bars[span.measure]?.melody : undefined
    if (!melody?.length || span.intro) continue
    // Head, solos, head: the melody rests in between
    if (headOnly && span.chorus > 0 && span.chorus < choruses - 1) continue
    const written = beatsPerBar(timeAt(chart, span.measure))
    const stretch = span.beats / written
    const shift = melodyShift(chorusKeyOffset(practice, span.chorus, transpose))
    while (b + 1 < timeline.bars.length && timeline.bars[b + 1].start <= span.start + 1e-6) b++
    const feel = timeline.bars[b].compound || timeline.bars[b].groups || stretch !== 1 ? 0.5 : swingOf(span)
    for (const note of melody) {
      if (note.at >= written) continue
      const start = span.start + place(note.at, feel) * stretch
      const stop = span.start + place(Math.min(written, note.at + note.beats), feel) * stretch
      const bar = timeline.bars.find((x) => start >= x.start - 1e-6 && start < x.start + x.beats - 1e-6)
      if (bar?.solo) continue
      const pitch = note.pitch + shift
      const at = span.start + note.at * stretch
      const end = span.start + Math.min(written, note.at + note.beats) * stretch
      const last = notes[notes.length - 1]
      if (note.tie && last && last.pitch === pitch && Math.abs(last.stop - start) < 0.2) {
        last.stop = stop
        last.end = end
      } else notes.push({ at, end, start, stop, pitch })
    }
  }
  return notes
}

export function generateMelody(notes: PlayedNote[]): NoteEvent[] {
  return notes.map(({ start, stop, pitch }) => ({
    tick: toTicks(start),
    channel: MELODY_CHANNEL,
    note: Math.max(0, Math.min(127, pitch)),
    velocity: VELOCITY,
    // A breath between notes, so repeated ones are heard
    duration: Math.max(toTicks(0.1), toTicks(stop - start) - toTicks(0.06)),
  }))
}
