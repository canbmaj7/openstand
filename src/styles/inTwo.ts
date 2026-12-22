// The head in two: the bass plays half notes under the tune and walks when the solos start.

import { swingTwoFour } from './library/swing-two-four'
import type { BassNote, BassPart, StyleDefinition } from './types'

const note = (at: number, dur: number, tone: BassNote['tone'], vel?: number): BassNote => ({ at, dur, tone, ...(vel ? { vel } : {}) })

const TWO: Extract<BassPart, { mode: 'pattern' }>['patterns'] = {
  '4': [
    [note(0, 1.9, 'R', 96), note(2, 1.8, '5', 88)],
    [note(0, 1.9, 'R', 96), note(2, 1.8, '5-', 88)],
    [note(0, 1.9, 'R', 96), note(2, 1.8, '3', 86)],
    [note(0, 1.9, 'R', 96), note(2, 1.4, '5', 88), note(3.5, 0.4, 'app', 76)],
    [note(0, 1.4, 'R', 96), note(1.5, 0.4, 'R', 74), note(2, 1.8, '5', 88)],
  ],
  '3': [[note(0, 2.8, 'R', 96)], [note(0, 1.9, 'R', 96), note(2, 0.9, '5', 84)]],
  '2': [[note(0, 1.8, 'R', 94)]],
  '1': [[note(0, 0.9, 'R', 90)]],
}

/** The first chorus of a style whose bass walks; nothing for the others. */
export function inTwo(style: StyleDefinition): StyleDefinition['firstChorus'] {
  if (style.bass.mode !== 'walking') return undefined
  const { program, range } = style.bass
  const { drums } = style
  const light = swingTwoFour.firstChorus?.drums
  const swings = style.swing > 0.6 && drums.grooves.middle.some((groove) => groove.hits.some(([, drum]) => drum === 'ride'))
  return {
    bass: { mode: 'pattern', program, ...(range ? { range } : {}), patterns: TWO },
    // The drummer leaves the bass drum out and plays more softly
    ...(swings && light ? { drums: { ...light, kit: drums.kit } } : {}),
  }
}
