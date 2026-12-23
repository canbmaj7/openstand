// The drummer under the tune: the time moves from the ride to the hi-hat, opening on one and three and
// shut on two and four, and goes back to the ride when the solos start.

import type { DrumHit, DrumPart, StyleDefinition } from './types'

const EPS = 1e-6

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
export function headDrums(style: StyleDefinition): DrumPart | undefined {
  const { grooves } = style.drums
  const swings = style.family === 'jazz' && style.swing > 0.55
  if (!swings || !grooves.middle.every((g) => g.hits.some(([, drum]) => drum === 'ride'))) return undefined
  const moved = (list: typeof grooves.middle) => list.map((g) => ({ ...g, hits: onHiHat(g.hits, g.beats ?? 4) }))
  return {
    ...style.drums,
    grooves: { middle: moved(grooves.middle), ...(grooves.first ? { first: moved(grooves.first) } : {}), ...(grooves.last ? { last: grooves.last } : {}) },
  }
}
