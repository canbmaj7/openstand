// The drummer under the tune: the time moves from the ride to the hi-hat, opening on one and three and
// shut on two and four, and goes back to the ride when the solos start. A slow tune starts on brushes.

import { BRUSH_KIT } from './drums'
import type { DrumHit, DrumPart, StyleDefinition } from './types'

const EPS = 1e-6
const SLOW = 112
const JAZZ_KIT = 32

const swish: DrumHit[] = [
  [0, 'brushSwirl', 48, 1, 1.9],
  [2, 'brushSwirl', 48, 1, 1.9],
  [0, 'snare', 48],
  [1, 'snare', 62],
  [1.5, 'snare', 40, 0.7],
  [2, 'snare', 48],
  [3, 'snare', 62],
  [3.5, 'snare', 40, 0.7],
  [1, 'hhPedal', 64],
  [3, 'hhPedal', 64],
  [0, 'kick', 40, 0.6],
  [2, 'kick', 36, 0.4],
]

function onHiHat(hits: DrumHit[], beats: number): DrumHit[] {
  return hits
    .filter(([, drum]) => drum !== 'hhPedal') // the foot is busy opening and closing them
    .flatMap(([at, drum, vel, chance, dur]): DrumHit[] => {
      if (drum !== 'ride') return [[at, drum, vel, chance, dur]]
      const beat = at % beats
      const open = beats === 4 && (Math.abs(beat) < EPS || Math.abs(beat - 2) < EPS)
      return [[at, open ? 'hhOpen' : 'hhClosed', open ? vel - 22 : vel - 4, chance, open ? 0.9 : 0.25]]
    })
}

/** The first chorus of a swing drummer on the ride; nothing for the others. */
export function headDrums(style: StyleDefinition, bpm = 120): DrumPart | undefined {
  const { grooves } = style.drums
  if (style.drums.asDrawn) return undefined
  const swings = style.family === 'jazz' && style.swing > 0.55
  if (!swings || !grooves.middle.every((g) => g.hits.some(([, drum]) => drum === 'ride'))) return undefined
  if (bpm < SLOW && style.drums.kit === JAZZ_KIT && !style.contrast && grooves.middle.every((g) => (g.beats ?? 4) === 4)) {
    return { ...style.drums, kit: BRUSH_KIT, grooves: { middle: [{ bars: 1, hits: swish }] } }
  }
  const moved = (list: typeof grooves.middle) => list.map((g) => ({ ...g, hits: onHiHat(g.hits, g.beats ?? 4) }))
  return {
    ...style.drums,
    grooves: { middle: moved(grooves.middle), ...(grooves.first ? { first: moved(grooves.first) } : {}), ...(grooves.last ? { last: grooves.last } : {}) },
  }
}
