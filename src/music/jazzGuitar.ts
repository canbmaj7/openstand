// Jazz guitar voicings: shells (root, third, seventh), drop 3 (root in the bass, on six and five) and
// drop 2 (four inversions up the neck on the top four strings). Where the symbol asks for a ninth
// or an altered tone, it takes the place of the root (drop 2) or the fifth, as players do. A ninth over a
// root in the bass sits on top of the shell.

import { chordTones, writtenTones, type Chord } from './chords'
import { TUNING, type FretShape } from './fretboard'

export type GuitarVoicing = 'open' | 'shell' | 'drop2' | 'drop3'
export const GUITAR_VOICINGS: readonly GuitarVoicing[] = ['open', 'shell', 'drop3', 'drop2']

const MAX_FRET = 15
const MAX_SPAN = 4 // frets a hand covers, and rows in the diagram

const ascending = (tones: number[]) => [...tones].sort((a, b) => a - b)

/** Root, third, fifth and seventh as the symbol has them; null for chords without four different notes. */
function fourTones(chord: Chord): [number, number, number, number] | null {
  const [root, third, fifth, seventh] = chordTones(chord)
  if (new Set([root, third, fifth, seventh].map((t) => t % 12)).size < 4) return null
  const t = chord.tensions
  let colour = fifth
  if (t.includes('b13') || writtenTones(chord).has(8)) colour = 8
  else if (/13/.test(chord.suffix)) colour = 9
  else if (t.includes('#11') && fifth === 7) colour = 6
  else if (/11/.test(chord.suffix) && third === 3 && !t.includes('#11')) colour = 5
  // C6(13) and the like: the colour is there already
  if (colour === seventh || colour === third) colour = fifth
  return [root, third, colour, seventh]
}

function ninth(chord: Chord): number {
  if (chord.tensions.includes('b9')) return 1
  if (chord.tensions.includes('#9') || chord.tensions.includes('alt')) return 3
  return /9|11|13/.test(chord.suffix.replace(/[b#]?(add)?[#b](9|11|13)|[b#](9|11|13)/g, '')) ? 2 : 0
}

// Puts each note (semitones above the root, low to high) on its string, as low on the neck as it goes
function place(chord: Chord, strings: number[], notes: number[], root: number): FretShape | null {
  const open = [0, 5, 10, 15, 19, 24] // the strings above low E
  const low = (chord.root - TUNING[0] + 12) % 12
  for (let octave = -24; octave <= 24; octave += 12) {
    const frets = strings.map((s, i) => low + octave + notes[i] - open[s])
    const span = Math.max(...frets) - Math.min(...frets)
    // Fretted all the way, so the same shape works in every key
    if (Math.min(...frets) < 1 || Math.max(...frets) > MAX_FRET || span >= MAX_SPAN) continue
    const all: (number | null)[] = Array(6).fill(null)
    strings.forEach((s, i) => (all[s] = frets[i]))
    return { frets: all, baseFret: Math.max(...frets) <= 4 ? 1 : Math.min(...frets), root: root >= 0 ? strings[root] : -1 }
  }
  return null
}

/** Shapes low to high on the neck; empty when the chord has no such voicing (C5, Csus2). */
export function jazzGuitarShapes(chord: Chord, kind: Exclude<GuitarVoicing, 'open'>): FretShape[] {
  const tones = fourTones(chord)
  if (!tones) return []
  const [, third, colour, seventh] = tones
  const shapes: (FretShape | null)[] = []

  if (kind === 'shell') {
    shapes.push(place(chord, [0, 2, 3], [0, seventh, third + 12], 0), place(chord, [1, 2, 3], [0, third, seventh], 0))
  } else if (kind === 'drop3' && ninth(chord)) {
    // The fifth goes on top when the symbol changes it, and is left out when it doesn't
    const top = ninth(chord) + 12
    const five = chordTones(chord)[2] % 12
    const changed = colour !== five || five !== 7
    if (changed) shapes.push(place(chord, [1, 2, 3, 4, 5], [0, third, seventh, top, colour + 12], 0))
    else shapes.push(place(chord, [0, 1, 2, 3], [0, third, seventh, top], 0), place(chord, [1, 2, 3, 4], [0, third, seventh, top], 0))
    // A plain ninth under a thirteenth may go
    if (colour === 9) shapes.push(top === 14 ? place(chord, [0, 2, 3, 4], [0, seventh, third + 12, colour + 12], 0) : null)
  } else if (kind === 'drop3') {
    shapes.push(
      place(chord, [0, 2, 3, 4], [0, seventh, third + 12, colour + 12], 0),
      place(chord, [1, 3, 4, 5], [0, seventh, third + 12, colour + 12], 0),
    )
  } else {
    const top = ninth(chord)
    const close = ascending([top, third, colour, seventh])
    if (new Set(close).size < 4) return []
    for (let inversion = 0; inversion < 4; inversion++) {
      const notes = [...close.slice(inversion), ...close.slice(0, inversion).map((n) => n + 12)]
      const dropped = [notes[2] - 12, notes[0], notes[1], notes[3]]
      shapes.push(place(chord, [2, 3, 4, 5], dropped, top === 0 ? dropped.findIndex((n) => (n + 12) % 12 === 0) : -1))
    }
  }
  const lowest = (s: FretShape) => Math.min(...s.frets.filter((f) => f !== null))
  return shapes.filter((s) => s !== null).sort((a, b) => lowest(a) - lowest(b))
}
