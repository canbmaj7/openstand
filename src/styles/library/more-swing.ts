// The other tempos and dialects of swing: slow, medium up, New Orleans, traditional.

import { SWING_PHRASES, UP_TEMPO_PHRASES } from '../phrases'
import type { DrumHit, StyleDefinition } from '../types'
import { COUNT, crashOnOne, ENDING, hits, note, oneBar, SHORT_BASS, SHORT_COMP } from '../write'
import { mediumSwing } from './medium-swing'

// Slow: every beat of the ride is heard, the skipped note comes and goes, and the bass drum stays under it
const slowTime: DrumHit[] = [
  ...hits('ride', 74, [0, 2]),
  ...hits('ride', 82, [1, 3]),
  ...hits('ride', 54, [1.5, 3.5], 0.8),
  ...hits('hhPedal', 74, [1, 3]),
  ...hits('kick', 32, [0, 1, 2, 3]),
]

export const slowSwing: StyleDefinition = {
  id: 'slow-swing',
  name: 'Slow Swing',
  family: 'jazz',
  swing: 0.67,
  tempo: { default: 84, min: 60, max: 112 },
  bass: { mode: 'walking', program: 32, range: [28, 55] },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [50, 66],
    anticipation: 0.1,
    phrases: {
      '4': [
        [[[0, 1.8], [2, 1.4], [3.5, 0.4]], [[1.5, 2.2]]],
        [[[0, 1.4], [1.5, 2.2]], [[0, 0.9], [1.5, 0.4], [3, 0.9]]],
        [[[0.5, 0.4], [1, 1.8]], [[0, 2.8], [3.5, 0.4]]],
        [[[0, 0.9], [2.5, 1.3]], [[1, 0.4], [2.5, 1.3]], [[0, 3.6]], [[1.5, 0.4], [3, 0.9]]],
      ],
    },
    rhythms: { '4': [[[0, 1.8], [2.5, 1.2]], [[0, 3.6]]], '3': [[[0, 1.8], [2.5, 0.4]]], ...SHORT_COMP },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(slowTime, [], hits('snare', 40, [0.5], 0.5), hits('snare', 42, [2.5, 3.5], 0.35)),
      first: crashOnOne(slowTime, 74),
      last: oneBar(slowTime, [[2.5, 'snare', 56], [3, 'snare', 66], [3.5, 'snare', 74]]),
    },
    ending: ENDING,
  },
}

// Medium up: medium swing's band a notch lighter and with a little more push
const upTime: DrumHit[] = [
  ...hits('ride', 78, [0, 2]),
  ...hits('ride', 88, [1, 3]),
  ...hits('ride', 58, [1.5], 0.75),
  ...hits('ride', 60, [3.5]),
  ...hits('hhPedal', 78, [1, 3]),
  ...hits('kick', 30, [0, 1, 2, 3]),
]

export const mediumUpSwing: StyleDefinition = {
  id: 'medium-up-swing',
  name: 'Medium Up Swing',
  family: 'jazz',
  swing: 0.63,
  tempo: { default: 170, min: 135, max: 225 },
  bass: { mode: 'walking', program: 32, range: [28, 55] },
  comp: {
    ...mediumSwing.comp,
    velocity: [52, 70],
    anticipation: 0.3,
    phrases: { '4': [...SWING_PHRASES, ...UP_TEMPO_PHRASES.slice(0, 3)] },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(upTime, hits('snare', 44, [1.5], 0.3), hits('snare', 48, [3.5], 0.4), [[2.5, 'snare', 50, 0.4], [3.5, 'kick', 62, 0.3]]),
      first: crashOnOne(upTime),
      last: oneBar(upTime, [[2.5, 'snare', 66], [3, 'snare', 72], [3.5, 'snare', 84]], [[1.5, 'snare', 68], [2.5, 'kick', 80], [3.5, 'snare', 84]]),
    },
    ending: ENDING,
  },
}

// New Orleans: the time is on the snare, soft strokes with rolls, over the "big four" of the parade drum
const parade: DrumHit[] = [
  ...hits('snare', 46, [0, 0.5, 1, 1.5, 2, 2.5]),
  ...hits('snare', 82, [3]),
  ...hits('snare', 54, [3.5]),
  ...hits('kick', 88, [0]),
  ...hits('kick', 78, [1.5]),
  ...hits('kick', 92, [3]),
  ...hits('hhPedal', 72, [1, 3]),
]
const roll = (from: number): DrumHit[] => [0.25, 0.75].map((at): DrumHit => [from + at, 'snare', 40])

export const newOrleansSwing: StyleDefinition = {
  id: 'new-orleans-swing',
  name: 'New Orleans Swing',
  family: 'jazz',
  swing: 0.66,
  tempo: { default: 170, min: 110, max: 220 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 52],
    patterns: {
      ...SHORT_BASS,
      '4': [
        [note(0, 1.3, 'R', 100), note(1.5, 1.2, '5', 90), note(3, 0.9, '8', 94)],
        [note(0, 1.3, 'R', 100), note(1.5, 1.2, 'R', 88), note(3, 0.9, '5', 94)],
        [note(0, 1.3, 'R', 100), note(1.5, 1.2, '3', 90), note(3, 0.9, '5', 94)],
        [note(0, 1.3, 'R', 100), note(1.5, 1.2, '5-', 90), note(3, 0.9, 'app', 92)],
      ],
      '3': [[note(0, 1.3, 'R', 98), note(1.5, 1.3, '5', 90)]],
    },
  },
  comp: {
    program: 0,
    voicing: 'close',
    velocity: [56, 76],
    anticipation: 0.15,
    rhythms: {
      '4': [[[1, 0.4], [3, 0.5]], [[0, 0.8], [1.5, 0.4], [3, 0.5]], [[0.5, 0.4], [2, 1.4]], [[1.5, 0.4], [2.5, 0.4], [3.5, 0.4]]],
      '3': [[[0, 0.8], [1.5, 0.8]]],
      ...SHORT_COMP,
    },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: [
        { bars: 2, hits: [...parade, ...oneBar(parade, [...roll(0), ...roll(2)])[0].hits.map(([at, ...h]): DrumHit => [at + 4, ...h])] },
        { bars: 1, hits: [...parade, ...roll(1)] },
      ],
      first: crashOnOne(parade, 86),
      last: oneBar(parade, [...roll(1), ...roll(2), [2.5, 'tomMid', 80], [3.5, 'tomLow', 88]]),
    },
    ending: [...ENDING, [0, 'snare', 92]],
  },
}

// Traditional jazz: two beats from the bass, four from the banjo's place in the band, press rolls on the snare
const press: DrumHit[] = [
  ...hits('snare', 58, [0, 2]),
  ...hits('snare', 80, [1, 3]),
  ...hits('snare', 44, [1.2, 1.42, 1.69]),
  ...hits('snare', 52, [3.5]),
  ...hits('kick', 92, [0]),
  ...hits('kick', 86, [2]),
  ...hits('hhPedal', 78, [1, 3]),
]

export const tradJazz: StyleDefinition = {
  id: 'trad-jazz',
  name: 'Trad Jazz',
  family: 'jazz',
  swing: 0.66,
  tempo: { default: 190, min: 110, max: 260 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 50],
    patterns: {
      '4': [
        [note(0, 0.9, 'R', 102), note(2, 0.9, '5', 94)],
        [note(0, 0.9, 'R', 102), note(2, 0.9, '5-', 94)],
        [note(0, 0.9, 'R', 102), note(2, 0.8, '5', 92), note(3, 0.8, 'app', 88)],
      ],
      '3': [[note(0, 0.9, 'R', 100)]],
      '2': [[note(0, 0.9, 'R', 100)], [note(0, 0.9, 'R', 100), note(1, 0.8, 'app', 86)]],
      '1': [[note(0, 0.8, 'R', 98)]],
    },
  },
  comp: {
    program: 25, // steel-string guitar, damped short like a banjo
    voicing: 'guitar',
    lowest: 50, // a banjo has no strings down where the bass plays
    velocity: [62, 78],
    rhythms: {
      '4': [[[0, 0.3], [1, 0.25, 80], [2, 0.3], [3, 0.25, 80]], [[0, 0.3], [1, 0.25, 80], [2, 0.3], [3, 0.25, 80], [3.5, 0.2, 60]]],
      '3': [[[0, 0.3], [1, 0.25, 78], [2, 0.25, 78]]],
      '2': [[[0, 0.3], [1, 0.25, 80]]],
      '1': [[[0, 0.3]]],
    },
  },
  drums: {
    kit: 0,
    countIn: COUNT,
    grooves: {
      middle: oneBar(press, [], hits('cowbell', 46, [0, 2], 0.4)),
      first: crashOnOne(press, 88),
      last: [
        {
          bars: 1,
          hits: [...hits('kick', 94, [0, 2]), ...hits('snare', 72, [0, 0.5, 1, 1.5, 2]), ...hits('snare', 60, [2.25, 2.5, 2.75]), [3, 'crash', 96, 1, 1], [3, 'kick', 96]],
        },
      ],
    },
    ending: [...ENDING, [0, 'snare', 96]],
  },
}
