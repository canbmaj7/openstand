// Ways to play a chord on the piano beyond the close position, as the keys to press.
import { chordKey, closeVoicingTones, rootlessVoicings, type Chord } from './chords'
import { noteAbove } from './intervalNames'

export type PianoVoicing = 'close' | 'rootless' | 'hands'
export const PIANO_VOICINGS: readonly PianoVoicing[] = ['close', 'rootless', 'hands']

export interface PianoHands {
  left: number[] // MIDI notes
  right: number[]
}

const TRIADS = new Set(['maj', 'min', 'power', 'sus2'])
/** The voicings are for chords with a sixth or a seventh; a triad would get notes nobody wrote. */
const hasSeventh = (chord: Chord) => !TRIADS.has(chord.quality) && closeVoicingTones(chord).length > 3

// The note of a pitch class within the octave from `lowest` up
const inOctave = (pc: number, lowest: number) => lowest + ((((pc - lowest) % 12) + 12) % 12)

const cache = new Map<string, PianoHands[]>()

/** Rootless gives the two left-hand positions, hands one voicing for both hands; empty for a triad. */
export function pianoVoicings(chord: Chord, kind: PianoVoicing): PianoHands[] {
  if (kind === 'close' || !hasSeventh(chord)) return []
  const key = `${kind}:${chordKey(chord)}`
  let found = cache.get(key)
  if (!found) cache.set(key, (found = kind === 'rootless' ? rootless(chord) : [hands(chord)]))
  return found
}

function rootless(chord: Chord): PianoHands[] {
  return rootlessVoicings(chord)
    .map((tones) => {
      const lowest = inOctave(chord.root + tones[0], 48)
      return { left: tones.map((t) => lowest + t - tones[0]), right: [] }
    })
    .sort((a, b) => a.left[0] - b.left[0])
}

function hands(chord: Chord): PianoHands {
  const [tones] = rootlessVoicings(chord)
  if (chord.bass !== chord.root) {
    // Over another bass the left hand has only that note
    const lowest = inOctave(chord.root + tones[0], 52)
    return { left: [inOctave(chord.bass, 36)], right: tones.map((t) => lowest + t - tones[0]) }
  }
  // Root and seventh (or sixth) below, the other notes an octave up
  const root = inOctave(chord.root, 41)
  const seventh = tones.findLast((t) => t >= 9 && t <= 11)! // the last: a thirteenth lies below it
  return { left: [root, root + seventh], right: tones.filter((t) => t !== seventh).map((t) => root + 12 + t) }
}

/** Note names by their place in the chord: the third of C-7 is Eb, the sharp ninth of C7#9 D#. */
export function voicingNames(chord: Chord, rootName: string, notes: readonly number[]): string[] {
  const own = closeVoicingTones(chord)
  const sharpFive = chord.quality === 'aug' || chord.quality === 'augMaj7' || chord.tensions.includes('#5')
  const steps = [0, 1, 1, own.includes(3) ? 2 : 1, 2, 3, own.includes(6) ? 4 : 3, 4, sharpFive ? 4 : 5, 5, 6, 6]
  return notes.map((note) => {
    const semitones = (((note - chord.root) % 12) + 12) % 12
    return noteAbove(rootName, semitones, steps[semitones])
  })
}
