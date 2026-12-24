import { CHANNELS } from '../engine/arrange'
import { PPQ, type NoteEvent } from '../engine/events'

export interface Heard {
  chords: number[]
  bass: number[]
}

/** The bass and chord notes sounding at a beat, low to high. */
export function heardAt(events: readonly NoteEvent[], beat: number): Heard {
  const tick = beat * PPQ
  const on = (channel: number) =>
    [...new Set(events.filter((e) => e.channel === channel && e.tick <= tick && e.tick + e.duration > tick).map((e) => e.note))].sort((a, b) => a - b)
  return { chords: on(CHANNELS.comp), bass: on(CHANNELS.bass) }
}
