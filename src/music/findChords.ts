// Finding tunes by a chord progression: "ii V I" in any key, or chords as written ("D-7 G7 C^7").

import type { Chart } from './chart'
import { parseChord, type Chord } from './chords'
import { toChartSymbol } from './notation'

type Family = 'major' | 'minor' | 'dominant' | 'half' | 'dim' | 'other'

interface Change {
  root: number
  family: Family
  bar: number // written bar index
  end: number // written bar where it is last heard
  run: number // changes in different runs are not next to each other
  chord: Chord
}

type Pattern = { relative: boolean; steps: { root: number; families: Family[] }[] }

function familyOf(chord: Chord): Family {
  switch (chord.quality) {
    case 'maj':
    case 'maj7':
    case 'maj6':
    case 'augMaj7':
      return 'major'
    case 'min':
    case 'min7':
    case 'min6':
    case 'minMaj7':
      return 'minor'
    case 'dom7':
    case 'sus7':
    case 'aug':
      return 'dominant'
    case 'half':
      return 'half'
    case 'dim7':
    case 'dimMaj7':
      return 'dim'
    default:
      return 'other'
  }
}

const DEGREES: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 }
const ROMAN = /^([b#♭♯]?)(vii|vi|iv|v|iii|ii|i|VII|VI|IV|V|III|II|I)(\^7?|Δ7?|maj7|ø7?|h7?|o7?|°7?|-7?|m7?|7)?$/

function romanStep(token: string): Pattern['steps'][number] | null {
  const m = ROMAN.exec(token)
  if (!m) return null
  const [, accidental, numeral, suffix = ''] = m
  const shift = accidental === '' ? 0 : accidental === 'b' || accidental === '♭' ? -1 : 1
  const root = (DEGREES[numeral.toUpperCase()] + shift + 12) % 12
  const lower = numeral === numeral.toLowerCase()
  let families: Family[]
  if (/^[øh]/.test(suffix)) families = ['half']
  else if (/^[o°]/.test(suffix)) families = ['dim']
  else if (/^(\^|Δ|maj)/.test(suffix)) families = ['major']
  // A minor tune's ii is half-diminished, and "ii V i" means that one too
  else if (lower || /^[-m]/.test(suffix)) families = root === 2 ? ['minor', 'half'] : ['minor']
  else families = suffix === '7' || numeral === 'V' ? ['dominant'] : ['major']
  return { root, families }
}

/** Read a search as a progression of two or more chords, or null when it is not one. */
export function parseProgression(query: string): Pattern | null {
  const tokens = query.trim().split(/[\s,|→]+/).filter(Boolean)
  // Numerals are often joined with dashes: ii-V-I
  const numerals = tokens.flatMap((t) => (ROMAN.test(t) ? [t] : t.split(/[-–]/).filter(Boolean)))
  if (numerals.length >= 2) {
    const steps = numerals.map(romanStep)
    if (steps.every((s) => s !== null)) return { relative: true, steps }
  }
  if (tokens.length < 2) return null
  const steps: Pattern['steps'] = []
  for (const token of tokens) {
    const symbol = toChartSymbol(token)
    const chord = symbol ? parseChord(symbol) : null
    if (!chord) return null
    steps.push({ root: chord.root, families: [familyOf(chord)] })
  }
  return { relative: false, steps }
}

const cache = new WeakMap<Chart, Change[]>()

function changesOf(chart: Chart): Change[] {
  let changes = cache.get(chart)
  if (changes) return changes
  changes = []
  let run = 0
  chart.bars.forEach((bar, i) => {
    // A second ending does not follow the first one
    if (bar.ending !== undefined && bar.ending > 1) run++
    for (const c of bar.chords) {
      const chord = c.symbol ? parseChord(c.symbol) : null
      if (!chord) {
        run++
        continue
      }
      const family = familyOf(chord)
      const prev = changes![changes!.length - 1]
      if (prev && prev.run === run && prev.root === chord.root && prev.family === family) {
        prev.end = i
        continue
      }
      changes!.push({ root: chord.root, family, bar: i, end: i, run, chord })
    }
  })
  cache.set(chart, changes)
  return changes
}

/** The written bar where the progression first appears, or -1. */
export function findProgression(chart: Chart, pattern: Pattern): number {
  const changes = changesOf(chart)
  const { steps, relative } = pattern
  for (let i = 0; i + steps.length <= changes.length; i++) {
    const shift = relative ? changes[i].root - steps[0].root : 0
    const match = steps.every((step, j) => {
      const c = changes[i + j]
      return c.run === changes[i].run && c.root === (step.root + shift + 12) % 12 && step.families.includes(c.family)
    })
    if (match) return changes[i].bar
  }
  return -1
}

export interface TwoFive {
  chords: Chord[] // ii V, and the I (or i) where it gets there
  from: number // written bars
  to: number
}

/** Every ii-V in the tune, in order, with the chord it resolves to. The V may be its tritone substitute (D-7 Db7 C^7). */
export function findTwoFives(chart: Chart): TwoFive[] {
  const changes = changesOf(chart)
  const out: TwoFive[] = []
  for (let i = 0; i + 1 < changes.length; i++) {
    const [two, five, one] = [changes[i], changes[i + 1], changes[i + 2]]
    if (two.run !== five.run || five.family !== 'dominant' || (two.family !== 'minor' && two.family !== 'half')) continue
    const tonic = (two.root + 10) % 12
    if (five.root !== (tonic + 7) % 12 && five.root !== (tonic + 1) % 12) continue
    const resolves = one?.run === five.run && one.root === tonic && one.family !== 'half' && one.family !== 'dim'
    const steps = resolves ? [two, five, one] : [two, five]
    // Of a long home chord only the bar it arrives in
    out.push({ chords: steps.map((s) => s.chord), from: two.end - two.bar > 1 ? two.end - 1 : two.bar, to: resolves ? one.bar : five.end })
  }
  return out
}
