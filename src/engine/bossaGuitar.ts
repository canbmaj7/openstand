// A bossa guitarist who keeps still: the same two bars from the first chorus to the last, one shape for
// each chord, and the thumb on one and three. The fingers play the figure of the cross-stick with it.

import { chordKey, chordTones, type Chord } from '../music/chords'
import { guitarPath } from '../music/guitarPath'
import type { CompPart } from '../styles/types'
import type { Slot } from './timeline'

const STRINGS = [40, 45, 50, 55, 59, 64] as const
const LOW_E = 40
export const NYLON = 24 // plucked with the fingers, all strings at once
const FRET = 5 // about where on the neck the hand stays

export interface Grip {
  bass: number // the thumb on one
  fifth: number // and on three
  fingers: number[]
}

/** Whether a part is a bossa guitar's: the figure and the nylon strings to play it on. */
export const playsBossaGuitar = (part: CompPart): boolean => !!part.steady && part.program === NYLON

/** The part with its one figure in place of the changing ones; the same object for the same part. */
export function steadyPart(part: CompPart): CompPart {
  return part.steady ? { ...part, phrases: { ...part.phrases, '4': [part.steady] } } : part
}

/** One grip for every chord of the tune, near each other on the neck in the order the chords first come. */
export function steadyGrips(slots: Slot[]): Map<string, Grip> {
  const chords = [...new Map(slots.map((s) => [chordKey(s.chord), s.chord])).values()]
  return new Map(
    guitarPath(chords, 'drop3', FRET).map(({ frets }, i) => [
      chordKey(chords[i]),
      withThumb(chords[i], frets.flatMap((fret, s) => (fret === null ? [] : [STRINGS[s] + fret]))),
    ]),
  )
}

function withThumb(chord: Chord, notes: number[]): Grip {
  const fingers = notes.slice(1).slice(-3)
  const bass = LOW_E + ((chord.bass - LOW_E + 120) % 12)
  const fifth = chordTones(chord)[2] % 12
  // Down a string if there is one, else up; a slash chord keeps its bass
  const below = LOW_E + ((chord.root + fifth - LOW_E + 120) % 12)
  const reach = [below, below + 12].filter((n) => n < fingers[0] && Math.abs(n - bass) <= 7)
  return { bass, fifth: chord.bass === chord.root && reach.length ? reach[0] : bass, fingers }
}
