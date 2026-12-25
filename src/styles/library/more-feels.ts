// Smaller bands and in-between feels: guitar trio, cats swing, a straight groove with a backbeat, open
// eighths, two quiet ballads, and two kinds of funk.

import type { BassNote, DrumHit, StyleDefinition } from '../types'
import { COUNT, crashOnOne, ENDING, hits, later, note, oneBar, SHORT_BASS, SHORT_COMP } from '../write'
import { ballad } from './ballad'

const line = (vel: number, ...notes: [number, number, BassNote['tone']][]): BassNote[] => notes.map(([at, dur, tone]) => note(at, dur, tone, vel))

const trioTime: DrumHit[] = [
  ...hits('ride', 74, [0, 2]),
  ...hits('ride', 84, [1, 3]),
  ...hits('ride', 54, [3.5]),
  ...hits('ride', 50, [1.5], 0.6),
  ...hits('hhPedal', 76, [1, 3]),
  ...hits('kick', 30, [0, 1, 2, 3]),
]

/** Guitar, bass and drums: the guitar comps with space, since nobody else fills it. */
export const guitarTrio: StyleDefinition = {
  id: 'guitar-trio',
  name: 'Guitar Trio',
  family: 'jazz',
  swing: 0.66,
  tempo: { default: 140, min: 90, max: 220 },
  bass: { mode: 'walking', program: 32, range: [28, 55] },
  comp: {
    program: 26,
    voicing: 'guitar',
    velocity: [52, 70],
    anticipation: 0.2,
    phrases: {
      '4': [
        [[[0, 3.4]], [[1.5, 0.4], [3.5, 1.3]]],
        [[[1.5, 1.8]], [[0, 0.4], [2.5, 1.2]]],
        [[[0.5, 0.4], [2, 1.6]], [], [[0, 0.9], [1.5, 1.8]], [[2.5, 0.4], [3.5, 0.4]]],
        [[[0, 0.9], [2.5, 0.4]], [[1, 0.4], [1.5, 2.2]]],
      ],
    },
    rhythms: { '4': [[[0, 1.4], [2.5, 1.2]], [[0, 3.4]], [[1.5, 2.2]]], '3': [[[0, 1.8], [2.5, 0.4]]], ...SHORT_COMP },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(trioTime, [], hits('snare', 38, [1.5], 0.6), hits('snare', 40, [2.5, 3.5], 0.35)),
      first: crashOnOne(trioTime, 72),
      last: oneBar(trioTime, [[2, 'snare', 54], [2.5, 'snare', 62], [3, 'snare', 70], [3.5, 'snare', 76]]),
    },
    ending: ENDING,
  },
}

const cats: DrumHit[] = [
  ...hits('hhOpen', 62, [0, 2]),
  ...hits('hhClosed', 72, [1, 3]),
  ...hits('hhClosed', 52, [1.5, 3.5]),
  ...hits('kick', 52, [0, 2]),
]

/** Finger-snapping swing in two: hi-hat, two-beat bass and a guitar that answers it. */
export const cool: StyleDefinition = {
  id: 'cool-cats',
  name: 'Cool Cats Swing',
  family: 'jazz',
  swing: 0.67,
  tempo: { default: 150, min: 100, max: 210 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 52],
    patterns: {
      '4': [
        line(96, [0, 1.8, 'R'], [2, 1.8, '5']),
        line(94, [0, 1.8, 'R'], [2, 1.4, '5-'], [3.5, 0.4, 'app']),
        line(94, [0, 1.8, 'R'], [2, 0.9, '5'], [3, 0.8, 'app']),
      ],
      '3': [line(94, [0, 1.8, 'R'], [2, 0.8, '5'])],
      ...SHORT_BASS,
    },
  },
  comp: {
    program: 26,
    voicing: 'guitar',
    velocity: [54, 70],
    rhythms: {
      '4': [[[1, 0.25], [1.5, 0.5], [3, 0.25]], [[0, 0.4], [1.5, 0.4], [3.5, 0.4]], [[1, 0.25], [3, 0.25]]],
      '3': [[[1, 0.25], [2, 0.25]]],
      '2': [[[1, 0.25]], [[0, 0.4], [1.5, 0.4]]],
      '1': [[[0, 0.3]]],
    },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(cats, [], hits('sidestick', 66, [3]), hits('snare', 40, [2.5], 0.5)),
      first: crashOnOne(cats, 70),
      last: oneBar(cats, [[2.5, 'snare', 58], [3, 'tomHigh', 68], [3.5, 'tomLow', 72]]),
    },
    ending: ENDING,
  },
}

const boogaloo: DrumHit[] = [
  ...hits('ride', 78, [0, 1, 2, 3]),
  ...hits('ride', 58, [1.5, 3.5]),
  ...hits('hhPedal', 62, [1, 3]),
  ...hits('kick', 74, [0, 1.5]),
  ...hits('snare', 74, [1, 3.5]),
  ...hits('snare', 58, [2.5]),
]

/** The straight, bluesy groove of sixties soul jazz: a bass figure that keeps coming back under short chords. */
export const soulJazz: StyleDefinition = {
  id: 'soul-jazz',
  name: 'Soul Jazz',
  family: 'jazz',
  swing: 0.53,
  tempo: { default: 124, min: 95, max: 160 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 53],
    patterns: {
      '4': [
        line(98, [0, 1.4, 'R'], [1.5, 1.3, '5'], [3, 0.45, '7'], [3.5, 0.45, '8']),
        line(98, [0, 1.4, 'R'], [1.5, 0.9, '5'], [2.5, 0.45, '7'], [3, 0.45, '5'], [3.5, 0.4, 'app']),
      ],
      '3': [line(96, [0, 1.4, 'R'], [1.5, 0.9, '5'], [2.5, 0.4, 'app'])],
      '2': [line(96, [0, 1.4, 'R'], [1.5, 0.4, '5']), line(96, [0, 0.9, 'R'], [1.5, 0.4, 'app'])],
      '1': [line(94, [0, 0.8, 'R'])],
    },
  },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [58, 78],
    twoBar: [
      [[0.5, 0.3], [1.5, 0.3], [2.5, 0.9], [4.5, 0.3], [5.5, 0.3], [6, 0.3], [6.5, 0.9]],
      [[0, 0.4], [1.5, 0.3], [2, 0.8], [4.5, 0.3], [5.5, 0.3], [7, 0.4]],
      [[0.5, 0.3], [1, 0.3], [2.5, 0.8], [4, 0.4], [5.5, 1.4]],
    ],
    rhythms: { '4': [[[0.5, 0.3], [1.5, 0.3], [2.5, 0.8]], [[0, 0.4], [1.5, 0.3], [3, 0.4]]], '3': [[[0.5, 0.3], [1.5, 0.8]]], '2': [[[0.5, 0.3], [1.5, 0.3]], [[0, 0.4], [1.5, 0.3]]], '1': [[[0, 0.4]]] },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(boogaloo, [], hits('snare', 36, [0.5, 2], 0.5), hits('kick', 60, [3], 0.6)),
      first: crashOnOne(boogaloo, 84),
      last: oneBar(boogaloo, [[2, 'snare', 66], [2.5, 'tomHigh', 72], [3, 'tomMid', 76]]),
    },
    ending: ENDING,
  },
}

const air: DrumHit[] = [
  ...hits('ride', 60, [0, 1.5, 3]),
  ...hits('ride', 46, [2, 3.5], 0.6),
  ...hits('hhPedal', 48, [2], 0.7),
]
const airTwo: DrumHit[] = [
  ...hits('ride', 58, [0.5, 1, 2.5]),
  ...hits('sidestick', 44, [3.5], 0.5),
  ...hits('hhPedal', 48, [2]),
  ...hits('kick', 34, [2.5], 0.4),
]

/** Even eighths with the time left open: long notes, and cymbals that colour more than they count. */
export const evenOpen: StyleDefinition = {
  id: 'even-8ths-open',
  name: 'Even 8ths Open',
  family: 'jazz',
  swing: 0.5,
  tempo: { default: 130, min: 80, max: 190 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 53],
    patterns: {
      '4': [
        line(88, [0, 3.7, 'R']),
        line(88, [0, 1.4, 'R'], [1.5, 2.3, '5']),
        line(86, [0, 2.4, 'R'], [2.5, 1.3, '3']),
        line(86, [0, 1.4, 'R'], [1.5, 1.4, '8'], [3, 0.8, '5']),
      ],
      '3': [line(86, [0, 2.8, 'R']), line(86, [0, 1.4, 'R'], [1.5, 1.3, '5'])],
      '2': [line(86, [0, 1.8, 'R'])],
      '1': [line(84, [0, 0.9, 'R'])],
    },
  },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [46, 62],
    phrases: {
      '4': [
        [[[0, 3.6]], [[1.5, 2.4]]],
        [[[1, 2.8]], []],
        [[[0, 1.4], [1.5, 2.2]], [[2.5, 1.4]]],
        [[[0.5, 3.2]], [[0, 0.9], [3, 0.9]]],
      ],
    },
    rhythms: { '4': [[[0, 3.6]], [[1.5, 2.3]]], '3': [[[0, 2.7]], [[1.5, 1.4]]], '2': [[[0, 1.8]]], '1': [[[0, 0.9]]] },
    pedal: true,
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: [{ bars: 2, hits: [...air, ...later(airTwo)] }, { bars: 2, hits: [...airTwo, ...later(air)] }],
      first: crashOnOne(air, 56),
      last: oneBar(air, [[2.5, 'tomLow', 46], [3.5, 'tomMid', 50]]),
    },
    ending: [[0, 'crash', 70, 1, 4], [0, 'kick', 60]],
  },
}

const stirred: DrumHit[] = [
  [0, 'brushSwirl', 46, 1, 1.9],
  [2, 'brushSwirl', 46, 1, 1.9],
  ...hits('snare', 44, [0, 2]),
  ...hits('snare', 54, [1, 3]),
  ...hits('hhPedal', 58, [1, 3]),
  ...hits('kick', 30, [0], 0.6),
]
const quietBrushes = {
  kit: ballad.drums.kit,
  countIn: COUNT,
  grooves: { middle: oneBar(stirred, [], hits('snare', 34, [1.5], 0.5)), last: oneBar(stirred, [[3.5, 'snare', 46]]) },
  ending: ballad.drums.ending,
}

/** Every chord once and held, for playing over with nothing in the way. */
export const longNotes: StyleDefinition = {
  id: 'long-notes',
  name: 'Long Notes',
  family: 'jazz',
  swing: 0.66,
  tempo: { default: 80, min: 40, max: 200 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 48],
    patterns: { '4': [line(88, [0, 3.85, 'R'])], '3': [line(88, [0, 2.85, 'R'])], '2': [line(88, [0, 1.85, 'R'])], '1': [line(86, [0, 0.9, 'R'])] },
  },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [48, 60],
    rhythms: { '4': [[[0, 3.9]]], '3': [[[0, 2.9]]], '2': [[[0, 1.9]]], '1': [[[0, 0.95]]] },
    pedal: true,
  },
  drums: quietBrushes,
}

/** A ballad whose piano answers itself: a chord, then two or three single steps up in the bar. */
export const balladMelodic: StyleDefinition = {
  ...ballad,
  id: 'ballad-melodic',
  name: 'Ballad Melodic',
  swing: 0.5,
  tempo: { default: 62, min: 44, max: 92 },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [44, 62],
    phrases: {
      '4': [
        [[[0, 1.9, 58], [2, 0.9, 50], [3, 0.9, 54]], [[0, 3.6, 56]]],
        [[[0, 0.9, 56], [1, 0.9, 48], [2, 1.8, 58]], [[0, 2.4, 54], [2.5, 0.4, 46], [3, 0.9, 52]]],
        [[[0, 3.6, 58]], [[1, 0.9, 48], [2, 0.9, 52], [3, 0.9, 58]]],
        [[[0, 1.4, 56], [1.5, 2.3, 50]], [[0, 1.9, 56], [2, 1.8, 48]]],
      ],
    },
    rhythms: { '4': [[[0, 1.9], [2, 1.8]], [[0, 3.6]]], '3': [[[0, 1.9], [2, 0.9]]], '2': [[[0, 1.8]], [[0, 0.9], [1, 0.9]]], '1': [[[0, 0.9]]] },
    pedal: true,
  },
  drums: quietBrushes,
}

const glam: DrumHit[] = [
  ...hits('kick', 98, [0, 1, 2, 3]),
  ...hits('kick', 80, [3.75], 0.7),
  ...hits('snare', 94, [1, 3]),
  ...hits('clap', 74, [1, 3]),
  ...hits('hhClosed', 66, [0, 1, 2, 3]),
  ...hits('hhOpen', 68, [0.5, 1.5, 2.5, 3.5]),
  ...hits('snare', 40, [1.75, 2.25], 0.6),
]

/** Four on the floor with claps, a strutting bass and a clavinet that holds the chord down. */
export const glamFunk: StyleDefinition = {
  id: 'glam-funk',
  name: 'Glam Funk',
  family: 'funk',
  swing: 0.5,
  tempo: { default: 114, min: 96, max: 128 },
  bass: {
    mode: 'pattern',
    program: 33,
    range: [28, 52],
    patterns: {
      '4': [
        line(102, [0, 0.6, 'R'], [1, 0.6, '6'], [1.75, 0.2, '5'], [2.5, 0.9, 'R']),
        line(102, [0, 0.4, 'R'], [0.5, 0.4, '5'], [1, 0.4, '7'], [1.5, 0.6, '8'], [2.5, 0.9, 'R'], [3.75, 0.2, 'app']),
        line(100, [0, 0.4, 'R'], [0.75, 0.2, 'R'], [1.5, 0.4, '8'], [2.5, 0.4, '5'], [3, 0.6, '7']),
      ],
      '3': [line(100, [0, 0.6, 'R'], [1, 0.6, '5'], [2, 0.4, '7'], [2.5, 0.4, 'app'])],
      '2': [line(100, [0, 0.6, 'R'], [1, 0.4, '5'], [1.5, 0.4, 'app'])],
      '1': [line(98, [0, 0.4, 'R'])],
    },
  },
  comp: {
    program: 7,
    voicing: 'close',
    velocity: [62, 80],
    rhythms: {
      '4': [
        [[0, 0.4], [0.75, 0.2], [1.5, 0.4], [2.25, 0.2], [2.75, 0.2], [3.5, 0.4]],
        [[0, 0.9], [1.25, 0.2], [1.75, 0.2], [2.5, 0.4], [3.25, 0.2]],
      ],
      '3': [[[0, 0.4], [0.75, 0.2], [1.5, 0.4], [2.25, 0.2]]],
      '2': [[[0, 0.4], [0.75, 0.2], [1.5, 0.4]]],
      '1': [[[0, 0.4], [0.75, 0.2]]],
    },
  },
  drums: {
    kit: 0,
    countIn: COUNT,
    grooves: {
      middle: oneBar(glam, [], [[2.75, 'snare', 42, 0.6]]),
      first: crashOnOne(glam, 98),
      last: oneBar(glam, [[2.5, 'snare', 84], [2.75, 'snare', 74], [3.25, 'tomHigh', 86], [3.5, 'tomMid', 90], [3.75, 'tomLow', 94]]),
    },
    ending: ENDING,
  },
}

// The late, lopsided sixteenths fall between the grid, so they are written where they sound
const LATE = 1 / 3
const lateKick: DrumHit[] = [
  ...hits('hhClosed', 64, [0, 1, 2, 3]),
  ...hits('hhClosed', 50, [0.5, 1.5, 2.5, 3.5]),
  ...hits('kick', 100, [0, 2]),
  ...hits('kick', 84, [LATE, 2 + LATE]),
  ...hits('kick', 72, [1 + 5 / 6, 3 + 5 / 6]),
  ...hits('snare', 92, [1, 3]),
  ...hits('clap', 66, [1, 3]),
]

/** Programmed funk: octaves on a double kick, chords let ring. */
export const virtualFunk: StyleDefinition = {
  id: 'virtual-funk',
  name: 'Virtual Funk',
  family: 'funk',
  swing: 0.5,
  tempo: { default: 90, min: 74, max: 112 },
  bass: {
    mode: 'pattern',
    program: 38,
    range: [28, 52],
    patterns: {
      '4': [
        line(100, [0, 0.28, 'R'], [LATE, 0.4, '8'], [1 + 5 / 6, 0.15, '8'], [2, 0.28, 'R'], [2 + LATE, 0.4, '8'], [3 + 5 / 6, 0.15, 'app']),
        line(100, [0, 0.28, 'R'], [LATE, 0.9, '8'], [2, 0.28, 'R'], [2 + LATE, 0.4, '7'], [3, 0.6, '5']),
      ],
      '3': [line(98, [0, 0.28, 'R'], [LATE, 0.4, '8'], [2, 0.6, '5'])],
      '2': [line(98, [0, 0.28, 'R'], [LATE, 0.4, '8'], [1 + 5 / 6, 0.15, 'app'])],
      '1': [line(98, [0, 0.28, 'R'], [LATE, 0.4, '8'])],
    },
  },
  comp: {
    program: 4,
    voicing: 'rootless',
    velocity: [56, 70],
    rhythms: { '4': [[[0, 3.6]], [[LATE, 3.2]], [[0, 1.6], [2 + LATE, 1.4]]], '3': [[[0, 2.7]]], '2': [[[0, 1.8]], [[LATE, 1.4]]], '1': [[[0, 0.9]]] },
    pedal: true,
  },
  drums: {
    kit: 0,
    countIn: COUNT,
    grooves: {
      middle: oneBar(lateKick, [], [[2.5, 'hhOpen', 60]], [[1 + 5 / 6, 'snare', 40, 0.7]]),
      first: crashOnOne(lateKick, 90),
      last: oneBar(lateKick, [[3 + LATE, 'snare', 76], [3.5, 'snare', 80], [3 + 5 / 6, 'snare', 88]]),
    },
    ending: ENDING,
  },
}
