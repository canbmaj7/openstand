import { chordKey, chordToneData, parseChord, noteName, type Chord } from './chords'
import { scaleNoteNames, scaleNotes, SCALES } from './scales'

// From the plain chord of a degree to the rarer ones
const SEVENTHS = ['^7', '7', '-7', 'h7', 'o7', '-^7', '^7#5', '7#5', '6', '-6', '7sus']
const TRIADS = ['', '-', 'o', '+', 'sus']

export interface DegreeChords {
  root: number
  name: string // the note as the scale spells it
  chords: Chord[]
}

const tones = (chord: Chord) => [...chordToneData(chord, chord.root).chordKeys].map((k) => k % 12)

/** The chords made of a scale's notes alone, on each of its notes. Where no seventh chord fits, the triads. */
export function chordsOfScale(root: number, scaleId: string, rootName?: string): DegreeChords[] {
  const scale = SCALES[scaleId]
  if (!scale) return []
  const notes = scaleNotes(root, scale.intervals)
  const names = scaleNoteNames(root, scale.intervals, rootName)
  const inside = new Set(notes)
  return notes.map((pc, i) => {
    const fitting = (suffixes: string[]) => {
      const seen = new Set<string>()
      return suffixes.flatMap((suffix) => {
        const chord = parseChord(noteName(pc, true) + suffix)
        if (!chord || !tones(chord).every((tone) => inside.has(tone))) return []
        const key = chordKey(chord)
        if (seen.has(key)) return []
        seen.add(key)
        return [{ ...chord, spelled: { root: names[i], bass: names[i] } }]
      })
    }
    const sevenths = fitting(SEVENTHS)
    return { root: pc, name: names[i], chords: sevenths.length ? sevenths : fitting(TRIADS) }
  })
}
