// Small choices about how the chart is written and marked, kept between visits.

import { createContext } from 'react'

export interface ChartLook {
  symbols: 'signs' | 'letters' // C−7 and CΔ, or Cm7 and Cmaj7
  sections: 'framed' | 'filled' // the rehearsal letters
  playMark: boolean // the highlighter over the bar being played
  diagrams: 'off' | 'guitar' | 'ukulele' | 'piano' // how to hold each chord, under its symbol
  accidentals: 'key' | 'flats' | 'sharps' // how the black keys are named: as the key asks, or always one way
  repeatSign: boolean // % in bars that hold the chord before
}

export const DIAGRAMS = ['off', 'guitar', 'ukulele', 'piano'] as const

export const ACCIDENTALS = ['key', 'flats', 'sharps'] as const

export const DEFAULT_LOOK: ChartLook = { symbols: 'signs', accidentals: 'key', sections: 'framed', playMark: true, repeatSign: false, diagrams: 'off' }

export const ChartLookContext = createContext<ChartLook>(DEFAULT_LOOK)

const KEY = 'openstand:chart-look'

export function parseLook(raw: string | null): ChartLook {
  let saved: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}')
    if (parsed && typeof parsed === 'object') saved = parsed as Record<string, unknown>
  } catch {
    // Not ours: keep the defaults
  }
  return {
    symbols: saved.symbols === 'letters' ? 'letters' : 'signs',
    accidentals: ACCIDENTALS.find((a) => a === saved.accidentals) ?? 'key',
    sections: saved.sections === 'filled' ? 'filled' : 'framed',
    playMark: saved.playMark !== false,
    repeatSign: saved.repeatSign === true,
    diagrams: DIAGRAMS.find((d) => d === saved.diagrams) ?? 'off',
  }
}

export function loadLook(): ChartLook {
  try {
    return parseLook(localStorage.getItem(KEY))
  } catch {
    return DEFAULT_LOOK
  }
}

export function saveLook(look: ChartLook): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    // Storage may be disabled in private browsing
  }
}
