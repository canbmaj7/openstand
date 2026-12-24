// What a drummer does at the end of a phrase: now and then a short fill that sets up the next section.

import type { Chart } from '../music/chart'
import type { DrumHit, StyleFamily } from '../styles/types'
import { chance, pick } from './events'
import type { Bar } from './timeline'

/** A fill takes over from this beat of the bar, and the next bar may open with a crash. */
export interface Fill {
  from: number
  hits: DrumHit[]
  crash: number // chance of a crash on the bar it leads to
}

const PHRASE = 8 // bars, in a tune without sections
const SHORTEST = 8 // a loop shorter than this comes round too often for fills

// Up-tempo there is no room for two beats of triplets
const FAST = 220

function swingFill(beats: number, energy: number, bpm: number): Fill {
  const last = beats - 1
  if (energy > 0.7 && bpm < FAST && beats >= 3) {
    const around = pick<DrumHit[1][]>([
      ['snare', 'snare', 'tomHigh', 'snare', 'tomLow', 'kick'],
      ['snare', 'tomHigh', 'tomHigh', 'tomMid', 'tomLow', 'kick'],
    ])
    return { from: last - 1, hits: around.map((drum, i) => [last - 1 + i / 3, drum, 46 + i * 7]), crash: 0.6 }
  }
  const small: DrumHit[][] = [
    // Triplets on the snare, the last one sometimes on the tom
    [[last, 'snare', 48], [last + 1 / 3, 'snare', 56], [last + 2 / 3, chance(0.4) ? 'tomHigh' : 'snare', 68]],
    // Snare and bass drum together just before the bar line
    [[last + 0.5, 'snare', 74], [last + 0.5, 'kick', 58]],
    [[last, 'tomLow', 60], [last + 0.5, 'snare', 74]],
  ]
  return { from: last, hits: pick(bpm < FAST ? small : small.slice(1)), crash: 0.15 + 0.3 * energy }
}

function straightFill(beats: number, energy: number, swing: number): Fill {
  const long = beats >= 4 && chance(energy * 0.6)
  const from = beats - (long ? 2 : 1)
  const shuffled = swing > 0.55
  const steps = shuffled ? [0, 1 / 3, 2 / 3] : [0, 0.25, 0.5 + 1e-4, 0.75] // a hair past the half, so that it isn't swung
  const count = (beats - from) * steps.length
  const path = pick<DrumHit[1][]>([
    ['snare', 'snare', 'snare', 'snare', 'tomHigh', 'tomHigh', 'tomLow', 'tomLow'],
    ['snare', 'snare', 'tomHigh', 'tomHigh', 'snare', 'tomMid', 'tomLow', 'tomLow'],
    ['snare', 'hhClosed', 'snare', 'snare', 'tomHigh', 'snare', 'tomMid', 'tomLow'],
  ])
  const hits = Array.from({ length: count }, (_, i): DrumHit => {
    const at = from + Math.floor(i / steps.length) + steps[i % steps.length]
    return [at, path[path.length - count + i] ?? path[0], Math.round(66 + (34 * i) / count)]
  })
  return { from, hits: [...hits, [from, 'kick', 80]], crash: 0.85 }
}

/** The ends of phrases: the bar before a new section or chorus, or every eighth bar in a chart without sections. */
function phraseEnds(chart: Chart, bars: Bar[]): Set<Bar> {
  const ends = new Set<Bar>()
  const marked = chart.bars.some((bar, i) => i > 0 && bar.section)
  let inChorus = 0
  bars.forEach((bar, i) => {
    inChorus = bar.isFirst ? 1 : inChorus + 1
    const next = bars[i + 1]
    if (bar.measure < 0 || !next || next.measure < 0 || next.measure === bar.measure) return
    if (next.isFirst || (marked ? chart.bars[next.measure]?.section : inChorus % PHRASE === 0)) ends.add(bar)
  })
  return ends
}

/** Which bars get a fill, and how it goes. `energyAt` runs from 0 to 1 over a performance. */
export function planFills(
  chart: Chart,
  bars: Bar[],
  { family, swing, loopBars, energyAt, bpm = chart.bpm }: { bpm?: number; family: StyleFamily; swing: number; loopBars?: number; energyAt: (bar: Bar) => number },
): Map<Bar, Fill | 'own'> {
  const plan = new Map<Bar, Fill | 'own'>()
  if (loopBars !== undefined && loopBars < SHORTEST) return plan
  for (const bar of phraseEnds(chart, bars)) {
    if (bar.compound || bar.groups || bar.solo || bar.drumSolo || bar.silent || bar.beats < 2) continue
    const energy = energyAt(bar)
    const jazz = family === 'jazz' && swing > 0.55
    if (!chance(jazz ? 0.3 + 0.45 * energy : 0.4 + 0.35 * energy)) continue
    // Latin and world drummers have their own way into the next part, which their styles write out
    if (family === 'latin' || family === 'world') plan.set(bar, 'own')
    else plan.set(bar, jazz ? swingFill(bar.beats, energy, bpm) : straightFill(bar.beats, energy, swing))
  }
  return plan
}
