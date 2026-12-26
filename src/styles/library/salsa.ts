// Salsa and the Cuban dances around it. Two bars make one clave, and every player leans on the same
// side of it, so each beat here is written as a "two" bar and a "three" bar and then put in order.
// No separate first or last bars: a single bar would turn the clave round.

import type { BassNote, BassPart, CompHit, CompPart, DrumHit, DrumPart, StyleDefinition } from '../types'
import { ENDING, hits, later, note } from '../write'

type Sides<T> = { two: T[]; three: T[] }

const inOrder = (twoFirst: boolean, ...parts: Sides<DrumHit>[]): DrumHit[] =>
  parts.flatMap(({ two, three }) => (twoFirst ? [...two, ...later(three)] : [...three, ...later(two)]))
const both = (bar: DrumHit[]): Sides<DrumHit> => ({ two: bar, three: bar })

const outer = (at: number, dur = 0.42, vel?: number): CompHit => [at, dur, vel, 'outer']
const inner = (at: number, vel?: number): CompHit => [at, 0.4, vel, 'inner']

// --- Bass

/** The tumbao: nothing on one, the fifth on the "and" of two, and on four the root of the coming chord. */
const tumbao: BassNote[][] = [
  [note(1.5, 1.4, '5', 92), note(3, 1.4, 'next', 96)],
  [note(1.5, 1.4, '5-', 92), note(3, 1.4, 'next', 96)],
  [note(1.5, 1.4, 'R', 92), note(3, 1.4, 'next', 96)],
  [note(1.5, 0.45, '3', 88), note(2, 0.9, '5', 90), note(3, 1.4, 'next', 96)],
]
export const TUMBAO: BassPart = {
  mode: 'pattern',
  program: 32,
  range: [28, 52],
  patterns: {
    '4': tumbao,
    '3': [[note(0, 1.4, 'R', 90), note(1.5, 1.4, '5', 92)]],
    '2': [[note(0, 1.4, 'R', 92), note(1.5, 0.45, '5', 86)], [note(0, 1.4, 'R', 92), note(1.5, 0.45, 'next', 88)]],
    '1': [[note(0, 0.9, 'R')]],
  },
}

// --- Piano

const SHORT: CompPart['rhythms'] = {
  '4': [[[0.5, 0.45], [1.5, 0.45], [2.5, 0.45], [3.5, 0.45]]],
  '3': [[[0, 0.45], [1.5, 0.45], [2.5, 0.45]]],
  '2': [[[0, 0.45], [1.5, 0.45]], [[0.5, 0.45], [1.5, 0.45]]],
  '1': [[[0, 0.45]]],
}

const piano = (two: CompHit[], three: CompHit[], twoFirst: boolean, rest: Partial<CompPart> = {}): CompPart => ({
  program: 1,
  voicing: 'close',
  velocity: [66, 80],
  phrases: { '4': [twoFirst ? [two, three] : [three, two]] },
  rhythms: SHORT,
  ...rest,
})

/** On the beat where the clave has two strokes, across it where it has three. */
const ON_TWO = [outer(0), inner(1), outer(1.5), inner(2), outer(2.5), inner(3), outer(3.5)]
const ON_THREE = [inner(0), outer(0.5), inner(1), outer(1.5), inner(2), outer(2.5), inner(3), outer(3.5)]
export const montuno = (twoFirst: boolean): CompPart => piano(ON_TWO, ON_THREE, twoFirst)

// --- Percussion

const SON: Sides<DrumHit> = { two: hits('claves', 80, [1, 2]), three: hits('claves', 80, [0, 1.5, 3]) }
const RUMBA: Sides<DrumHit> = { two: SON.two, three: hits('claves', 80, [0, 1.5, 3.5]) }

/** The timbalero's sticks on the side of the drum, under the verses. */
const CASCARA: Sides<DrumHit> = {
  two: [...hits('sidestick', 72, [1, 2]), ...hits('sidestick', 56, [0.5, 3])],
  three: [...hits('sidestick', 72, [0, 2.5]), ...hits('sidestick', 56, [1, 2, 3.5])],
}
/** The conga's march: a slap on two, open tones on four. The low drum answers on the three side. */
const march: DrumHit[] = [
  ...hits('congaMute', 82, [1]),
  ...hits('congaMute', 40, [0, 0.5, 1.5, 2]),
  ...hits('congaHigh', 78, [3, 3.5]),
]
const CONGAS: Sides<DrumHit> = { two: march, three: [...march.filter(([at]) => at !== 1.5 && at !== 2), ...hits('congaLow', 76, [1.5, 2])] }
/** The bongo player's hammer, and the hand bell the same player takes up for the montuno. */
const MARTILLO = both([...hits('bongoHigh', 62, [0, 1, 2]), ...hits('bongoHigh', 40, [0.5, 1.5, 2.5, 3.5]), ...hits('bongoLow', 70, [3])])
const HAND_BELL: Sides<DrumHit> = {
  two: [...hits('cowbell', 80, [0, 2]), ...hits('cowbell', 54, [1, 1.5, 3, 3.5])],
  three: [...hits('cowbell', 80, [0, 2]), ...hits('cowbell', 54, [1.5, 3, 3.5])],
}
const MARACAS = both([...hits('shaker', 50, [0, 1, 2, 3]), ...hits('shaker', 36, [0.5, 1.5, 2.5, 3.5])])
const GUIRO = both([...hits('guiroLong', 52, [0, 2]), ...hits('guiroShort', 44, [1, 1.5, 3, 3.5])])
/** The low timbale under the bass's second note. */
const LOW_TIMBALE = both(hits('timbaleLow', 54, [1.5]))

const COUNT_CLAVES = hits('claves', 84, [0, 1, 2, 3])
const band = (middle: DrumHit[][], kit = 0): DrumPart => ({
  kit,
  countIn: COUNT_CLAVES,
  grooves: { middle: middle.map((beat) => ({ bars: 2, hits: beat })) },
  ending: ENDING,
})

// --- Styles

function salsa(id: string, name: string, twoFirst: boolean): StyleDefinition {
  return {
    id,
    name,
    family: 'latin',
    swing: 0.5,
    tempo: { default: 185, min: 130, max: 240 },
    bass: TUMBAO,
    comp: montuno(twoFirst),
    // The bells come in after the first chorus, as they do when the singers give way to the band
    drums: band([
      inOrder(twoFirst, SON, CONGAS, HAND_BELL, LOW_TIMBALE),
      inOrder(twoFirst, SON, CONGAS, HAND_BELL, LOW_TIMBALE, MARACAS),
    ]),
    firstChorus: { drums: band([inOrder(twoFirst, SON, CONGAS, CASCARA, MARTILLO, MARACAS)]) },
  }
}
export const salsa23 = salsa('salsa-2-3', 'Salsa 2-3', true)
export const salsa32 = salsa('salsa-3-2', 'Salsa 3-2', false)

/** A big band's mambo: the piano leaves room and hits the clave, the bells never stop. */
export const mambo: StyleDefinition = {
  id: 'mambo',
  name: 'Mambo',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 200, min: 140, max: 250 },
  bass: {
    ...TUMBAO,
    patterns: {
      ...TUMBAO.patterns,
      '4': [
        [note(0, 1.4, 'R', 94), note(1.5, 1.4, '5', 90), note(3, 0.9, '8', 92)],
        [note(0, 1.4, 'R', 94), note(1.5, 1.4, '5-', 90), note(3, 0.9, 'R', 92)],
        tumbao[0],
      ],
    },
  },
  comp: piano([outer(0, 0.4, 82), outer(1, 0.4, 78), inner(1.5), outer(2.5), outer(3.5, 0.8, 82)], [inner(1), outer(1.5, 0.8, 82), inner(2.5), outer(3, 0.4, 80)], true),
  drums: band([
    inOrder(true, SON, CONGAS, HAND_BELL, LOW_TIMBALE, both(hits('kick', 66, [1.5, 3]))),
    inOrder(true, SON, CONGAS, HAND_BELL, CASCARA, both(hits('kick', 66, [1.5, 3]))),
  ]),
}

/** Guaguancó as a salsa band plays it: the rumba clave, the sticks, and the two congas in conversation. */
export const guaguanco: StyleDefinition = {
  id: 'guaguanco',
  name: 'Guaguancó',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 180, min: 120, max: 230 },
  bass: { ...TUMBAO, patterns: { ...TUMBAO.patterns, '4': [tumbao[0], tumbao[1], [note(1.5, 1.4, 'R', 90), note(3, 1.4, 'next', 96)]] } },
  comp: piano([inner(1), outer(1.5), inner(2), outer(2.5), outer(3.5, 0.8)], [outer(1.5, 0.8), inner(2.5), outer(3.5)], false, { velocity: [60, 74] }),
  drums: band([
    inOrder(false, RUMBA, CASCARA, MARACAS, {
      three: [...hits('congaLow', 80, [0, 3]), ...hits('congaMute', 58, [1, 2])],
      two: [...hits('congaHigh', 80, [1, 1.5]), ...hits('congaMute', 58, [0, 3]), ...hits('congaLow', 70, [2.5])],
    }),
  ]),
}

/** Guajira: the slow country son, its figure picked on a guitar. */
export const guajira: StyleDefinition = {
  id: 'guajira',
  name: 'Guajira',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 116, min: 80, max: 150 },
  bass: { ...TUMBAO, patterns: { ...TUMBAO.patterns, '4': [[note(0, 1.4, 'R', 84), note(1.5, 1.4, '5', 88), note(3, 1.4, 'next', 92)], tumbao[0]] } },
  comp: piano(
    [inner(0), outer(1), inner(1.5), outer(2), inner(2.5), outer(3), inner(3.5)],
    [outer(0.5), inner(1), outer(1.5), inner(2), outer(2.5), outer(3.5, 0.8)],
    true,
    { program: 24, velocity: [62, 76] },
  ),
  drums: band([
    inOrder(true, SON, CONGAS, MARTILLO, MARACAS),
    inOrder(true, SON, CONGAS, MARTILLO, GUIRO),
  ]),
}

/** Danzón: the cinquillo on the timbales, answered by a plain bar. */
export const danzon: StyleDefinition = {
  id: 'danzon',
  name: 'Danzón',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 120, min: 84, max: 150 },
  bass: {
    ...TUMBAO,
    patterns: { ...TUMBAO.patterns, '4': [[note(0, 1.4, 'R', 88), note(1.5, 1.3, '5', 82), note(3, 0.9, '8', 84)], [note(0, 1.9, 'R', 88), note(2, 0.95, '5', 82), note(3, 0.9, 'app', 80)]] },
  },
  comp: piano([[0, 0.9], [1, 0.9], [2, 0.9], [3, 0.7]], [[0, 0.8], [1, 0.4], [1.5, 0.45], [2.5, 0.4], [3, 0.7]], false, { program: 0, velocity: [54, 68] }),
  drums: band([
    inOrder(false, both([...hits('guiroLong', 50, [0, 2]), ...hits('guiroShort', 40, [1, 1.5, 3, 3.5])]), {
      three: [...hits('timbaleLow', 72, [0, 2.5]), ...hits('timbaleHigh', 62, [1, 1.5, 3])],
      two: [...hits('timbaleLow', 70, [0]), ...hits('timbaleHigh', 58, [1, 2, 3]), ...hits('timbaleHigh', 40, [2.5, 3.5])],
    }),
  ]),
}

/** Songo: the congas' march shared out over a drum set. */
export const songo: StyleDefinition = {
  id: 'songo',
  name: 'Songo',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 184, min: 130, max: 230 },
  bass: { ...TUMBAO, program: 33 },
  comp: montuno(true),
  drums: band([
    inOrder(true, SON, CONGAS, both([...hits('cowbell', 66, [0, 1, 2, 3]), ...hits('kick', 84, [1.5, 3]), ...hits('sidestick', 78, [1])]), {
      two: hits('snare', 40, [2.5, 3.5]),
      three: [...hits('snare', 42, [0.5, 2.5]), ...hits('tomHigh', 60, [3.5])],
    }),
    inOrder(true, SON, CONGAS, both([...hits('hhClosed', 60, [0, 1, 2, 3]), ...hits('hhClosed', 42, [0.5, 1.5, 2.5, 3.5]), ...hits('kick', 84, [1.5, 3]), ...hits('snare', 74, [1])]), {
      two: hits('snare', 38, [2.5]),
      three: [...hits('snare', 40, [2, 3.5]), ...hits('tomMid', 58, [2.5])],
    }),
  ]),
}

/** Timba: a louder, busier Havana band on the rumba clave, with an electric bass that breaks up the tumbao. */
export const timba: StyleDefinition = {
  id: 'timba',
  name: 'Timba',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 190, min: 140, max: 230 },
  bass: {
    ...TUMBAO,
    program: 33,
    patterns: {
      ...TUMBAO.patterns,
      '4': [
        [note(1.5, 0.9, '5', 96), note(2.5, 0.45, '8', 88), note(3, 1.4, 'next', 100)],
        [note(0.5, 0.45, 'R', 88), note(1.5, 1.4, '5', 96), note(3, 1.4, 'next', 100)],
        tumbao[0],
      ],
    },
  },
  comp: piano(
    [outer(0), inner(0.5), inner(1), outer(1.5), inner(2), outer(2.5), inner(3), outer(3.5)],
    [inner(0), outer(0.5), outer(1), inner(1.5), outer(2), inner(2.5), inner(3), outer(3.5)],
    true,
    { velocity: [70, 84] },
  ),
  drums: band([
    inOrder(true, RUMBA, CONGAS, HAND_BELL, both([...hits('kick', 90, [1.5, 3]), ...hits('hhClosed', 52, [0, 1, 2, 3])]), {
      two: hits('snare', 84, [3]),
      three: [...hits('snare', 84, [1]), ...hits('snare', 42, [2.5])],
    }),
    inOrder(true, RUMBA, CONGAS, HAND_BELL, CASCARA, both(hits('kick', 90, [1.5, 3])), { two: hits('snare', 84, [3]), three: hits('timbaleHigh', 66, [2.5, 3.5]) }),
  ]),
}
