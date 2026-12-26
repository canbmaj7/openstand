import type { DrumHit, StyleDefinition } from '../types'
import { hits, later, note } from '../write'

// Partido Alto: one syncopated phrase shared by the drums, the bass and the guitar, over pandeiro sixteenths.

// Pandeiro: 16th-note tambourine jingles with low thumb on 1 & 3 and muted slap on 2 & 4
function pandeiro(offset: number): DrumHit[] {
  const jingles = Array.from({ length: 16 }, (_, i): DrumHit => {
    const vel = i % 4 === 3 || i % 4 === 2 ? (i % 4 === 3 ? 62 : 54) : i % 4 === 0 ? 46 : 32
    return [offset + i / 4, 'tambourine', vel]
  })
  return [
    ...jingles,
    [offset, 'congaLow', 68],
    [offset + 1, 'congaMute', 58],
    [offset + 2, 'congaLow', 68],
    [offset + 3, 'congaMute', 58],
  ]
}

// The partido alto phrase, one bar of 4/4: M. Lima (UNIRIO) sums up three Brazilian methods to it, and T. Bishop's
// drum kit version is the same line. The low strokes are the thumb, the high ones the slap.
const LOW = [1, 1.5, 2, 3.25, 3.75]
const HIGH = [0.25, 2.5]
const phrase = (offset: number): DrumHit[] => later([...hits('kick', 84, LOW), ...hits('sidestick', 74, HIGH)], offset)

export const partidoAlto: StyleDefinition = {
  id: 'partido-alto',
  name: 'Partido Alto',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 104, min: 90, max: 120 },

  // The bass has the same phrase, and leaves out beat one
  bass: {
    mode: 'pattern',
    program: 33,
    range: [28, 52],
    patterns: {
      '4': [
        [note(0.25, 0.6, '8', 96), note(1, 0.4, 'R', 90), note(1.5, 0.4, 'R', 90), note(2, 0.4, 'R', 92), note(2.5, 0.6, '8', 96), note(3.25, 0.4, 'R', 90), note(3.75, 0.22, 'R', 88)],
        [note(0.25, 0.6, '8', 96), note(1, 0.4, '5-', 90), note(1.5, 0.4, 'R', 90), note(2, 0.4, 'R', 92), note(2.5, 0.6, '7', 96), note(3.25, 0.4, '5-', 90), note(3.75, 0.22, 'R', 88)],
      ],
      '2': [
        [note(0.25, 0.6, '8', 96), note(1, 0.4, 'R', 90), note(1.5, 0.4, 'R', 90)],
        [note(0, 0.4, 'R', 92), note(0.5, 0.6, '8', 96), note(1.25, 0.4, 'R', 90), note(1.75, 0.22, 'R', 88)],
      ],
      '1': [[note(0, 0.7, 'R', 92)]],
    },
  },

  comp: {
    program: 24, // nylon-string guitar
    voicing: 'guitar',
    velocity: [52, 68],
    rhythms: {
      '4': [[[0.25, 0.4, 66], [1, 0.3], [1.5, 0.3], [2, 0.3], [2.5, 0.4, 66], [3.25, 0.3], [3.75, 0.22]]],
      '2': [[[0.25, 0.4, 66], [1, 0.3], [1.5, 0.3]], [[0, 0.3], [0.5, 0.4, 66], [1.25, 0.3], [1.75, 0.22]]],
      '1': [[[0, 0.4]]],
    },
  },

  drums: {
    kit: 0,
    countIn: [
      [0, 'sidestick', 85],
      [1, 'sidestick', 70],
      [2, 'sidestick', 70],
      [3, 'sidestick', 70],
    ],
    grooves: {
      middle: [
        { bars: 2, hits: [...pandeiro(0), ...pandeiro(4), ...phrase(0), ...phrase(4)] },
        {
          bars: 2,
          hits: [
            ...pandeiro(0),
            ...pandeiro(4),
            ...phrase(0), ...phrase(4),
            [1.75, 'congaHigh', 66, 0.6],
            [5.75, 'congaHigh', 68, 0.6],
          ],
        },
      ],
      first: [
        {
          bars: 1,
          hits: [...pandeiro(0), ...phrase(0), [0, 'crash', 88, 1, 2]],
        },
      ],
      last: [
        {
          bars: 1,
          hits: [
            ...pandeiro(0).filter(([at]) => at < 3),
            ...phrase(0).filter(([at]) => at < 2.5),
            [2.5, 'snare', 72],
            [2.75, 'snare', 68],
            [3, 'tomHigh', 82],
            [3.25, 'tomMid', 82],
            [3.5, 'tomLow', 88],
            [3.75, 'kick', 90],
          ],
        },
      ],
    },
    ending: [
      [0, 'kick', 90],
      [0, 'crash', 94, 1, 3],
      [0, 'tambourine', 56],
    ],
  },
}
