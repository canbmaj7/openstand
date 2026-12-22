// Memorization practice: progressively or completely hide chord symbols during playback

import type { Chart } from './chart'
import { findTwoFives } from './findChords'

export type HideChords = 'off' | 'gradual' | 'all'

export const HIDE_CHORDS_KEY = 'openstand:hide-chords'

export function parseHideChords(value: unknown): HideChords {
  if (value === 'gradual') return 'gradual'
  if (value === 'all') return 'all'
  return 'off'
}

export function loadHideChords(): HideChords {
  try {
    if (typeof localStorage === 'undefined') return 'off'
    return parseHideChords(localStorage.getItem(HIDE_CHORDS_KEY))
  } catch {
    return 'off'
  }
}

export function saveHideChords(mode: HideChords): void {
  try {
    localStorage.setItem(HIDE_CHORDS_KEY, mode)
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function hiddenFraction(mode: HideChords, chorus: number): number {
  if (mode === 'off') return 0
  if (mode === 'all') return 1
  if (!(chorus > 0)) return 0
  if (chorus >= 4) return 1
  return Math.floor(chorus) * 0.25
}

const symbolsOf = (bar: Chart['bars'][number]) => bar.chords.map((c) => `${c.symbol ?? ''}:${c.beats}`).join('|')

/**
 * The order the bars disappear in, as a rank from 0 to 1 for each written bar: first what is only heard
 * again, then the ii-Vs, then the rest, and last the bar each section starts from.
 */
export function hideOrder(chart: Chart): number[] {
  const inTwoFive = new Set(findTwoFives(chart).flatMap(({ from, to }) => Array.from({ length: to - from + 1 }, (_, i) => from + i)))
  const starts: number[] = []
  const stage = chart.bars.map((bar, i) => {
    if (i === 0 || bar.section) starts.push(i)
    const start = starts[starts.length - 1]
    if (i === start) return 3
    const music = symbolsOf(bar)
    const again = !bar.chords.length || music === symbolsOf(chart.bars[i - 1]) || starts.slice(0, -1).some((s, n) => s + i - start < starts[n + 1] && symbolsOf(chart.bars[s + i - start]) === music)
    return again ? 0 : inTwoFive.has(i) ? 1 : 2
  })
  const order = chart.bars.flatMap((bar, i) => (bar.spacer ? [] : [i])).sort((a, b) => stage[a] - stage[b] || scatter(a) - scatter(b))
  const ranks = chart.bars.map(() => 0)
  order.forEach((bar, place) => (ranks[bar] = place / order.length))
  return ranks
}

// The same scattered order every time, so a bar once hidden stays hidden
function scatter(barIndex: number): number {
  let h = ((barIndex | 0) + 0x9e3779b9) | 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export function isBarHidden(order: number[], barIndex: number, fraction: number): boolean {
  return fraction >= 1 || (order[barIndex] ?? 0) < fraction
}
