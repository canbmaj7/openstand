// Practice settings: loop part of a tune, go round the keys, speed up each chorus

import type { BarLength, CompingAmount, CountInMode, IntroBars, MeasureSpan, PracticeOptions, SubMode } from '../engine/timeline'
import type { PadSound } from '../engine/pad'
import { rampedBpm, rampStep } from '../engine/ramp'
import type { SilentBars } from '../engine/silence'
import type { TradeBars } from '../engine/trade'
import { clampBpm } from '../library/tuneSettings'
import { practiceOrder } from '../engine/timeline'
import { beatsPerBar, type Chart } from './chart'
import { timeAt } from './edit'

export interface PracticeSettings {
  loop: [number, number] | null // written bar indices
  keyStep: number // semitones per chorus
  randomKeys?: { seed: number } // deterministic shuffled keys per 12-chorus block
  keyEvery: number // choruses in each key before changing (1–4)
  ramp: number // bpm added per speed-up step
  rampEvery: number // choruses between speed-up steps (1–4)
  rampTop?: number // bpm: speeding up, or slowing down, stops here
  rampBack?: boolean // speed up to the middle, then slow back down
  trade?: TradeBars // take turns with the band
  tradeWith?: 'drums' // the drummer answers with solos, and the band plays under the player
  silent?: SilentBars // bars where nobody plays
  melody?: 'head' // a written melody in the first and last chorus only
  longChords?: boolean // comping holds each chord instead of playing a rhythm
  comping?: CompingAmount // less or more comping than the style has
  bossaGuitar?: 'free' // the bossa guitar changes its figure and shapes instead of keeping to one
  guideTones?: boolean // comping plays only thirds and sevenths
  build?: boolean // a lighter first chorus, solos that grow; on unless switched off
  pad?: PadSound // held chords under the band
  intro?: IntroBars // the band leads in with the last bars of the form
  headInTwo?: boolean // the bass plays the first chorus in two
  endless?: boolean // no last chorus until the player asks for it
  subs: SubMode // play optional chord substitutions
  countIn: CountInMode // count-in bars: 'auto', 'off', 1, or 2
}

export const NO_PRACTICE: PracticeSettings = { loop: null, keyStep: 0, keyEvery: 1, ramp: 0, rampEvery: 1, build: true, subs: 'off', countIn: 'auto' }

export function practiceOptions(settings: PracticeSettings, substitutionSeed?: number, barLength?: BarLength): PracticeOptions {
  return {
    loop: settings.loop,
    keyStep: settings.keyStep,
    ...(settings.randomKeys ? { randomKeys: settings.randomKeys } : {}),
    ...(settings.keyEvery > 1 ? { keyEvery: settings.keyEvery } : {}),
    subs: settings.subs,
    ...(substitutionSeed !== undefined ? { substitutionSeed } : {}),
    countIn: settings.countIn,
    ...(barLength && barLength !== 'normal' ? { barLength } : {}),
    ...(settings.trade ? { trade: settings.trade } : {}),
    ...(settings.trade && settings.tradeWith ? { tradeWith: settings.tradeWith } : {}),
    ...(settings.silent ? { silent: settings.silent } : {}),
    ...(settings.melody ? { melody: settings.melody } : {}),
    ...(settings.longChords ? { longChords: true } : {}),
    ...(settings.comping ? { comping: settings.comping } : {}),
    ...(settings.bossaGuitar ? { bossaGuitar: settings.bossaGuitar } : {}),
    ...(settings.guideTones ? { guideTones: true } : {}),
    // A looped passage stays the same each time round
    ...(settings.build && !settings.loop ? { build: settings.endless ? ('endless' as const) : ('choruses' as const) } : {}),
    ...(settings.pad ? { pad: settings.pad } : {}),
    ...(settings.intro ? { intro: settings.intro } : {}),
    ...(settings.headInTwo ? { headInTwo: true } : {}),
  }
}

// "Until stopped" is written out as this much music, some forty minutes of it
const ENDLESS_BEATS = 5000

/** How many choruses to write for the settings: the number chosen, or enough to go on and on. */
export function roundsFor(chart: Chart, settings: PracticeSettings, choruses: number): number {
  if (!settings.endless) return choruses
  const beats = practiceOrder(chart, settings.loop, { first: false, last: false }).reduce((sum, i) => sum + beatsPerBar(timeAt(chart, i)), 0)
  return Math.max(12, Math.ceil(ENDLESS_BEATS / Math.max(1, beats)))
}

export function newRandomKeySeed(): number {
  return Math.floor(Math.random() * 0x7fffffff)
}

export function newSubstitutionSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff)
}

// `total` choruses: given when the tempo comes back down after the middle
export function chorusBpm(bpm: number, ramp: number, rampEvery: number, chorus: number, total?: number, limit?: number): number {
  return clampBpm(rampedBpm(bpm, ramp, rampStep(chorus, Math.min(4, rampEvery), total), limit))
}

export const COUNT_IN_KEY = 'openstand:count-in'
export const SUBSTITUTIONS_KEY = 'openstand:substitutions'

export function parseSubstitutions(value: unknown): SubMode {
  if (value === 'alternate') return 'alternate'
  if (value === 'random') return 'random'
  return 'off'
}

export function loadSubstitutions(): SubMode {
  try {
    if (typeof localStorage === 'undefined') return 'off'
    return parseSubstitutions(localStorage.getItem(SUBSTITUTIONS_KEY))
  } catch {
    return 'off'
  }
}

export function saveSubstitutions(mode: SubMode): void {
  try {
    localStorage.setItem(SUBSTITUTIONS_KEY, mode)
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function parseCountIn(value: unknown): CountInMode {
  if (value === 'off') return 'off'
  if (value === '1' || value === 1) return 1
  if (value === '2' || value === 2) return 2
  return 'auto'
}

export function loadCountIn(): CountInMode {
  try {
    if (typeof localStorage === 'undefined') return 'auto'
    return parseCountIn(localStorage.getItem(COUNT_IN_KEY))
  } catch {
    return 'auto'
  }
}

export function saveCountIn(mode: CountInMode): void {
  try {
    localStorage.setItem(COUNT_IN_KEY, String(mode))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export const KEY_STEPS: { step: number | 'random'; label: string }[] = [
  { step: 0, label: 'Stay in the written key' },
  { step: 5, label: 'Up a fourth' },
  { step: 7, label: 'Up a fifth' },
  { step: 1, label: 'Up a half step' },
  { step: 11, label: 'Down a half step' },
  { step: 2, label: 'Up a whole step' },
  { step: 3, label: 'Up a minor third' },
  { step: 4, label: 'Up a major third' },
  { step: 'random', label: 'Random keys' },
]

export const RAMP_INTERVALS: { every: number; label: string }[] = [
  { every: 1, label: 'every chorus' },
  { every: 2, label: 'every 2 choruses' },
  { every: 3, label: 'every 3 choruses' },
  { every: 4, label: 'every 4 choruses' },
]

// Rehearsal sections as bar ranges: from each mark to the bar before the next one
export function sections(chart: Chart): { name: string; from: number; to: number }[] {
  const starts = chart.bars.flatMap((b, i) => (b.section ? [i] : []))
  return starts.map((from, n) => {
    let to = (starts[n + 1] ?? chart.bars.length) - 1
    while (to > from && chart.bars[to].spacer) to--
    const mark = chart.bars[from].section!
    return { name: mark, from, to }
  })
}

// Find the beat on the timeline where a selected chord starts in chorus 0.
// If not found or if chord offset cannot be determined, falls back to the bar start.
export function startBeatFor(
  timeline: {
    bars: { start: number; beats: number; measure: number; intro?: true }[]
    measures?: MeasureSpan[]
    slots: { chorus: number; measure: number; start: number }[]
    countIn: number
  },
  barIndex: number,
  chordIndex: number,
  chart?: Chart,
): number {
  const firstBar = timeline.measures?.find((m) => m.measure === barIndex && !m.intro) ?? timeline.bars.find((b) => b.measure === barIndex && !b.intro)
  if (!firstBar) return timeline.countIn

  if (chart && chart.bars[barIndex]) {
    const bar = chart.bars[barIndex]
    if (chordIndex >= 0 && chordIndex < bar.chords.length) {
      const writtenTotal = bar.chords.reduce((sum, c) => sum + c.beats, 0)
      const scale = timeline.measures && writtenTotal > 0 ? firstBar.beats / writtenTotal : 1
      const offset = bar.chords.slice(0, chordIndex).reduce((sum, c) => sum + c.beats, 0) * scale
      if (offset < firstBar.beats) {
        return firstBar.start + offset
      }
    }
    return firstBar.start
  }

  const barSlots = timeline.slots.filter(
    (s) => s.chorus === 0 && s.measure === barIndex && s.start >= firstBar.start && s.start < firstBar.start + firstBar.beats,
  )
  if (chordIndex >= 0 && chordIndex < barSlots.length) {
    return barSlots[chordIndex].start
  }

  return firstBar.start
}
