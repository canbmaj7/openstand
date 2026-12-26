// The hands of a montuno: a lead note in octaves that moves by step from chord to chord, and the
// chord's other notes between the octaves.

import { closeCompTones, type Chord } from '../music/chords'
import type { Voice } from '../styles/types'

const LOWEST_LEAD = 70 // the upper note of the octaves
const HIGHEST_LEAD = 81
const START = 76

const pitchClasses = (chord: Chord): number[] => closeCompTones(chord).map((tone) => (chord.root + tone) % 12)

/** The chord's note nearest to the lead before it. */
export function nextLead(chord: Chord, before = START): number {
  const notes: number[] = []
  const tones = pitchClasses(chord)
  for (let n = LOWEST_LEAD; n <= HIGHEST_LEAD; n++) if (tones.includes(n % 12)) notes.push(n)
  // Between two as near as each other, the one toward the middle
  return notes.sort((a, b) => Math.abs(a - before) - Math.abs(b - before) || Math.abs(a - START) - Math.abs(b - START))[0]
}

export function montunoVoices(chord: Chord, lead: number): Record<Voice, number[]> {
  const tones = pitchClasses(chord)
  const between: number[] = []
  for (let n = lead - 10; n <= lead - 2; n++) if (tones.includes(n % 12)) between.push(n)
  return { outer: [lead - 12, lead], inner: between.slice(-2) }
}
