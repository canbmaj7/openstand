// A silent "song" that touches every sound a style can play.
// Loading it makes the synthesizer decode those samples in advance, so pressing play
// doesn't wait for decoding (slow on phones, where it can take a second or more).

import type { StyleDefinition } from '../styles/types'
import { DRUM_NOTES, type DrumName } from '../styles/drums'
import { CHANNELS } from './arrange'
import { CLICK_NOTES } from './click'
import type { NoteEvent } from './events'
import { writeMidi } from './midiWriter'

// Bass and comp notes stay within these; samples are chosen by key and velocity
const BASS_NOTES: [number, number] = [26, 60]
const COMP_NOTES: [number, number] = [36, 96]
const VELOCITIES = [40, 80, 120]

// The drums a style plays, with those of the count-in, fills and drum solos
const ALWAYS: DrumName[] = ['kick', 'snare', 'sidestick', 'hhClosed', 'hhPedal', 'tomHigh', 'tomMid', 'tomLow', 'crash']
function drumsOf({ drums, firstChorus, contrast, family }: StyleDefinition): number[] {
  const jazz: DrumName[] = family === 'jazz' ? ['hhOpen', 'ride'] : []
  const written = [drums, firstChorus?.drums, contrast?.drums].flatMap((part) =>
    part ? [...part.ending, ...Object.values(part.grooves).flatMap((list) => list.flatMap((g) => g.hits))].map(([, drum]) => drum) : [],
  )
  return [...new Set([...ALWAYS, ...jazz, ...written].map((drum) => DRUM_NOTES[drum]))]
}

function sweep(channel: number, notes: number[]): NoteEvent[] {
  const events: NoteEvent[] = []
  let tick = 0
  for (const velocity of VELOCITIES) {
    for (const note of notes) events.push({ tick: (tick += 10), channel, note, velocity, duration: 5 })
  }
  return events
}

const span = ([lo, hi]: [number, number]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)

export function warmUpMidi(style: StyleDefinition): Uint8Array {
  return writeMidi(120, [
    { name: 'Bass', channel: CHANNELS.bass, program: style.bass.program, events: sweep(CHANNELS.bass, span(BASS_NOTES)) },
    { name: 'Comp', channel: CHANNELS.comp, program: style.comp.program, events: sweep(CHANNELS.comp, span(COMP_NOTES)) },
    ...(style.second ? [{ name: 'Second', channel: CHANNELS.second, program: style.second.program, events: sweep(CHANNELS.second, span(COMP_NOTES)) }] : []),
    {
      name: 'Drums',
      channel: CHANNELS.drums,
      program: style.drums.kit,
      events: sweep(CHANNELS.drums, drumsOf(style)),
    },
    {
      name: 'Click',
      channel: CHANNELS.click,
      program: 0,
      drums: true,
      events: sweep(CHANNELS.click, Object.values(CLICK_NOTES)),
    },
  ])
}
