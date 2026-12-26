import type { DrumHit, StyleDefinition } from '../types'
import { later } from '../write'
import { TRIANGLE, twice } from './brazil'

// Baião (Northeast Brazil): zabumba drum, open/muted triangle sixteenths, and accordion.
// Each 4/4 bar holds two 2/4 baião cells (beats 1-2 and 3-4).

// Zabumba: the low head damped on 1 and ringing a sixteenth before 2, nothing on 2 itself;
// the bacalhau stick on the off-beats. Same in Gomes, Rocha and Galvão (Per Musi 2023).
function zabumba(offset: number): DrumHit[] {
  return later(
    twice([
      [0, 'kick', 74],
      [0.75, 'kick', 94],
      [0.5, 'sidestick', 52],
      [1.5, 'sidestick', 74],
    ]),
    offset,
  )
}
const triangle = (offset: number): DrumHit[] => later(TRIANGLE, offset)

export const baiao: StyleDefinition = {
  id: 'baiao',
  name: 'Baião',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 120, min: 100, max: 140 },

  // The bass doubles the zabumba: 1, and a sixteenth before 2 held over it
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 52],
    patterns: {
      '4': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 1.1, tone: '5', vel: 90 },
          { at: 2, dur: 0.7, tone: 'R', vel: 94 },
          { at: 2.75, dur: 1.1, tone: '5', vel: 90 },
        ],
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 1.1, tone: '5-', vel: 90 },
          { at: 2, dur: 0.7, tone: 'R', vel: 94 },
          { at: 2.75, dur: 0.95, tone: '5', vel: 90 },
          { at: 3.75, dur: 0.2, tone: 'app', vel: 82 },
        ],
      ],
      '3': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 1.1, tone: '5', vel: 90 },
          { at: 2, dur: 0.85, tone: '5-', vel: 88 },
        ],
      ],
      '2': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 1.1, tone: '5', vel: 90 },
        ],
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 0.95, tone: '5-', vel: 90 },
          { at: 1.75, dur: 0.2, tone: 'app', vel: 82 },
        ],
      ],
      '1': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 96 },
          { at: 0.75, dur: 0.22, tone: '5', vel: 84 },
        ],
      ],
    },
  },

  // Accordion (GM 21): punchy short chords on beat 1, 1-a (0.75), and 2& (1.5)
  comp: {
    program: 21,
    voicing: 'close',
    velocity: [80, 90],
    rhythms: {
      '4': [
        [
          [0, 0.35, 86],
          [0.75, 0.2, 82],
          [1.5, 0.35, 88],
          [2, 0.35, 84],
          [2.75, 0.2, 82],
          [3.5, 0.35, 88],
        ],
        [
          [0, 0.35, 86],
          [0.75, 0.2, 82],
          [1.5, 0.4, 88],
          [2.75, 0.22, 84],
          [3.5, 0.35, 88],
        ],
      ],
      '3': [
        [
          [0, 0.35, 86],
          [0.75, 0.2, 82],
          [1.5, 0.35, 88],
          [2.5, 0.35, 86],
        ],
      ],
      '2': [
        [
          [0, 0.35, 86],
          [0.75, 0.2, 82],
          [1.5, 0.35, 88],
        ],
      ],
      '1': [
        [
          [0, 0.35, 86],
          [0.75, 0.2, 82],
        ],
      ],
    },
  },

  drums: {
    kit: 0,
    countIn: [
      [0, 'sidestick', 86],
      [1, 'sidestick', 72],
      [2, 'sidestick', 72],
      [3, 'sidestick', 72],
    ],
    grooves: {
      middle: [
        { bars: 2, hits: [...triangle(0), ...triangle(4), ...zabumba(0), ...zabumba(4)] },
        {
          bars: 2,
          hits: [
            ...triangle(0),
            ...triangle(4),
            ...zabumba(0),
            ...zabumba(4),
            [1.25, 'snare', 50, 0.5],
            [5.25, 'snare', 52, 0.5],
            [7.5, 'tomLow', 78, 0.5],
          ],
        },
      ],
      first: [
        {
          bars: 1,
          hits: [...triangle(0), ...zabumba(0), [0, 'crash', 86, 1, 2]],
        },
      ],
      last: [
        {
          bars: 1,
          hits: [
            ...triangle(0).filter(([at]) => at < 3),
            ...zabumba(0).filter(([at]) => at < 2.5),
            [2.5, 'snare', 72],
            [2.75, 'tomHigh', 78],
            [3, 'tomMid', 82],
            [3.25, 'tomLow', 84],
            [3.5, 'snare', 80],
            [3.75, 'kick', 90],
          ],
        },
      ],
    },
    ending: [
      [0, 'kick', 92],
      [0, 'crash', 94, 1, 3],
      [0, 'triangleOpen', 72],
    ],
  },
}
