// What a band does differently as the tempo goes up: the swing gets straighter.

import type { StyleDefinition } from '../styles/types'

const STRAIGHT = 0.55 // up to here a style doesn't swing
const EASY = 170 // up to here there is time for a full triplet swing

/** Where the off-beat eighth falls at a tempo: never later than the style has it. */
export function swingAt(swing: number, bpm: number): number {
  if (swing <= STRAIGHT) return swing
  return Math.max(STRAIGHT, Math.min(swing, 0.67 - 0.001 * Math.max(0, bpm - EASY)))
}

/** The style as it is played at a tempo. */
export function atTempo(style: StyleDefinition, bpm: number): StyleDefinition {
  if (style.swingChosen) return style
  const contrast = style.contrast && { ...style.contrast, swing: swingAt(style.contrast.swing, bpm) }
  return { ...style, swing: swingAt(style.swing, bpm), ...(contrast ? { contrast } : {}) }
}
