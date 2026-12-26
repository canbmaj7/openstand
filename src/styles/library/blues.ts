// Five more ways to play a blues. What tells the shuffles apart is who plays the shuffle:
//   Chicago    the snare, under quarter notes on the hi-hat
//   Texas      the snare and the cymbal, the bass drum on one and three
//   flat tire  the bass drum on the beat, the accent on the last triplet of each beat
// ("Lost in the Shuffle(s)" on the Drum Yoda's blog, Drumeo). The bass lines are R. Madora's for No Treble: the box up and
// down, the walking line of 1 3 5 6 8, one attack a note when it is fast; the rhumba is T. Gould's, in the same place.

import type { BassNote, BassPart, BassTone, CompPart, DrumHit, DrumPart, StyleDefinition } from '../types'
import { COUNT, ENDING, hits, note, SHORT_BASS } from '../write'

const BEATS = [0, 1, 2, 3]
const SKIPS = [0.5, 1.5, 2.5, 3.5] // the last triplet of the beat, once swung

/** Four notes, one to a beat; `twice` strikes each again on the last triplet. */
const line = (tones: BassTone[], twice = false): BassNote[] =>
  tones.flatMap((tone, i) => (twice ? [note(i, 0.55, tone, i % 2 ? 92 : 98), note(i + 0.5, 0.3, tone, 74)] : [note(i, 0.88, tone, i % 2 ? 92 : 98)]))

const WALK: BassNote[][] = [line(['R', '3', '5', '6']), line(['8', '6', '5', '3']), line(['R', '6', '5', '3'])]

const bassOf = (patterns: BassNote[][], program: number): BassPart => ({ mode: 'pattern', program, range: [28, 52], patterns: { ...SHORT_BASS, '4': patterns, '3': [[note(0, 0.88, 'R', 98), note(1, 0.88, '3', 90), note(2, 0.88, '5', 92)]] } })

/** Short chords after the beat, where the bass leaves room. */
const upbeats: CompPart['rhythms'] = { '4': [SKIPS.map((at) => [at, 0.3])], '3': [[[0.5, 0.3], [1.5, 0.3], [2.5, 0.3]]], '2': [[[0.5, 0.3], [1.5, 0.3]]], '1': [[[0.5, 0.3]]] }
const piano: CompPart = { program: 0, voicing: 'close', velocity: [58, 74], rhythms: upbeats }

const drumsOf = (beat: DrumHit[], kit = 0): DrumPart => ({
  kit,
  countIn: COUNT,
  grooves: { middle: [{ bars: 1, hits: beat }], first: [{ bars: 1, hits: [...beat, [0, 'crash', 84, 1, 2]] }] },
  ending: ENDING,
})

/** The snare plays the shuffle, leaning on two and four. */
const SNARE: DrumHit[] = [...hits('snare', 98, [1, 3]), ...hits('snare', 44, [0, 2]), ...hits('snare', 50, SKIPS)]
const RIDE_SHUFFLE: DrumHit[] = [...hits('ride', 80, BEATS), ...hits('ride', 58, SKIPS)]
const FOOT: DrumHit[] = hits('hhPedal', 62, [1, 3])

const base = { family: 'pop', swing: 0.67 } as const

export const chicagoShuffle: StyleDefinition = {
  ...base,
  id: 'chicago-shuffle',
  name: 'Chicago Shuffle',
  tempo: { default: 116, min: 70, max: 160 },
  bass: bassOf([line(['R', '3', '5', '6'], true), line(['8', '6', '5', '3'], true), line(['R', '6', '5', '3'], true)], 32),
  comp: piano,
  drums: drumsOf([...SNARE, ...hits('hhClosed', 78, BEATS), ...hits('kick', 92, [0, 2])]),
}

export const texasShuffle: StyleDefinition = {
  ...base,
  id: 'texas-shuffle',
  name: 'Texas Shuffle',
  tempo: { default: 124, min: 80, max: 170 },
  bass: bassOf([line(['R', '5', '7', '8'], true), line(['R', '8', '7', '5'], true)], 33),
  comp: { ...piano, program: 27, voicing: 'guitar', velocity: [64, 80] },
  drums: drumsOf([...SNARE, ...RIDE_SHUFFLE, ...hits('kick', 98, [0, 2])]),
}

export const flatTire: StyleDefinition = {
  ...base,
  id: 'flat-tire',
  name: 'Flat Tire Shuffle',
  tempo: { default: 126, min: 80, max: 180 },
  bass: bassOf(WALK, 32),
  comp: { ...piano, program: 26, voicing: 'guitar' },
  drums: drumsOf([...hits('snare', 88, SKIPS), ...RIDE_SHUFFLE, ...FOOT, ...hits('kick', 84, BEATS)]),
}

export const jumpBlues: StyleDefinition = {
  ...base,
  id: 'jump-blues',
  name: 'Jump Blues',
  tempo: { default: 176, min: 130, max: 230 },
  bass: bassOf(WALK, 32),
  comp: piano,
  drums: drumsOf([...hits('ride', 82, BEATS), ...hits('ride', 60, [1.5, 3.5]), ...FOOT, ...hits('snare', 92, [1, 3]), ...hits('kick', 72, BEATS)], 32),
}

export const rhumbaBlues: StyleDefinition = {
  id: 'rhumba-blues',
  name: 'Rhumba Blues',
  family: 'pop',
  swing: 0.5,
  tempo: { default: 126, min: 90, max: 160 },
  // The three side of the clave in every bar, climbing the chord
  bass: {
    mode: 'pattern',
    program: 33,
    range: [28, 52],
    patterns: {
      '4': [
        [note(0, 0.9, 'R', 98), note(1.5, 1.3, '3', 92), note(3, 0.9, '5', 94)],
        [note(0, 0.9, 'R', 98), note(1.5, 0.95, '3', 92), note(2.5, 0.45, '5', 88), note(3, 0.45, '6', 92), note(3.5, 0.45, '5', 86)],
      ],
      '3': [[note(0, 0.9, 'R', 98), note(1.5, 1.3, '5', 92)]],
      '2': [[note(0, 0.9, 'R', 98), note(1.5, 0.45, '5', 90)]],
      '1': [[note(0, 0.9, 'R')]],
    },
  },
  comp: { ...piano, program: 27, voicing: 'guitar', rhythms: { '4': [[[0, 0.5], [1.5, 0.9], [3, 0.5]]], '3': [[[0, 0.5], [1.5, 0.9]]], '2': [[[0, 0.5], [1.5, 0.4]]], '1': [[[0, 0.5]]] } },
  drums: drumsOf([...hits('ride', 70, BEATS), ...hits('ride', 50, SKIPS), ...hits('sidestick', 80, [1]), ...hits('tomMid', 72, [3]), ...hits('tomLow', 76, [3.5]), ...hits('kick', 90, [0, 1.5, 3])]),
}
