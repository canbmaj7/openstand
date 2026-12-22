// A sustained part under the band: each chord held until the next one, moving as little as it can.

import { chooseVoicing } from './comp'
import { toTicks, type NoteEvent } from './events'
import type { Slot } from './timeline'

export const PAD_CHANNEL = 4

/** General MIDI programs a pad can be played with. */
export const PADS = { strings: 49, warm: 89, choir: 52, organ: 16 } as const
export type PadSound = keyof typeof PADS

export const isPadSound = (value: unknown): value is PadSound => typeof value === 'string' && Object.hasOwn(PADS, value)

const VELOCITY = 64

export function generatePad(slots: Slot[]): NoteEvent[] {
  const events: NoteEvent[] = []
  let prev: number[] = []
  for (const slot of slots) {
    if (!slot.chord) continue
    const voicing = chooseVoicing(slot.chord, 'close', prev)
    if (!voicing.length) continue
    prev = voicing
    for (const note of voicing) {
      events.push({ tick: toTicks(slot.start), channel: PAD_CHANNEL, note, velocity: VELOCITY, duration: Math.max(1, toTicks(slot.beats) - 8) })
    }
  }
  return events
}
