// Small helpers that keep the style files short enough to read.

import type { BassNote, ByChordLength, CompHit, DrumHit, Groove } from './types'
import type { DrumName } from './drums'

export const note = (at: number, dur: number, tone: BassNote['tone'], vel?: number): BassNote => ({ at, dur, tone, ...(vel ? { vel } : {}) })

/** The same drum at several places in the bar. */
export const hits = (drum: DrumName, vel: number, positions: number[], chance?: number): DrumHit[] =>
  positions.map((at): DrumHit => (chance === undefined ? [at, drum, vel] : [at, drum, vel, chance]))

/** The same bar again, some beats later. */
export const later = (bar: DrumHit[], beats = 4): DrumHit[] => bar.map(([at, ...rest]): DrumHit => [at + beats, ...rest])

/** A one-bar beat, played alternately plain and with a small variation. */
export const oneBar = (time: DrumHit[], ...extras: DrumHit[][]): Groove[] => extras.map((extra) => ({ bars: 1, hits: [...time, ...extra] }))

export const crashOnOne = (time: DrumHit[], vel = 92): Groove[] => [{ bars: 1, hits: [...time, [0, 'crash', vel, 1, 2]] }]

export const COUNT: DrumHit[] = hits('sidestick', 85, [0, 1, 2, 3])

export const ENDING: DrumHit[] = [
  [0, 'crash', 104, 1, 3],
  [0, 'kick', 98],
]

/** Bass notes for chords shorter than a bar, enough for most styles. */
export const SHORT_BASS: ByChordLength<BassNote[]> = {
  '2': [[note(0, 0.95, 'R'), note(1, 0.9, 'app')], [note(0, 1.8, 'R')]],
  '1': [[note(0, 0.9, 'R')]],
}

export const SHORT_COMP: ByChordLength<CompHit[]> = {
  '2': [[[0, 1.7]], [[0, 0.8], [1.5, 0.4]]],
  '1': [[[0, 0.8]]],
}
