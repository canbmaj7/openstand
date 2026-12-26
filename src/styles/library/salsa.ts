// Salsa and the Cuban dances around it. Two bars make one clave, and every player leans on the same
// side of it, so each beat here is written as a "two" bar and a "three" bar and then put in order.
// The rhythms are the ones in F. Absil's "Latin Music for Band", Fernandez's Latin percussion clinic at
// Clark College and Wikipedia's articles on the instruments; the guaguancó congas are from Cruise Ship Drummer.
// No separate first or last bars: a single bar would turn the clave round.

import type { BassNote, BassPart, CompHit, CompPart, DrumHit, DrumPart, StyleDefinition } from '../types'
import { ENDING, hits, later, note } from '../write'

type Sides<T> = { two: T[]; three: T[] }

export const inOrder = (twoFirst: boolean, ...parts: Sides<DrumHit>[]): DrumHit[] =>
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
export const CASCARA: Sides<DrumHit> = {
  two: [...hits('sidestick', 74, [0, 1, 2]), ...hits('sidestick', 56, [2.5, 3.5])],
  three: [...hits('sidestick', 74, [0, 1.5, 2.5]), ...hits('sidestick', 56, [1, 3.5])],
}
/** The conga's march: a slap on two, open tones on four. The low drum answers on the three side. */
const march: DrumHit[] = [
  ...hits('congaMute', 82, [1]),
  ...hits('congaMute', 40, [0, 0.5, 1.5, 2, 2.5]),
  ...hits('congaHigh', 78, [3, 3.5]),
]
const CONGAS: Sides<DrumHit> = { two: march, three: [...march.filter(([at]) => at !== 1.5 && at !== 2), ...hits('congaLow', 76, [1.5, 2])] }
/** The bongo player's hammer, and the hand bell the same player takes up for the montuno. */
const MARTILLO = both([...hits('bongoHigh', 62, [0, 1, 2]), ...hits('bongoHigh', 40, [0.5, 1.5, 2.5, 3.5]), ...hits('bongoLow', 70, [3])])
export const HAND_BELL: Sides<DrumHit> = {
  two: [...hits('cowbell', 80, [0, 2]), ...hits('cowbell', 54, [1, 3, 3.5])],
  three: [...hits('cowbell', 80, [0, 2]), ...hits('cowbell', 54, [1, 1.5, 3, 3.5])],
}
/** The timbalero's own bell, which locks into the hand bell. */
const MAMBO_BELL: Sides<DrumHit> = {
  two: [...hits('rideBell', 74, [0, 1]), ...hits('rideBell', 58, [2, 2.5, 3, 3.5])],
  three: [...hits('rideBell', 74, [1, 2]), ...hits('rideBell', 58, [0.5, 1.5, 3, 3.5])],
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
      inOrder(twoFirst, SON, CONGAS, HAND_BELL, MAMBO_BELL, LOW_TIMBALE),
      inOrder(twoFirst, SON, CONGAS, HAND_BELL, MAMBO_BELL, LOW_TIMBALE, MARACAS),
    ]),
    firstChorus: { drums: band([inOrder(twoFirst, SON, CONGAS, CASCARA, MARTILLO, MARACAS)]) },
  }
}
export const salsa23 = salsa('salsa-2-3', 'Salsa 2-3', true)
export const salsa32 = salsa('salsa-3-2', 'Salsa 3-2', false)

/** Mambo: the bass comes down on one, and both bells play from the start. */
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
      ],
    },
  },
  comp: montuno(true),
  drums: band([
    inOrder(true, SON, CONGAS, HAND_BELL, MAMBO_BELL, both(hits('kick', 66, [1.5]))),
    inOrder(true, SON, CONGAS, HAND_BELL, MAMBO_BELL, MARACAS, both(hits('kick', 66, [1.5]))),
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
  comp: montuno(false),
  // The low conga opens on four of every bar and the middle one answers on the two side
  drums: band([
    inOrder(false, RUMBA, CASCARA, MARACAS, { three: hits('congaLow', 80, [3]), two: [...hits('congaHigh', 80, [0, 1.5]), ...hits('congaLow', 80, [3])] }),
  ]),
}

/** Guajira-son: a slow son about the country, its figure picked on a guitar. */
export const guajira: StyleDefinition = {
  id: 'guajira',
  name: 'Guajira',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 116, min: 80, max: 150 },
  bass: { ...TUMBAO, patterns: { ...TUMBAO.patterns, '4': [[note(0, 1.4, 'R', 84), note(1.5, 1.4, '5', 88), note(3, 1.4, 'next', 92)], tumbao[0]] } },
  comp: { ...montuno(true), program: 24, velocity: [62, 76] },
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
    patterns: { ...TUMBAO.patterns, '4': [[note(0, 1.4, 'R', 88), note(1.5, 1.3, '5', 82), note(3, 0.9, '8', 84)]] },
  },
  comp: piano([[0, 0.9], [1, 0.9], [2, 0.9], [3, 0.7]], [[0, 0.8], [1, 0.4], [1.5, 0.45], [2.5, 0.4], [3, 0.7]], false, { program: 0, velocity: [54, 68] }),
  drums: band([
    // The baqueteo; the güiro scrapes the same rhythm
    inOrder(false, {
      three: [...hits('timbaleHigh', 60, [0, 1, 1.5, 2.5]), ...hits('timbaleLow', 74, [3]), ...hits('guiroShort', 44, [1, 1.5, 2.5, 3]), ...hits('guiroLong', 48, [0])],
      two: [...hits('timbaleHigh', 60, [0, 1, 2]), ...hits('timbaleLow', 74, [3]), ...hits('guiroShort', 44, [1, 2, 3]), ...hits('guiroLong', 48, [0])],
    }),
  ]),
}

/** Songo: the sticks of a guaguancó on a drum set, the right hand on the beat and the left between. */
export const songo: StyleDefinition = {
  id: 'songo',
  name: 'Songo',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 184, min: 130, max: 230 },
  bass: { ...TUMBAO, program: 33 },
  comp: montuno(true),
  drums: band([
    inOrder(true, SON, both([...hits('ride', 66, [0, 2]), ...hits('hhPedal', 58, [1, 3]), ...hits('kick', 84, [0, 1.5])]), {
      two: [...hits('snare', 72, [1]), ...hits('snare', 44, [2.5, 3.5]), ...hits('congaMute', 76, [1, 2.5]), ...hits('congaLow', 76, [3, 3.5])],
      three: [...hits('snare', 72, [1]), ...hits('snare', 44, [0.5, 2.5, 3.5]), ...hits('congaHigh', 74, [0.5, 2, 3.5]), ...hits('congaLow', 76, [3])],
    }),
  ]),
}

/** Timba: salsa's bells and congas with a drum set, whose bass drum joins the electric bass. */
export const timba: StyleDefinition = {
  id: 'timba',
  name: 'Timba',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 190, min: 140, max: 230 },
  bass: { ...TUMBAO, program: 33 },
  comp: { ...montuno(true), velocity: [70, 84] },
  drums: band([
    inOrder(true, SON, CONGAS, HAND_BELL, MAMBO_BELL, both(hits('kick', 90, [1.5, 3]))),
    inOrder(true, SON, CONGAS, HAND_BELL, MAMBO_BELL, both([...hits('kick', 90, [1.5, 3]), ...hits('hhClosed', 48, [0, 1, 2, 3])])),
  ]),
}
