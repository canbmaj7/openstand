import type { CompHit, DrumHit, StyleDefinition } from '../types'

// Choro: a pandeiro in sixteenths, the cavaquinho's strum and a seven-string guitar with its runs.
// Everything leans on the second sixteenth of the beat. A 4/4 bar holds two of the 2/4 bars it is written in.

const BEATS = [0, 1, 2, 3]

// Pandeiro: thumb, fingertips, heel, fingertips; the thumb lets the skin ring, the accent comes right after it
const pandeiro = (offset: number): DrumHit[] =>
  BEATS.flatMap((beat): DrumHit[] => [
    [offset + beat, 'congaLow', beat % 2 ? 60 : 70],
    [offset + beat, 'tambourine', 44],
    [offset + beat + 0.25, 'tambourine', 66],
    [offset + beat + 0.5, 'tambourine', 48],
    [offset + beat + 0.75, 'tambourine', 34],
  ])

// Cavaquinho: every sixteenth, or the figure short-long-short; `open` leaves out the strum on the beat
const strum = (from: number): CompHit[] => [[from, 0.18, 54], [from + 0.25, 0.22, 74], [from + 0.5, 0.18, 54], [from + 0.75, 0.18, 52]]
const figure = (from: number, open = false): CompHit[] => [...(open ? [] : [[from, 0.18, 56] as CompHit]), [from + 0.25, 0.42, 74], [from + 0.75, 0.2, 58]]

export const choro: StyleDefinition = {
  id: 'choro',
  name: 'Choro',
  family: 'latin',
  swing: 0.5,
  tempo: { default: 80, min: 60, max: 130 },

  // Seven-string guitar: the thumb on the beat and again a sixteenth before the next, and at the end of a
  // phrase a run of three or four sixteenths into the coming bar
  bass: {
    mode: 'pattern',
    program: 24,
    range: [36, 55],
    patterns: {
      '4': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1, dur: 0.7, tone: '3', vel: 104 },
          { at: 1.75, dur: 0.22, tone: '5-', vel: 94 },
          { at: 2, dur: 0.7, tone: 'R', vel: 110 },
          { at: 2.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 3, dur: 0.7, tone: '3', vel: 102 },
          { at: 3.75, dur: 0.22, tone: 'app', vel: 100 },
        ],
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1, dur: 0.9, tone: '5-', vel: 102 },
          { at: 2, dur: 0.7, tone: 'R', vel: 110 },
          { at: 2.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 3, dur: 0.24, tone: 'R', vel: 100 },
          { at: 3.25, dur: 0.24, tone: '3', vel: 100 },
          { at: 3.5, dur: 0.24, tone: '5', vel: 100 },
          { at: 3.75, dur: 0.22, tone: 'app', vel: 104 },
        ],
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1, dur: 0.7, tone: '3', vel: 104 },
          { at: 1.75, dur: 0.22, tone: '5-', vel: 94 },
          { at: 2, dur: 0.7, tone: 'R', vel: 110 },
          { at: 2.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 3.25, dur: 0.24, tone: '5', vel: 100 },
          { at: 3.5, dur: 0.24, tone: '3', vel: 100 },
          { at: 3.75, dur: 0.22, tone: 'app', vel: 104 },
        ],
      ],
      '3': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1, dur: 0.7, tone: '3', vel: 104 },
          { at: 1.75, dur: 0.22, tone: '5-', vel: 94 },
          { at: 2, dur: 0.24, tone: 'R', vel: 100 },
          { at: 2.25, dur: 0.24, tone: '3', vel: 100 },
          { at: 2.5, dur: 0.24, tone: '5', vel: 100 },
          { at: 2.75, dur: 0.22, tone: 'app', vel: 104 },
        ],
      ],
      '2': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1, dur: 0.7, tone: '3', vel: 104 },
          { at: 1.75, dur: 0.22, tone: 'app', vel: 100 },
        ],
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: '5-', vel: 96 },
          { at: 1.25, dur: 0.24, tone: '5', vel: 100 },
          { at: 1.5, dur: 0.24, tone: '3', vel: 100 },
          { at: 1.75, dur: 0.22, tone: 'app', vel: 104 },
        ],
      ],
      '1': [
        [
          { at: 0, dur: 0.7, tone: 'R', vel: 114 },
          { at: 0.75, dur: 0.22, tone: 'app', vel: 100 },
        ],
      ],
    },
  },

  comp: {
    program: 25,
    voicing: 'close',
    velocity: [50, 74],
    anticipation: 0,
    rhythms: {
      '4': [
        [...figure(0, true), ...figure(1, true), ...figure(2), ...figure(3)],
        BEATS.flatMap(strum),
        [...figure(0), ...strum(1), ...figure(2), ...strum(3)],
      ],
      '3': [[...figure(0), ...figure(1), ...strum(2)]],
      '2': [[...figure(0, true), ...figure(1, true)], [...figure(0), ...strum(1)]],
      '1': [figure(0)],
    },
  },

  drums: {
    kit: 0,
    countIn: [
      [0, 'sidestick', 84],
      [1, 'sidestick', 68],
      [2, 'sidestick', 68],
      [3, 'sidestick', 68],
    ],
    grooves: {
      middle: [
        { bars: 1, hits: pandeiro(0) },
      ],
      first: [
        {
          bars: 1,
          hits: [...pandeiro(0), [0, 'crash', 76, 1, 1.5]],
        },
      ],
      last: [
        {
          bars: 1,
          hits: [
            ...pandeiro(0).filter(([at]) => at < 3),
            [3, 'congaHigh', 74],
            [3.25, 'tambourine', 68],
            [3.5, 'congaHigh', 78],
            [3.75, 'tambourine', 74],
          ],
        },
      ],
    },
    ending: [
      [0, 'congaLow', 80],
      [0, 'tambourine', 66],
    ],
  },
}
