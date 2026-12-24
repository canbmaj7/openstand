// Chords keep the spelling they were written with: F#o7 in C stays F#o7, and is Ao7 in Eb.

import { noteName, parseChord, transposeChord, type Chord } from './chords'
import { keySignatureOf } from './melody'

const LINE = ['F', 'C', 'G', 'D', 'A', 'E', 'B'] // a fifth apart, from F = -1
const FLATTEST = -8 // Fb
const SHARPEST = 10 // A#

function move(name: string, by: number): string {
  let place = LINE.indexOf(name[0]) - 1 + (name[1] === '#' ? 7 : name[1] === 'b' ? -7 : 0) + by
  if (place < FLATTEST) place += 12
  if (place > SHARPEST) place -= 12
  const at = place + 1
  return LINE[((at % 7) + 7) % 7] + (at < 0 ? 'b' : at > 6 ? '#' : '')
}

/** The chord with its black keys named one way, whatever the key asks for. */
export function spelledWith(chord: Chord, accidentals: 'flats' | 'sharps'): Chord {
  const name = (pc: number) => noteName(pc, accidentals === 'flats')
  return { ...chord, spelled: { root: name(chord.root), bass: name(chord.bass) } }
}

/** Reads a chord of a chart and moves it to the key shown, with its root and bass spelled after the written ones. */
export function shownChord(symbol: string, semitones: number, key: number, minor?: boolean): Chord | null {
  const chord = parseChord(symbol)
  if (!chord) return null
  const root = /^[A-G][b#]?/.exec(symbol)?.[0]
  const bass = /\/([A-G][b#]?)$/.exec(symbol)?.[1]
  if (!root) return transposeChord(chord, semitones)
  const by = semitones % 12 === 0 ? null : keySignatureOf(key + semitones, minor) - keySignatureOf(key, minor)
  const spell = (name: string) => (by === null ? name : move(name, by))
  return { ...transposeChord(chord, semitones), spelled: { root: spell(root), bass: spell(bass ?? root) } }
}
