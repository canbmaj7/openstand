// A way through a whole tune on the neck: one shape for every chord, chosen so the hand moves as little
// as it can from each to the next.

import type { Chart } from './chart'
import { chordKey, parseChord, transposeChord, type Chord } from './chords'
import { guitarShapes, ukuleleShapes, type FretShape } from './fretboard'
import { jazzGuitarShapes, type GuitarVoicing } from './jazzGuitar'

export interface TuneStep {
  bar: number // written bar
  at: number // where in the bar, 0 to 1
  chord: Chord
}

/** Every change of chord in the order it is written; a chord that is only held or repeated is one step. */
export function tuneSteps(chart: Chart, transpose: number): TuneStep[] {
  const steps: TuneStep[] = []
  let before = ''
  chart.bars.forEach((bar, index) => {
    if (bar.spacer) return
    const total = bar.chords.reduce((sum, c) => sum + c.beats, 0)
    let beat = 0
    for (const { symbol, beats } of bar.chords) {
      const parsed = symbol ? parseChord(symbol) : null
      const key = parsed ? chordKey(parsed) : ''
      if (parsed && key !== before) steps.push({ bar: index, at: total ? beat / total : 0, chord: transposeChord(parsed, transpose) })
      before = key
      beat += beats
    }
  })
  return steps
}

/** The step that sounds at a place in the tune; -1 before the first. */
export function stepAt(steps: TuneStep[], bar: number, at: number): number {
  return steps.findLastIndex((s) => s.bar < bar || (s.bar === bar && s.at <= at + 1e-6))
}

const fretted = (shape: FretShape) => shape.frets.filter((f): f is number => f !== null && f > 0)

function place(shape: FretShape): number {
  const frets = fretted(shape)
  return frets.length ? frets.reduce((a, b) => a + b, 0) / frets.length : 0
}

// Fingers that stay cost nothing; the rest pay for how far the hand travels and for changing strings
function move(from: FretShape, to: FretShape): number {
  let cost = Math.abs(place(from) - place(to))
  from.frets.forEach((fret, s) => {
    const next = to.frets[s]
    if (fret === null && next === null) return
    if (fret === null || next === null) cost += 0.6
    else cost += Math.min(3, Math.abs(fret - next)) * 0.35
  })
  return cost
}

const candidates = (chord: Chord, voicing: GuitarVoicing | 'ukulele'): FretShape[] => {
  if (voicing === 'ukulele') return ukuleleShapes(chord)
  const jazz = voicing === 'open' ? [] : jazzGuitarShapes(chord, voicing)
  // A chord without the chosen kind of voicing (C5, Csus2) falls back to the open shapes
  return jazz.length ? jazz : guitarShapes(chord)
}

/** The least travelled way through the chords, staying near a fret. */
export function guitarPath(chords: Chord[], voicing: GuitarVoicing | 'ukulele', near: number): FretShape[] {
  const options = chords.map((chord) => candidates(chord, voicing))
  const away = (shape: FretShape) => Math.abs(place(shape) - near) * 0.4
  const best: { cost: number; from: number }[][] = []
  options.forEach((shapes, i) => {
    best.push(
      shapes.map((shape) => {
        if (i === 0) return { cost: away(shape), from: -1 }
        let choice = { cost: Infinity, from: 0 }
        options[i - 1].forEach((prev, j) => {
          const cost = best[i - 1][j].cost + move(prev, shape)
          if (cost < choice.cost) choice = { cost, from: j }
        })
        return { cost: choice.cost + away(shape), from: choice.from }
      }),
    )
  })
  const out: FretShape[] = []
  let at = best.length ? best[best.length - 1].reduce((low, { cost }, j, all) => (cost < all[low].cost ? j : low), 0) : 0
  for (let i = options.length - 1; i >= 0; i--) {
    out[i] = options[i][at]
    at = best[i][at].from
  }
  return out
}

/** Strings pressed at the same fret in both shapes, so the finger can stay. */
export function sharedStrings(a: FretShape, b: FretShape): number {
  return a.frets.filter((fret, s) => fret !== null && fret > 0 && fret === b.frets[s]).length
}
