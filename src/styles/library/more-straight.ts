// Straight ballads and sixteenths, and the pop styles: rock, slow rock, R&B, house.

import { ballad } from './ballad'
import { BALLAD_PHRASES } from '../phrases'
import type { BassNote, DrumHit, StyleDefinition } from '../types'
import { COUNT, crashOnOne, ENDING, hits, later, note, oneBar, SHORT_BASS, SHORT_COMP } from '../write'

const EIGHTHS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]
const SIXTEENTHS = Array.from({ length: 16 }, (_, i) => i / 4)

const ballad8: DrumHit[] = [
  ...hits('ride', 58, [0, 1, 2, 3]),
  ...hits('ride', 42, [0.5, 1.5, 2.5, 3.5]),
  ...hits('sidestick', 58, [3]),
  ...hits('hhPedal', 58, [1, 3]),
  ...hits('kick', 52, [0]),
  ...hits('kick', 42, [2.5], 0.6),
]

export const balladEven: StyleDefinition = {
  id: 'ballad-even',
  name: 'Ballad Even 8ths',
  family: 'jazz',
  swing: 0.5,
  tempo: { default: 66, min: 46, max: 96 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 55],
    patterns: {
      ...SHORT_BASS,
      '4': [
        [note(0, 1.4, 'R'), note(1.5, 0.45, '5', 76), note(2, 1.9, '5')],
        [note(0, 2.4, 'R'), note(2.5, 1.4, '5', 80)],
        [note(0, 1.9, 'R'), note(2, 1.4, '8', 82), note(3.5, 0.45, 'app', 76)],
      ],
      '3': [[note(0, 1.9, 'R'), note(2, 0.95, '5', 82)]],
    },
  },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [44, 60],
    anticipation: 0.1,
    pedal: true,
    phrases: { '4': BALLAD_PHRASES },
    rhythms: { '4': [[[0, 3.8]], [[0, 1.4], [1.5, 2.3]]], '3': [[[0, 2.8]]], ...SHORT_COMP },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: oneBar(ballad8, [], hits('sidestick', 38, [1.5], 0.5)),
      last: oneBar(ballad8, [[3.25, 'tomMid', 46], [3.5, 'tomLow', 52]]),
    },
    ending: [[0, 'ride', 66, 1, 3], [0, 'kick', 50]],
  },
}

// Double-time feel: the chords last as long as written while the band swings twice as fast on top of
// them. The swung notes fall between the sixteenths, so they are written out where they sound.
const SKIP = 1 / 3
const doubleTime: DrumHit[] = [
  ...[0, 1, 2, 3].flatMap((beat): DrumHit[] => [
    [beat, 'ride', 66],
    [beat + 0.5, 'ride', 76],
    [beat + 0.5 + SKIP, 'ride', 50, 0.85],
    [beat + 0.5, 'hhPedal', 66],
    [beat, 'kick', 30],
  ]),
]
const walkEighths = (...tones: BassNote['tone'][]): BassNote[] => tones.map((tone, i) => note(i / 2, 0.45, tone, i % 2 ? 82 : 90))

/** A ballad under the tune; behind the solos the band plays two bars of its own in every written one. */
export const balladDoubleTime: StyleDefinition = {
  ...ballad,
  id: 'ballad-double-time',
  name: 'Ballad Double Time',
  tempo: { default: 66, min: 46, max: 96 },
  contrast: {
    turns: 'choruses',
    swing: 0.5,
    bass: {
      mode: 'pattern',
      program: 32,
      range: [28, 55],
      patterns: {
        '4': [
          walkEighths('R', '3', '5', '3', '8', '5', '3', 'app'),
          walkEighths('R', '5', '3', '5', 'R', '3', '5', 'app'),
          [note(0, 0.95, 'R'), note(1, 0.95, '5'), note(2, 0.95, 'R'), note(3, 0.45, '5'), note(3.5, 0.45, 'app')],
        ],
        '3': [walkEighths('R', '3', '5', '8', '5', 'app')],
        '2': [walkEighths('R', '3', '5', 'app'), walkEighths('R', '5', '3', 'app')],
        '1': [walkEighths('R', 'app')],
      },
    },
    comp: {
      program: 0,
      voicing: 'rootless',
      velocity: [48, 64],
      rhythms: {
        '4': [
          [[0, 0.45], [0.5 + SKIP, 0.2], [2, 1.6]],
          [[0.5 + SKIP, 0.2], [1.5, 0.3], [2.5 + SKIP, 0.9]],
          [[0, 1.8], [2.5 + SKIP, 0.2], [3.5, 0.3]],
          [[0, 3.4]],
          [[0.5, 0.2], [1.5 + SKIP, 0.2], [2.5, 0.2], [3.5 + SKIP, 0.15]],
        ],
        '3': [[[0, 1.4], [1.5 + SKIP, 0.8]]],
        '2': [[[0, 0.45], [0.5 + SKIP, 0.6]], [[0, 1.6]]],
        '1': [[[0, 0.7]]],
      },
    },
    drums: {
      kit: ballad.drums.kit,
      countIn: COUNT,
      grooves: {
        middle: oneBar(doubleTime, [], [[1 + SKIP * 2, 'snare', 44, 0.6], [3 + SKIP * 2, 'snare', 42, 0.4]]),
        last: oneBar(doubleTime, [[3, 'snare', 62], [3 + SKIP, 'snare', 58], [3.5, 'snare', 70], [3.5 + SKIP, 'snare', 76]]),
      },
      ending: ENDING,
    },
  },
}

const loose16: DrumHit[] = [
  ...hits('ride', 74, [0, 1, 2, 3]),
  ...hits('ride', 48, [0.5, 1.5, 2.5, 3.5]),
  ...hits('ride', 38, [0.75, 2.75], 0.6),
  ...hits('sidestick', 80, [1, 3]),
  ...hits('snare', 32, [1.75, 2.25], 0.5),
  ...hits('hhPedal', 54, [1, 3]),
]

export const evenSixteenths: StyleDefinition = {
  id: 'even-16ths',
  name: 'Even 16ths',
  family: 'jazz',
  swing: 0.5,
  tempo: { default: 90, min: 64, max: 122 },
  bass: {
    mode: 'pattern',
    program: 32,
    range: [28, 53],
    patterns: {
      '4': [
        [note(0, 0.7, 'R', 98), note(0.75, 0.6, '5', 84), note(1.5, 0.9, '8', 90), note(2.5, 0.45, 'R', 88), note(3.25, 0.6, '5', 84)],
        [note(0, 1.2, 'R', 98), note(1.75, 0.2, '5', 80), note(2, 0.7, 'R', 92), note(2.75, 0.6, '7', 82), note(3.5, 0.4, 'app', 84)],
        [note(0, 0.7, 'R', 98), note(0.75, 1.1, 'R', 82), note(2.25, 0.7, '5', 88), note(3, 0.9, '3', 84)],
      ],
      '3': [[note(0, 0.7, 'R', 96), note(0.75, 1, '5', 84), note(2, 0.8, 'app', 84)]],
      '2': [[note(0, 0.7, 'R', 96), note(0.75, 0.6, '5', 82), note(1.5, 0.4, 'app', 84)]],
      '1': [[note(0, 0.7, 'R')]],
    },
  },
  comp: {
    program: 0,
    voicing: 'rootless',
    velocity: [52, 70],
    rhythms: {
      '4': [
        [[0, 0.6], [0.75, 0.2], [2.5, 1.2]],
        [[0.75, 0.6], [1.5, 0.2], [2.75, 0.9]],
        [[0, 1.4], [1.75, 0.2], [3.25, 0.5]],
        [[0.5, 0.2], [1.25, 0.2], [2, 1.6]],
        [[0, 3.2]],
      ],
      '3': [[[0, 0.6], [0.75, 0.2], [2, 0.7]]],
      '2': [[[0, 0.6], [0.75, 0.9]], [[0.5, 0.2], [1.25, 0.5]]],
      '1': [[[0, 0.6]]],
    },
  },
  drums: {
    kit: 32,
    countIn: COUNT,
    grooves: {
      middle: [
        { bars: 1, hits: [...loose16, ...hits('kick', 78, [0, 2.5]), ...hits('kick', 60, [0.75], 0.5)] },
        { bars: 1, hits: [...loose16, ...hits('kick', 78, [0, 1.75]), ...hits('kick', 66, [2.75])] },
      ],
      first: crashOnOne([...loose16, ...hits('kick', 82, [0, 2.5])], 80),
      last: oneBar(loose16, [...hits('kick', 78, [0, 2]), [2.75, 'snare', 60], [3.25, 'tomHigh', 68], [3.5, 'tomMid', 74], [3.75, 'tomLow', 80]]),
    },
    ending: ENDING,
  },
}

const rockTime = [...hits('hhClosed', 88, [0, 1, 2, 3]), ...hits('hhClosed', 70, [0.5, 1.5, 2.5, 3.5]), ...hits('snare', 110, [1, 3])]

export const rock: StyleDefinition = {
  id: 'rock',
  name: 'Rock',
  family: 'pop',
  swing: 0.5,
  tempo: { default: 120, min: 80, max: 180 },
  bass: {
    mode: 'pattern',
    program: 34,
    range: [28, 48],
    patterns: {
      '4': [
        EIGHTHS.map((at) => note(at, 0.44, 'R', at % 1 ? 90 : 102)),
        EIGHTHS.map((at) => note(at, 0.44, at === 3.5 ? 'app' : at === 3 ? '5' : 'R', at % 1 ? 90 : 102)),
      ],
      '3': [EIGHTHS.slice(0, 6).map((at) => note(at, 0.44, 'R', at % 1 ? 90 : 102))],
      '2': [EIGHTHS.slice(0, 4).map((at) => note(at, 0.44, 'R', at % 1 ? 90 : 102))],
      '1': [[note(0, 0.44, 'R', 102), note(0.5, 0.44, 'R', 90)]],
    },
  },
  comp: {
    program: 27, // clean electric guitar
    voicing: 'guitar',
    velocity: [66, 84],
    anticipation: 0.15,
    rhythms: {
      '4': [
        [[0, 0.9], [1, 0.4], [1.5, 0.9], [2.5, 0.4], [3, 0.4], [3.5, 0.4]],
        [[0, 1.4], [1.5, 0.4], [2, 1.4], [3.5, 0.4]],
        [[0, 0.4], [0.5, 0.4], [1.5, 0.4], [2, 0.9], [3, 0.4], [3.5, 0.4]],
      ],
      '3': [[[0, 0.9], [1, 0.4], [1.5, 0.4], [2, 0.8]]],
      '2': [[[0, 0.9], [1, 0.4], [1.5, 0.4]]],
      '1': [[[0, 0.8]]],
    },
  },
  drums: {
    kit: 16, // power kit
    countIn: COUNT,
    grooves: {
      middle: [
        { bars: 2, hits: [...rockTime, ...later(rockTime), ...hits('kick', 110, [0, 2, 4, 6]), ...hits('kick', 96, [2.5, 5.5])] },
        { bars: 2, hits: [...rockTime, ...later(rockTime), ...hits('kick', 110, [0, 4]), ...hits('kick', 98, [1.5, 2.5, 5.5, 6.5]), [7.5, 'hhOpen', 80, 0.7]] },
      ],
      first: crashOnOne([...rockTime, ...hits('kick', 112, [0, 2, 2.5])], 108),
      last: [{ bars: 1, hits: [...rockTime.filter(([at]) => at < 2), [0, 'kick', 110], ...hits('snare', 98, [2, 2.25, 2.5]), [3, 'tomHigh', 102], [3.25, 'tomMid', 100], [3.5, 'tomLow', 108], [3.75, 'tomLow', 104]] }],
    },
    ending: [...ENDING, [0, 'snare', 104]],
  },
}

const slowHats: DrumHit[] = SIXTEENTHS.map((at): DrumHit => [at, 'hhClosed', at % 1 === 0 ? 68 : at % 0.5 === 0 ? 54 : 34])
const slowBeat: DrumHit[] = [...slowHats, ...hits('snare', 96, [1, 3]), ...hits('kick', 96, [0]), ...hits('kick', 86, [2])]

export const slowRock: StyleDefinition = {
  id: 'slow-rock',
  name: 'Slow Rock',
  family: 'pop',
  swing: 0.5,
  tempo: { default: 72, min: 50, max: 100 },
  bass: {
    mode: 'pattern',
    program: 33,
    range: [28, 48],
    patterns: {
      '4': [
        [note(0, 1.9, 'R', 96), note(2, 1.9, 'R', 90)],
        [note(0, 1.7, 'R', 96), note(1.75, 0.2, 'R', 78), note(2, 1.4, 'R', 90), note(3.5, 0.4, '5', 82)],
        [note(0, 1.4, 'R', 96), note(1.5, 0.4, '5', 80), note(2, 1.4, '8', 88), note(3.5, 0.4, 'app', 80)],
      ],
      '3': [[note(0, 1.9, 'R', 96), note(2, 0.9, '5', 84)]],
      '2': [[note(0, 1.8, 'R', 94)], [note(0, 1.4, 'R', 94), note(1.5, 0.4, 'app', 80)]],
      '1': [[note(0, 0.9, 'R')]],
    },
  },
  comp: {
    program: 0,
    voicing: 'close',
    velocity: [54, 72],
    pedal: true,
    rhythms: {
      '4': [
        EIGHTHS.map((at): [number, number, number] => [at, 0.48, at === 0 ? 70 : at % 1 ? 50 : 58]),
        [[0, 0.95, 70], [1, 0.95, 58], [2, 0.95, 62], [3, 0.95, 58]],
        [[0, 1.4, 70], [1.5, 0.4, 56], [2, 1.9, 64]],
      ],
      '3': [[[0, 0.95, 68], [1, 0.95, 56], [2, 0.95, 56]]],
      '2': [[[0, 0.95, 68], [1, 0.95, 56]], [[0, 0.48, 68], [0.5, 0.48, 50], [1, 0.48, 58], [1.5, 0.48, 50]]],
      '1': [[[0, 0.9]]],
    },
  },
  drums: {
    kit: 0,
    countIn: COUNT,
    grooves: {
      middle: oneBar(slowBeat, [], hits('kick', 74, [2.5], 0.7), [[3.75, 'hhOpen', 56, 0.5]]),
      first: crashOnOne(slowBeat, 96),
      last: [{ bars: 1, hits: [...slowBeat.filter(([at]) => at < 3), [3, 'snare', 92], [3.25, 'tomHigh', 84], [3.5, 'tomMid', 90], [3.75, 'tomLow', 96]] }],
    },
    ending: ENDING,
  },
}

// R&B: a late, sparse bass drum, finger snaps' place taken by the cross-stick, and hats that shiver now and then
const rnbTime = [...hits('hhClosed', 60, [0, 1, 2, 3]), ...hits('hhClosed', 72, [0.5, 1.5, 2.5, 3.5]), ...hits('sidestick', 96, [1, 3]), ...hits('clap', 58, [1, 3])]

export const rnb: StyleDefinition = {
  id: 'rnb',
  name: 'R&B',
  family: 'pop',
  swing: 0.5,
  tempo: { default: 88, min: 62, max: 112 },
  bass: {
    mode: 'pattern',
    program: 33,
    range: [28, 47],
    patterns: {
      '4': [
        [note(0, 1.2, 'R', 102), note(1.75, 0.2, 'R', 84), note(2.75, 0.6, '5', 86), note(3.5, 0.4, 'app', 82)],
        [note(0, 0.7, 'R', 102), note(0.75, 0.9, 'R', 84), note(1.75, 1, '8', 86), note(3.25, 0.5, '7', 80)],
        [note(0, 1.4, 'R', 102), note(1.75, 1.6, 'R', 88)],
      ],
      '3': [[note(0, 1.4, 'R', 100), note(1.75, 1, '5', 86)]],
      '2': [[note(0, 1.2, 'R', 100), note(1.75, 0.2, 'app', 82)], [note(0, 0.7, 'R', 100), note(0.75, 0.9, 'R', 84)]],
      '1': [[note(0, 0.8, 'R', 98)]],
    },
  },
  comp: {
    program: 4,
    voicing: 'rootless',
    velocity: [54, 72],
    pedal: true,
    rhythms: {
      '4': [[[0, 3.8]], [[0, 1.6], [1.75, 2]], [[0, 0.7], [0.75, 2.8]], [[0, 2.6], [2.75, 1]]],
      '3': [[[0, 2.8]]],
      '2': [[[0, 1.8]], [[0, 0.7], [0.75, 1.1]]],
      '1': [[[0, 0.9]]],
    },
  },
  drums: {
    kit: 25, // electronic drum machine
    countIn: COUNT,
    grooves: {
      middle: [
        { bars: 2, hits: [...rnbTime, ...later(rnbTime), ...hits('kick', 104, [0, 4]), ...hits('kick', 90, [1.75, 5.75, 7.75])] },
        { bars: 2, hits: [...rnbTime, ...later(rnbTime), ...hits('kick', 104, [0, 4]), ...hits('kick', 90, [1.75, 2.5, 6.25]), ...hits('hhClosed', 44, [6.75, 7.25, 7.375, 7.625])] },
      ],
      last: oneBar(rnbTime, [...hits('kick', 102, [0, 1.75]), [3.25, 'clap', 70], [3.5, 'snare', 82], [3.75, 'snare', 90]]),
    },
    ending: ENDING,
  },
}

const fourFloor: DrumHit[] = [
  ...hits('kick', 112, [0, 1, 2, 3]),
  ...hits('hhOpen', 72, [0.5, 1.5, 2.5, 3.5]),
  ...hits('clap', 92, [1, 3]),
  ...hits('shaker', 36, SIXTEENTHS),
]

export const house: StyleDefinition = {
  id: 'house',
  name: 'House',
  family: 'pop',
  swing: 0.5,
  tempo: { default: 122, min: 105, max: 135 },
  bass: {
    mode: 'pattern',
    program: 38,
    range: [28, 47],
    patterns: {
      '4': [
        [note(0.5, 0.3, 'R', 100), note(1.25, 0.2, 'R', 88), note(1.75, 0.3, '5', 92), note(2.5, 0.3, 'R', 98), note(3.5, 0.3, '8', 94)],
        [note(0.5, 0.4, 'R', 100), note(1.5, 0.4, 'R', 96), note(2.5, 0.4, 'R', 98), note(3.25, 0.2, '7', 88), note(3.5, 0.4, '8', 94)],
      ],
      '3': [[note(0.5, 0.4, 'R', 100), note(1.5, 0.4, 'R', 96), note(2.5, 0.4, '5', 94)]],
      '2': [[note(0.5, 0.4, 'R', 100), note(1.5, 0.4, '8', 94)]],
      '1': [[note(0.5, 0.4, 'R', 98)]],
    },
  },
  comp: {
    program: 1,
    voicing: 'close',
    velocity: [66, 84],
    rhythms: {
      '4': [
        [[0, 0.3], [0.75, 0.3], [1.5, 0.3], [2.5, 0.3], [3.25, 0.3]],
        [[0.5, 0.3], [1.25, 0.3], [2, 0.3], [2.75, 0.3], [3.5, 0.3]],
        [[0, 0.3], [0.75, 0.3], [1.5, 1.8]],
      ],
      '3': [[[0, 0.3], [0.75, 0.3], [1.5, 0.3], [2.5, 0.3]]],
      '2': [[[0, 0.3], [0.75, 0.3], [1.5, 0.3]]],
      '1': [[[0, 0.3], [0.75, 0.2]]],
    },
  },
  drums: {
    kit: 25,
    countIn: COUNT,
    grooves: {
      middle: oneBar(fourFloor, [], hits('tambourine', 48, [0.75, 2.75], 0.7)),
      first: crashOnOne(fourFloor, 88),
      last: oneBar(fourFloor, [...hits('snare', 70, [2.5, 2.75]), ...hits('snare', 84, [3.25, 3.5, 3.75])]),
    },
    ending: ENDING,
  },
}
