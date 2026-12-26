// Dances of the Brazilian Northeast and Bahia: xote, xaxado, maracatu, frevo and ijexá.
// The percussion follows transcriptions in open theses and articles: the drum kit thesis of the Federal University
// of Uberlândia (Gomes's patterns), C. Galvão in Per Musi (baião, maracatu, frevo), the "Frevoteca Sanfonada" of UNIRIO,
// and for ijexá A. Brasil (UFRJ), P. Meirelles (UFRJ) and Silva & Madeira in Per Musi (the guitar).
// The bass of xote and ijexá is from the methods quoted in M. Lima's paper at UNIRIO; elsewhere it doubles the low drum.
// A 4/4 bar holds two bars of 2/4, except in xote, which bass methods write in 4/4.

import type { BassNote, BassPart, CompHit, CompPart, DrumHit, StyleDefinition } from '../types'
import { COUNT, ENDING, crashOnOne, hits, later, note, oneBar } from '../write'

/** The same half bar twice. */
export const twice = (half: DrumHit[]): DrumHit[] => [...half, ...later(half, 2)]

/** Muted, open, open, muted: the triangle of all the forró rhythms, over one beat of 2/4. */
export const TRIANGLE: DrumHit[] = [0, 1, 2, 3].flatMap((beat): DrumHit[] => [
  [beat, 'triangleMute', 44],
  [beat + 0.25, 'triangleOpen', 46],
  [beat + 0.5, 'triangleOpen', 66],
  [beat + 0.75, 'triangleMute', 42],
])

const bassOf = (bars: BassNote[][], half: BassNote[]): BassPart => ({
  mode: 'pattern',
  program: 33,
  range: [28, 52],
  patterns: { '4': bars, '2': [half], '1': [[note(0, 0.9, 'R')]] },
})

const chords = (program: number, bars: CompHit[][], half: CompHit[], rest: Partial<CompPart> = {}): CompPart => ({
  program,
  voicing: 'close',
  velocity: [66, 80],
  rhythms: { '4': bars, '2': [half], '1': [[[0, 0.4]]] },
  ...rest,
})

const short = (...positions: number[]): CompHit[] => positions.map((at): CompHit => [at, 0.3])

// Xote, one bar of 2/4 written as 4/4. The low zabumba is damped on one and rings on three and four,
// the thin stick answers on two and four.
const XOTE: DrumHit[] = [
  ...hits('triangleMute', 46, [0, 1.5, 2, 3.5]),
  ...hits('triangleOpen', 50, [0.5, 2.5]),
  ...hits('triangleOpen', 66, [1, 3]),
  [0, 'kick', 70],
  ...hits('kick', 92, [2, 3]),
  ...hits('sidestick', 70, [1, 3]),
  [0, 'agogoHigh', 54],
  [2, 'agogoLow', 54],
]
export const xote: StyleDefinition = {
  id: 'xote',
  name: 'Xote',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 130, min: 100, max: 150 },
  bass: bassOf(
    [
      [note(0, 0.9, 'R', 94), note(2, 0.9, '5-', 90), note(3, 0.9, '5-', 90)],
      [note(0, 0.9, 'R', 94), note(2, 0.9, '5', 90), note(3, 0.9, 'app', 88)],
    ],
    [note(0, 0.9, 'R', 94), note(1, 0.9, '5-', 88)],
  ),
  comp: chords(21, [short(1, 3)], short(1)),
  drums: { kit: 0, countIn: COUNT, grooves: { middle: oneBar(XOTE, []), first: crashOnOne(XOTE, 78) }, ending: ENDING },
}

// Xaxado: baião's drum with one more open stroke, on the "and" of two
const XAXADO: DrumHit[] = [
  ...TRIANGLE,
  ...twice([
    [0, 'kick', 72],
    [0.5, 'sidestick', 64],
    [0.75, 'kick', 92],
    [1.25, 'sidestick', 64],
    [1.5, 'kick', 96],
    [0, 'agogoHigh', 54],
    [1, 'agogoLow', 54],
  ]),
]
const XAXADO_BASS = [note(0, 0.7, 'R', 94), note(0.75, 0.7, '5', 88), note(1.5, 0.45, 'R', 92)]
export const xaxado: StyleDefinition = {
  id: 'xaxado',
  name: 'Xaxado',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 100, min: 80, max: 125 },
  bass: bassOf([[...XAXADO_BASS, ...XAXADO_BASS.map((n) => ({ ...n, at: n.at + 2 }))]], XAXADO_BASS),
  comp: chords(21, [short(0.5, 1.25, 2.5, 3.25), short(0.5, 1.5, 2.5, 3.5)], short(0.5, 1.25)),
  drums: { kit: 0, countIn: COUNT, grooves: { middle: oneBar(XAXADO, []), first: crashOnOne(XAXADO, 78) }, ending: ENDING },
}

// Maracatu de baque virado: the big drums strike on one and then a sixteenth after each beat,
// with a soft stroke of the other hand on the beat itself. The snare leans on the same places.
const sixteenths = Array.from({ length: 16 }, (_, i) => i / 4)
const accented = (drum: 'snare', strong: number[], loud: number, soft: number): DrumHit[] =>
  sixteenths.map((at): DrumHit => [at, drum, strong.includes(at) ? loud : soft])
const GONGUE_LOW = [0, 1, 2, 3]
const GONGUE_HIGH = [0.5, 1.5, 2.25, 2.75, 3.5]
const MARACATU: DrumHit[] = [
  ...accented('snare', [0, 1.25, 2.25, 3.25], 74, 34),
  ...hits('agogoLow', 62, GONGUE_LOW),
  ...hits('agogoHigh', 66, GONGUE_HIGH),
  ...hits('cabasa', 54, [0, 1, 2, 3]),
  ...hits('cabasa', 38, [0.5, 0.75, 1.5, 1.75, 2.5, 2.75, 3.5, 3.75]),
  [0, 'kick', 98],
  ...hits('kick', 96, [2.25, 3.25]),
  ...hits('tomLow', 46, [2, 3]),
]
const ARRASTO: DrumHit[] = [[1, 'tomLow', 46], [1.25, 'kick', 94]] // the second baque fills beat two as well
export const maracatu: StyleDefinition = {
  id: 'maracatu',
  name: 'Maracatu',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 96, min: 80, max: 112 },
  bass: bassOf(
    [
      [note(0, 1.1, 'R', 96), note(1.25, 0.9, 'R', 90), note(2.25, 0.9, '5', 90), note(3.25, 0.7, 'R', 94)],
      [note(0, 1.9, 'R', 96), note(2.25, 0.9, '5-', 90), note(3.25, 0.7, 'R', 94)],
    ],
    [note(0, 1.1, 'R', 96), note(1.25, 0.7, 'R', 90)],
  ),
  comp: chords(24, [short(...GONGUE_HIGH), short(0, 1.5, 2.25, 2.75)], short(0.5, 1.5), { voicing: 'guitar' }),
  drums: { kit: 0, countIn: COUNT, grooves: { middle: oneBar(MARACATU, ARRASTO, []), first: crashOnOne(MARACATU, 86) }, ending: ENDING },
}

// Frevo: the snare marches in sixteenths with an accent on every third one and a roll on the last beat,
// the pandeiro gallops, the surdo is damped on one and rings on two.
const FREVO_ACCENTS = [0, 0.75, 1.5, 2.25, 3]
const FREVO: DrumHit[] = [
  ...accented('snare', FREVO_ACCENTS, 88, 42).filter(([at]) => at <= 3),
  ...hits('snare', 40, [3.125, 3.25, 3.375, 3.5, 3.625]), // the roll
  ...hits('tambourine', 60, [0, 1, 2, 3]),
  ...hits('tambourine', 40, [0.5, 0.75, 1.5, 1.75, 2.5, 2.75, 3.5, 3.75]),
  ...twice([[0, 'kick', 62], [1, 'kick', 98]]),
]
export const frevo: StyleDefinition = {
  id: 'frevo',
  name: 'Frevo',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 146, min: 120, max: 165 },
  bass: bassOf(
    [
      [note(0, 0.8, 'R', 88), note(1, 0.9, '5-', 98), note(2, 0.8, 'R', 88), note(3, 0.9, '5-', 98)],
      [note(0, 0.8, 'R', 88), note(1, 0.9, '5-', 98), note(2, 0.8, 'R', 88), note(3, 0.9, 'app', 96)],
    ],
    [note(0, 0.8, 'R', 88), note(1, 0.9, '5-', 98)],
  ),
  comp: chords(21, [short(...FREVO_ACCENTS), short(0.5, 1.5, 2.5, 3.5)], short(0.5, 1.5)),
  drums: { kit: 0, countIn: COUNT, grooves: { middle: oneBar(FREVO, []), first: crashOnOne(FREVO, 88) }, ending: ENDING },
}

// Ijexá, the rhythm of the afoxé groups: a two-tone bell line, hand drums that answer on the beat,
// a shekere on every beat, and one surdo stroke on the last beat. The bass stays off one and three.
const IJEXA_HIGH = [0, 0.25, 2, 2.5]
const IJEXA_LOW = [0.75, 1.25, 1.5, 3, 3.5]
const IJEXA: DrumHit[] = [
  ...hits('agogoHigh', 72, IJEXA_HIGH),
  ...hits('agogoLow', 70, IJEXA_LOW),
  ...hits('cabasa', 56, [0, 1, 2, 3]),
  ...twice([
    [0, 'congaLow', 70],
    [0.5, 'congaLow', 66],
    [1, 'congaHigh', 76],
  ]),
  [3, 'kick', 88],
]
export const ijexa: StyleDefinition = {
  id: 'ijexa',
  name: 'Ijexá',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 84, min: 68, max: 104 },
  bass: bassOf(
    [
      [note(1, 0.45, 'R', 90), note(1.5, 0.9, 'R', 94), note(3, 0.45, 'R', 90), note(3.5, 0.45, 'R', 94)],
      [note(1, 0.45, '5-', 90), note(1.5, 0.9, 'R', 94), note(3, 0.45, '5-', 90), note(3.5, 0.45, 'R', 94)],
    ],
    [note(1, 0.45, 'R', 90), note(1.5, 0.45, 'R', 94)],
  ),
  // The guitar plays along with the bell, or puts the chord on the beat between the bass notes
  comp: chords(24, [short(0, 0.75, 1.25, 2, 2.5, 3), short(0, 1, 2, 3)], short(0, 0.75, 1.25), { voicing: 'guitar', velocity: [56, 72] }),
  drums: { kit: 0, countIn: COUNT, grooves: { middle: oneBar(IJEXA, []), first: crashOnOne(IJEXA, 74) }, ending: ENDING },
}
