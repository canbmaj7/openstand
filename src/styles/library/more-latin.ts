// Latin played by a jazz rhythm section, the Cuban son in both directions of the clave, the electric
// bossa, and the two styles that swing outside the A sections.

import { BOSSA_PHRASES } from '../phrases'
import type { BassPart, CompPart, DrumHit, StyleDefinition } from '../types'
import { COUNT, crashOnOne, ENDING, hits, later, note } from '../write'
import { bossaNova } from './bossa-nova'
import { mediumSwing } from './medium-swing'
import { mediumUpSwing } from './more-swing'

// A drum set doing the work of three percussionists: bell, cross-stick for the clave, toms for the congas
const bell: DrumHit[] = [
  ...hits('rideBell', 78, [0, 1, 2.5, 3.5, 5, 6, 7]),
  ...hits('rideBell', 60, [1.5, 3, 4.5, 6.5]),
]
const latinSet: DrumHit[] = [
  ...bell,
  ...hits('sidestick', 78, [1, 5]),
  ...hits('tomMid', 70, [3, 3.5]),
  ...hits('tomLow', 74, [7, 7.5]),
  ...hits('kick', 74, [1.5, 3, 5.5, 7]),
  ...hits('hhPedal', 60, [1, 3, 5, 7]),
]

const latinBass: BassPart = {
  mode: 'pattern',
  program: 32,
  range: [28, 52],
  patterns: {
    '4': [
      [note(0, 1.4, 'R', 98), note(1.5, 1.4, '5', 90), note(3, 0.9, '8', 94)],
      [note(0, 1.4, 'R', 98), note(1.5, 1.4, '5-', 90), note(3, 0.9, 'R', 94)],
      [note(0, 1.4, 'R', 98), note(1.5, 0.45, '5', 88), note(2, 0.9, '5', 90), note(3, 0.9, 'app', 90)],
    ],
    '3': [[note(0, 1.4, 'R', 96), note(1.5, 1.4, '5', 90)]],
    '2': [[note(0, 1.4, 'R', 96), note(1.5, 0.45, 'app', 86)], [note(0, 1.4, 'R', 96), note(1.5, 0.45, '5', 86)]],
    '1': [[note(0, 0.9, 'R')]],
  },
}

const latinPiano: CompPart = {
  program: 0,
  voicing: 'rootless',
  velocity: [54, 72],
  anticipation: 0.25,
  phrases: {
    '4': [
      [[[0, 0.4], [1.5, 0.4], [2.5, 0.4], [3.5, 0.9]], [[1, 0.4], [2.5, 0.9]]],
      [[[1, 0.4], [1.5, 0.4], [3, 0.4]], [[0.5, 0.4], [1.5, 0.4], [3.5, 0.9]]],
      [[[0, 0.4], [1, 0.4], [2.5, 0.4], [3.5, 0.9]], [[1.5, 1.4], [3.5, 0.9]]],
      [[[0, 1.4], [1.5, 1.9]], [[0.5, 0.4], [2, 0.4], [3.5, 0.9]]],
    ],
  },
  rhythms: {
    '4': [[[0, 0.4], [1.5, 0.4], [3, 0.4]], [[0, 0.4], [1.5, 0.9], [2.5, 0.9]]],
    '3': [[[0, 0.4], [1.5, 0.8]]],
    '2': [[[0, 0.4], [1.5, 0.4]]],
    '1': [[[0, 0.4]]],
  },
}

export const latinJazz: StyleDefinition = {
  id: 'latin-jazz',
  name: 'Latin Jazz',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 180, min: 110, max: 250 },
  bass: latinBass,
  comp: latinPiano,
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: [
        { bars: 2, hits: latinSet },
        { bars: 2, hits: [...latinSet, ...hits('snare', 40, [2, 6.5], 0.4)] },
      ],
      first: crashOnOne(latinSet.filter(([at]) => at < 4), 86),
      last: [{ bars: 1, hits: [...latinSet.filter(([at]) => at < 2), [2, 'snare', 74], [2.5, 'tomHigh', 80], [3, 'tomMid', 84], [3.5, 'tomLow', 90]] }],
    },
    ending: ENDING,
  },
}

/** Latin on the A sections and swing on the others, the way "On Green Dolphin Street" is usually played. */
export const latinSwing: StyleDefinition = {
  ...latinJazz,
  id: 'latin-swing',
  name: 'Latin / Swing',
  contrast: { turns: 'sections', swing: mediumUpSwing.swing, bass: mediumUpSwing.bass, comp: mediumUpSwing.comp, drums: mediumUpSwing.drums },
}

const bossaSet = bossaNova.drums.grooves.middle.map(({ hits: beat }) => ({
  bars: 2 as const,
  hits: beat.map(([at, drum, ...rest]): DrumHit => [at, drum === 'hhClosed' ? 'ride' : drum, ...rest]),
}))

/** Bossa nova on the A sections and swing on the others. */
export const bossaSwing: StyleDefinition = {
  ...bossaNova,
  id: 'bossa-swing',
  name: 'Bossa / Swing',
  tempo: { default: 150, min: 100, max: 200 },
  comp: { ...bossaNova.comp, program: 0, velocity: [50, 68] },
  drums: { ...bossaNova.drums, kit: 32, grooves: { ...bossaNova.drums.grooves, middle: bossaSet } },
  contrast: { turns: 'sections', swing: mediumSwing.swing, bass: mediumSwing.bass, comp: mediumSwing.comp, drums: mediumSwing.drums },
}

export const electricBossa: StyleDefinition = {
  ...bossaNova,
  id: 'electric-bossa',
  name: 'Electric Bossa',
  tempo: { default: 120, min: 85, max: 170 },
  bass: { ...bossaNova.bass, program: 33 },
  comp: { ...bossaNova.comp, program: 4, velocity: [54, 70], phrases: { '4': [...BOSSA_PHRASES.slice(0, 3), [[[0, 3.6]], [[1.5, 0.4], [2.5, 1.2]]]] } },
  drums: {
    ...bossaNova.drums,
    grooves: {
      ...bossaNova.drums.grooves,
      middle: bossaNova.drums.grooves.middle.map((g) => ({ ...g, hits: [...g.hits, ...hits('shaker', 40, [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5])] })),
    },
  },
}

// Son montuno. The clave decides everything: one bar has two strokes and the other three, and the piano,
// the bell and the clave all lean on the same side.
const THREE: DrumHit[] = hits('claves', 84, [0, 1.5, 3])
const TWO: DrumHit[] = hits('claves', 84, [1, 2])

const everyBar: DrumHit[] = [
  ...hits('shaker', 52, [0, 1, 2, 3]),
  ...hits('shaker', 36, [0.5, 1.5, 2.5, 3.5]),
  ...hits('bongoHigh', 60, [0, 1, 2]),
  ...hits('bongoHigh', 40, [0.5, 1.5, 2.5]),
  ...hits('bongoLow', 70, [3]),
  ...hits('congaMute', 72, [1]),
  ...hits('congaHigh', 70, [3]),
  ...hits('congaLow', 78, [3.5]),
]

// The piano answers the clave: on the beat where it has two strokes, across it where it has three
const ON_TWO: [number, number][] = [[0, 0.45], [1, 0.45], [1.5, 0.45], [2.5, 0.45], [3.5, 0.8]]
const ON_THREE: [number, number][] = [[0.5, 0.45], [1.5, 0.45], [2.5, 0.45], [3.5, 0.8]]

function sonMontuno(id: string, name: string, twoFirst: boolean): StyleDefinition {
  const [a, b] = twoFirst ? [TWO, THREE] : [THREE, TWO]
  const [p, q] = twoFirst ? [ON_TWO, ON_THREE] : [ON_THREE, ON_TWO]
  const pair: DrumHit[] = [...a, ...later(b), ...everyBar, ...later(everyBar)]
  return {
    id,
    name,
    family: 'latin',
    swing: 0.5,
    tempo: { default: 160, min: 100, max: 220 },
    bass: {
      mode: 'pattern',
      program: 32,
      range: [28, 52],
      patterns: {
        '4': [
          [note(1.5, 1.4, '5', 92), note(3, 1.4, 'app', 96)],
          [note(1.5, 1.4, 'R', 92), note(3, 1.4, 'app', 96)],
          [note(0, 1.4, 'R', 90), note(1.5, 1.4, '5', 92), note(3, 1.4, 'app', 96)],
          [note(1.5, 0.45, '3', 88), note(2, 0.9, '3', 90), note(3, 1.4, 'app', 96)],
        ],
        '3': [[note(0, 1.4, 'R', 90), note(1.5, 1.4, '5', 92)]],
        '2': [[note(0, 1.4, 'R', 92), note(1.5, 0.45, '5', 86)], [note(0, 1.4, 'R', 92), note(1.5, 0.45, 'app', 86)]],
        '1': [[note(0, 0.9, 'R')]],
      },
    },
    comp: {
      program: 1,
      voicing: 'close',
      velocity: [62, 82],
      // Written as phrases so the two sides stay with the clave
      phrases: { '4': [[p, q]] },
      rhythms: { '4': [ON_THREE], '3': [[[0, 0.45], [1.5, 0.45], [2.5, 0.45]]], '2': [[[0, 0.45], [1.5, 0.45]], [[0.5, 0.45], [1.5, 0.45]]], '1': [[[0, 0.45]]] },
    },
    drums: {
      kit: 0,
      countIn: hits('claves', 84, [0, 1, 2, 3]),
      // Always two bars, and no separate first or last bar: those would turn the clave round
      grooves: {
        middle: [
          { bars: 2, hits: pair },
          { bars: 2, hits: [...pair, ...hits('cowbell', 62, [0, 2, 4, 6]), ...hits('guiroShort', 44, [1, 1.5, 3, 3.5, 5, 5.5, 7, 7.5])] },
        ],
      },
      ending: ENDING,
    },
  }
}

export const sonMontuno23 = sonMontuno('son-montuno-2-3', 'Son Montuno 2-3', true)
export const sonMontuno32 = sonMontuno('son-montuno-3-2', 'Son Montuno 3-2', false)
