// The piano listens to the tune: where the melody leans on a note between the beats, a chord often
// lands with it. The chord that was coming anyway moves there, so the comping gets little busier.

import type { CompHit } from '../styles/types'
import { chance } from './events'
import type { Slot } from './timeline'

const EPS = 1e-6
const NEAR = 0.75 // a chord this close to the accent is the one that moves
const PUSH = 0.5

/** A note of the melody in straight beats from the start, before any swing. */
export interface SungNote {
  at: number
  end: number
}

export interface Accent {
  at: number
  beats: number // how long the melody stays on it
}

/** Notes that start between two beats and are held, or left alone, over the next one. */
export function melodyAccents(notes: SungNote[]): Accent[] {
  return notes.flatMap(({ at, end }, i) => {
    const offBeat = Math.abs(at - Math.floor(at) - 0.5) < 0.01
    const alone = (notes[i + 1]?.at ?? Infinity) - at >= 1 - EPS
    return offBeat && alone ? [{ at, beats: end - at }] : []
  })
}

/** Moves planned chords onto the melody's accents, changing `plan` in place. */
export function catchAccents(plan: Map<Slot, CompHit[]>, accents: Accent[], loud: (slot: Slot) => number, likely = 0.75): void {
  if (!accents.length) return
  const slots = [...plan.keys()]
  for (const { at, beats } of accents) {
    const i = slots.findIndex((s) => at >= s.start - EPS && at < s.start + s.beats - EPS)
    if (i < 0 || !chance(likely)) continue
    const here = slots[i]
    const after = slots[i + 1]
    // Right before a change the melody already belongs to the coming chord
    const pushed = after && Math.abs(after.start - PUSH - at) < EPS
    const owner = pushed ? after : here
    for (const slot of [slots[i - 1], here, after]) {
      if (!slot) continue
      const hits = plan.get(slot)!
      const kept = hits.filter(([p]) => Math.abs(slot.start + p - at) >= NEAR - EPS)
      // Every chord is still heard once
      const left = kept.length || slot === owner ? kept : hits.filter(([p]) => Math.abs(slot.start + p - at) > EPS)
      plan.set(slot, left.map(([p, dur, vel]) => (slot.start + p < at ? [p, Math.min(dur, at - slot.start - p), vel] : [p, dur, vel])))
    }
    const rel = at - owner.start
    const mine = plan.get(owner)!
    const next = mine.find(([p]) => p > rel)?.[0] ?? owner.beats
    mine.push([rel, Math.max(0.3, Math.min(beats, 1.5, next - rel - 0.05)), loud(owner)])
    mine.sort((a, b) => a[0] - b[0])
  }
}
