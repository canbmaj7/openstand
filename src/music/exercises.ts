// Built-in practice exercises generated programmatically across all 12 keys.

import { chartFromMeasures, type Chart } from './chart'
import { keyPrefersFlats, noteName, spellRoot } from './chords'
import type { Tune } from './songs'

/** Pitch classes ordered up in fourths from the starting key. */
export function cycleOfFourths(start = 0): number[] {
  return Array.from({ length: 12 }, (_, i) => (start + i * 5) % 12)
}

/** Pitch classes ordered down in half steps from the starting key. */
export function halfStepsDown(start = 0): number[] {
  return Array.from({ length: 12 }, (_, i) => (start - i + 12) % 12)
}

function chordAt(keyPc: number, semitones: number, suffix: string): string {
  return `${spellRoot((keyPc + semitones) % 12, keyPc)}${suffix}`
}

function iiViMeasures(keys: readonly number[], minor = false): string[][] {
  return keys.flatMap((k) => {
    const ii = chordAt(k, 2, minor ? 'h7' : '-7')
    const v = chordAt(k, 7, minor ? '7b9' : '7')
    const i = chordAt(k, 0, minor ? '-6' : '^7')
    return [[ii], [v], [i], [i]]
  })
}

function bluesTune(id: string, title: string, bpm: number): Tune {
  const keys = cycleOfFourths()
  const measures = keys.flatMap((k) => {
    const I7 = chordAt(k, 0, '7')
    const IV7 = chordAt(k, 5, '7')
    const VI7 = chordAt(k, 9, '7')
    const ii7 = chordAt(k, 2, '-7')
    const V7 = chordAt(k, 7, '7')
    return [
      [I7],
      [IV7],
      [I7],
      [I7],
      [IV7],
      [IV7],
      [I7],
      [VI7],
      [ii7],
      [V7],
      [I7, VI7],
      [ii7, V7],
    ]
  })
  const chart = chartFromMeasures({ title, style: 'medium-swing', key: 0, bpm }, measures)
  keys.forEach((k, idx) => {
    chart.bars[idx * 12].section = noteName(k, keyPrefersFlats(k))
  })
  return makeExercise(id, chart)
}

function turnaroundMeasures(keys: readonly number[]): string[][] {
  return keys.flatMap((k) => {
    const bar1 = [chordAt(k, 0, '^7'), chordAt(k, 9, '-7')]
    const bar2 = [chordAt(k, 2, '-7'), chordAt(k, 7, '7')]
    return [bar1, bar2, [...bar1], [...bar2]]
  })
}

function dominantCycleMeasures(keys: readonly number[]): string[][] {
  return keys.map((k) => [chordAt(k, 0, '7')])
}

function makeExercise(id: string, chart: Chart): Tune {
  return {
    id,
    chart,
    source: 'example',
    playlist: 'Exercises',
    addedAt: 0,
  }
}

// ---- Exercises written as one phrase that moves through keys ----

type Step = [semitones: number, suffix: string]

/** "2:-7 7:7 | 0:^7 | %": semitones above the key, then the chord; % repeats the bar before. */
function phrase(text: string): Step[][] {
  const bars: Step[][] = []
  for (const bar of text.split('|').map((b) => b.trim())) {
    if (bar === '%') bars.push(bars[bars.length - 1])
    else
      bars.push(
        bar.split(/\s+/).map((token): Step => {
          const [step, suffix = ''] = token.split(':')
          return [Number(step), suffix]
        }),
      )
  }
  return bars
}

const everyKey = {
  fourths: cycleOfFourths(),
  halfDown: halfStepsDown(),
  halfUp: Array.from({ length: 12 }, (_, i) => i),
  // Two whole-tone rows, and three rows of minor thirds, reach all twelve keys
  wholeDown: [0, 10, 8, 6, 4, 2, 5, 3, 1, 11, 9, 7],
  thirds: [0, 3, 6, 9, 5, 8, 11, 2, 10, 1, 4, 7],
}

interface Moving {
  id: string
  title: string
  phrase: string
  keys?: readonly number[]
  style?: string
  bpm?: number
  minor?: boolean
  time?: [number, number]
}

function moving({ id, title, phrase: text, keys = everyKey.fourths, style = 'medium-swing', bpm = 130, minor, time }: Moving): Tune {
  const bars = phrase(text)
  const chart = chartFromMeasures(
    { title, style, key: keys[0], bpm, ...(minor ? { minor } : {}), ...(time ? { time } : {}) },
    keys.flatMap((k) => bars.map((bar) => bar.map(([step, suffix]) => chordAt(k, step, suffix)))),
  )
  // A phrase of a few lines is easier to find again with its key written over it
  if (bars.length >= 4 && keys.length > 1) {
    keys.forEach((k, i) => {
      chart.bars[i * bars.length].section = noteName(k, keyPrefersFlats(k))
    })
  }
  return makeExercise(id, chart)
}

const MORE: Moving[] = [
  // Cadences
  { id: 'ex-ii-v-i-short', title: 'ii–V–I in Two Bars', phrase: '2:-7 7:7 | 0:^7' },
  { id: 'ex-ii-v-i-minor-short', title: 'ii–V–i Minor in Two Bars', phrase: '2:h7 7:7b9 | 0:-6', minor: true },
  { id: 'ex-ii-v-i-whole-steps', title: 'ii–V–I Major (Whole Steps Down)', phrase: '2:-7 | 7:7 | 0:^7 | %', keys: everyKey.wholeDown },
  { id: 'ex-ii-v-i-thirds', title: 'ii–V–I Major (Minor Thirds Up)', phrase: '2:-7 | 7:7 | 0:^7 | %', keys: everyKey.thirds },
  { id: 'ex-ii-v-i-minor-half-steps', title: 'ii–V–i Minor (Half Steps Down)', phrase: '2:h7 | 7:7b9 | 0:-6 | %', keys: everyKey.halfDown, minor: true },
  { id: 'ex-ii-v-major-then-minor', title: 'ii–V–I, Relative Major Then Minor', phrase: '2:-7 | 7:7 | 0:^7 | 5:^7 | 11:h7 | 4:7b9 | 9:-6 | %' },
  { id: 'ex-ii-v-i-altered', title: 'ii–V–I with an Altered V', phrase: '2:-7 | 7:7alt | 0:^7 | %' },
  { id: 'ex-ii-v-i-tritone', title: 'ii–V–I with a Tritone Substitute', phrase: '2:-7 | 1:7 | 0:^7 | %' },
  { id: 'ex-backdoor', title: 'Backdoor Cadence (iv–♭VII–I)', phrase: '0:^7 | 5:-7 10:7 | 0:^7 | %' },
  { id: 'ex-iv-minor', title: 'IV to iv Minor to I', phrase: '0:^7 | 5:^7 | 5:-6 | 0:^7' },
  { id: 'ex-sus-resolve', title: 'Sus V to V to I', phrase: '7:7sus | 7:7 | 0:^7 | %', style: 'even-eighths' },
  { id: 'ex-ii-v-chain', title: 'ii–V Chain (Half Steps Down)', phrase: '2:-7 7:7', keys: everyKey.halfDown },
  { id: 'ex-ii-v-chain-whole', title: 'ii–V Chain (Whole Steps Down)', phrase: '2:-7 | 7:7', keys: everyKey.wholeDown },
  { id: 'ex-ii-v-i-waltz', title: 'ii–V–I in Three', phrase: '2:-7 | 7:7 | 0:^7 | %', style: 'jazz-waltz', bpm: 140, time: [3, 4] },
  { id: 'ex-ii-v-i-bossa', title: 'ii–V–I Bossa', phrase: '2:-7 | 7:7 | 0:^7 | %', style: 'bossa-nova' },
  // Turnarounds
  { id: 'ex-turnaround-iii-vi', title: 'iii–VI–ii–V Turnarounds', phrase: '4:-7 9:7 | 2:-7 7:7 | 0:^7 9:7 | 2:-7 7:7' },
  { id: 'ex-turnaround-minor', title: 'Minor Turnarounds', phrase: '0:-6 9:h7 | 2:h7 7:7b9 | 0:-6 9:h7 | 2:h7 7:7b9', minor: true },
  { id: 'ex-turnaround-tritone', title: 'Turnarounds with Tritone Substitutes', phrase: '0:^7 3:7 | 2:7 1:7 | 0:^7 3:7 | 2:7 1:7' },
  { id: 'ex-turnaround-major', title: 'Turnarounds in Major Sevenths', phrase: '0:^7 3:^7 | 8:^7 1:^7 | 0:^7 3:^7 | 8:^7 1:^7' },
  { id: 'ex-turnaround-diminished', title: 'Turnarounds with Diminished Chords', phrase: '0:^7 1:o7 | 2:-7 3:o7 | 4:-7 9:7 | 2:-7 7:7' },
  // Blues and rhythm
  { id: 'ex-minor-blues', title: 'Minor Blues in All Keys', phrase: '0:-7 | % | % | % | 5:-7 | % | 0:-7 | % | 8:7 | 7:7alt | 0:-7 | 2:h7 7:7b9', minor: true },
  {
    id: 'ex-blues-major-sevenths',
    title: 'Blues with Descending ii–Vs in All Keys',
    phrase: '0:^7 | 11:h7 4:7b9 | 9:-7 2:7 | 7:-7 0:7 | 5:7 | 5:-7 10:7 | 4:-7 9:7 | 3:-7 8:7 | 2:-7 | 7:7 | 0:^7 9:7 | 2:-7 7:7',
    bpm: 140,
  },
  { id: 'ex-blues-simple', title: 'Three-Chord Blues in All Keys', phrase: '0:7 | % | % | % | 5:7 | % | 0:7 | % | 7:7 | 5:7 | 0:7 | 7:7', style: 'shuffle', bpm: 110 },
  { id: 'ex-blues-sus', title: 'Blues with Sus Chords', phrase: '0:7sus | % | % | % | 5:7sus | % | 0:7sus | % | 8:7sus | 7:7sus | 0:7sus | 7:7sus', keys: [0], style: 'even-eighths', bpm: 140 },
  {
    id: 'ex-blues-waltz',
    title: 'Blues in Three',
    phrase: '0:7 | % | 5:7 | % | 0:7 | % | 7:-7 | 0:7 | 5:7 | % | 6:o7 | % | 0:7 | % | 4:-7 | 9:7b9 | 2:-7 | % | 7:7 | % | 0:7 | 9:7 | 2:-7 | 7:7',
    keys: [0],
    style: 'jazz-waltz',
    bpm: 150,
    time: [3, 4],
  },
  {
    id: 'ex-minor-blues-waltz',
    title: 'Minor Blues in Three',
    phrase: '0:-7 | % | % | % | 0:-7 | % | % | 0:7b9 | 5:-7 | % | % | % | 0:-7 | % | % | % | 2:h7 | % | 7:7alt | % | 0:-6 | % | 2:h7 | 7:7b9',
    keys: [0],
    style: 'jazz-waltz',
    bpm: 150,
    time: [3, 4],
    minor: true,
  },
  { id: 'ex-rhythm-a', title: 'Rhythm Changes A in All Keys', phrase: '0:^7 9:7 | 2:-7 7:7 | 4:-7 9:7 | 2:-7 7:7 | 0:7 | 5:7 6:o7 | 0:^7 9:7 | 2:-7 7:7', bpm: 160 },
  { id: 'ex-rhythm-bridge', title: 'Rhythm Changes Bridge in All Keys', phrase: '4:7 | % | 9:7 | % | 2:7 | % | 7:7 | %', bpm: 160 },
  // One kind of chord through every key
  { id: 'ex-major-fourths', title: 'Major Sevenths (Cycle of Fourths)', phrase: '0:^7 | %' },
  { id: 'ex-minor-fourths', title: 'Minor Sevenths (Cycle of Fourths)', phrase: '0:-7 | %' },
  { id: 'ex-half-diminished', title: 'Half-Diminished Chords (Half Steps Up)', phrase: '0:h7 | %', keys: everyKey.halfUp, bpm: 110 },
  { id: 'ex-diminished', title: 'Diminished Chords (Half Steps Up)', phrase: '0:o7 | %', keys: everyKey.halfUp, bpm: 110 },
  { id: 'ex-altered-cycle', title: 'Altered Dominants (Cycle of Fourths)', phrase: '0:7alt | %', bpm: 110 },
  { id: 'ex-lydian', title: 'Lydian Chords (Whole Steps Down)', phrase: '0:^7#11 | %', keys: everyKey.wholeDown, style: 'even-eighths' },
  { id: 'ex-sus-half-steps', title: 'Sus Chords (Half Steps Up)', phrase: '0:7sus | % | % | %', keys: everyKey.halfUp, style: 'even-eighths' },
  // Moving through a key, and out of it
  { id: 'ex-diatonic-cycle', title: 'Around One Key in Fourths', phrase: '0:^7 | 5:^7 | 11:h7 | 4:-7 | 9:-7 | 2:-7 | 7:7 | 0:^7' },
  { id: 'ex-minor-cycle', title: 'Around One Minor Key in Fourths', phrase: '0:-7 | 5:-7 | 10:7 | 3:^7 | 8:^7 | 2:h7 | 7:7b9 | 0:-6', minor: true },
  { id: 'ex-secondary-dominants', title: 'Secondary Dominants', phrase: '0:^7 | 9:7 | 2:-7 | 11:7 | 4:-7 | 0:7 | 5:^7 | 7:7' },
  { id: 'ex-minor-line', title: 'Minor Chord with a Moving Line', phrase: '0:- | 0:-^7 | 0:-7 | 0:-6', minor: true, bpm: 100 },
  { id: 'ex-major-thirds', title: 'Tonics a Major Third Apart', phrase: '0:^7 3:7 | 8:^7 11:7 | 4:^7 7:7 | 0:^7', bpm: 120 },
  // One chord to stay on
  // Sixteen bars to practise a feel over
  { id: 'ex-feel-bossa', title: 'Sixteen Bars of Bossa', phrase: '0:^7 | % | 6:h7 | 11:7b9 | 4:-7 | 9:7b9 | 2:-7 | 7:7 | 7:-7 | 0:7 | 5:^7 | 5:-6 | 4:-7 | 9:7 | 2:-7 | 7:7sus', keys: [0], style: 'bossa-nova' },
  { id: 'ex-feel-samba', title: 'Sixteen Bars of Samba', phrase: '0:-7 | % | 5:7 | % | 0:-7 | % | 8:^7 | 7:7b9 | 5:-7 | 10:7 | 3:^7 | 8:^7 | 2:h7 | 7:7b9 | 0:-6 | 7:7b9', keys: [0], minor: true, style: 'samba', bpm: 200 },
  { id: 'ex-feel-ballad', title: 'Sixteen Bars of Ballad', phrase: '0:^7 9:7b9 | 2:-7 7:7 | 0:^7 0:7 | 5:^7 10:7 | 4:-7 9:7b9 | 2:-7 1:7 | 0:^7 9:-7 | 2:-7 7:7 | 5:-7 10:7 | 3:^7 | 5:h7 10:7b9 | 3:-7 8:7 | 2:h7 7:7b9 | 4:-7 9:7b9 | 2:-7 7:7 | 0:^7 2:-7', keys: [0], style: 'ballad', bpm: 66 },
  { id: 'ex-vamp-dorian', title: 'Dorian Vamp', phrase: '2:-7 | % | % | % | % | % | % | %', keys: [0], style: 'even-eighths' },
  { id: 'ex-vamp-mixolydian', title: 'Dominant Vamp', phrase: '0:7 | % | % | % | % | % | % | %', keys: [0], style: 'funk', bpm: 100 },
  { id: 'ex-vamp-two-modes', title: 'Dorian, Up a Half Step and Back', phrase: `${Array(8).fill('2:-7').join(' | ')} | ${Array(8).fill('3:-7').join(' | ')} | ${Array(8).fill('2:-7').join(' | ')}`, keys: [0], bpm: 140 },
]

export const EXERCISES: Tune[] = [
  makeExercise(
    'ex-ii-v-i-major-fourths',
    chartFromMeasures(
      { title: 'ii–V–I Major (Cycle of Fourths)', style: 'medium-swing', key: 0, bpm: 140 },
      iiViMeasures(cycleOfFourths()),
    ),
  ),
  makeExercise(
    'ex-ii-v-i-major-half-steps',
    chartFromMeasures(
      { title: 'ii–V–I Major (Half Steps Down)', style: 'medium-swing', key: 0, bpm: 140 },
      iiViMeasures(halfStepsDown()),
    ),
  ),
  makeExercise(
    'ex-ii-v-i-minor-fourths',
    chartFromMeasures(
      { title: 'ii–V–i Minor (Cycle of Fourths)', style: 'medium-swing', key: 0, minor: true, bpm: 130 },
      iiViMeasures(cycleOfFourths(), true),
    ),
  ),
  bluesTune('ex-blues-all-keys', 'Blues in All Keys', 132),
  makeExercise(
    'ex-turnarounds-all-keys',
    chartFromMeasures(
      { title: 'Turnarounds in All Keys', style: 'medium-swing', key: 0, bpm: 140 },
      turnaroundMeasures(cycleOfFourths()),
    ),
  ),
  makeExercise(
    'ex-dominant-cycle',
    chartFromMeasures(
      { title: 'Dominant Cycle', style: 'medium-swing', key: 0, bpm: 140 },
      dominantCycleMeasures(cycleOfFourths()),
    ),
  ),
  ...MORE.map(moving),
]
