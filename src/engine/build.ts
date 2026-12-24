// The shape of a performance: a lighter first chorus, solos that grow, and the tune again at the end.

import type { NoteEvent } from './events'

const WAVE = 4 // with no end in sight the band builds over this many choruses, then settles again

/** How loud the band plays a chorus, 1 being as the style is written. */
export function chorusLevel(chorus: number, choruses: number, endless = false): number {
  if (choruses <= 1 && !endless) return 1 // once through: nothing to build
  if (chorus <= 0) return 0.82
  if (endless) return 0.88 + (0.24 * ((chorus - 1) % WAVE)) / (WAVE - 1)
  if (chorus >= choruses - 1) return choruses > 2 ? 0.94 : 1
  const solos = choruses - 2
  return solos === 1 ? 1.04 : 0.9 + (0.22 * (chorus - 1)) / (solos - 1)
}

/** The same shape from 0 (the quietest chorus) to 1 (the loudest). */
export const chorusEnergy = (level: number): number => Math.max(0, Math.min(1, (level - 0.82) / 0.3))

/** A part a few decibels louder or softer; a note's level goes with the square of its velocity. */
export function withLevel(events: NoteEvent[], decibels = 0): NoteEvent[] {
  return decibels ? withBuild(events, () => 10 ** (decibels / 40)) : events
}

export function withBuild(events: NoteEvent[], levelAt: (tick: number) => number): NoteEvent[] {
  return events.map((event) => ({ ...event, velocity: Math.max(1, Math.min(127, Math.round(event.velocity * levelAt(event.tick)))) }))
}
