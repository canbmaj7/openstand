import { beatsPerBar, isCompound, playbackOrder, type BarChord, type Chart, type TimeSignature } from '../music/chart'
import { parseChord, transposeChord, type Chord } from '../music/chords'
import { groupsFor } from '../music/meter'
import { groupStarts } from '../styles/aksak'
import { chorusKeyOffset, chorusTranspose } from './keyOrder'
import { PULSE } from './meter'

// One click of the count-in: where it falls, the number shown, and how strong it is
// (the start of a bar, a beat or pulse, or an eighth in between)
export interface Click {
  at: number
  count: number
  level: 'bar' | 'beat' | 'sub'
}

export type CountInMode = 'auto' | 'off' | 1 | 2

/** Beat offsets within a bar (simple beats, compound dotted-quarter pulses, or aksak group starts). */
export function barBeatOffsets(beats: number, meter: { compound?: boolean; groups?: readonly number[] } = {}): number[] {
  if (meter.groups?.length) {
    const starts = groupStarts(meter.groups)
    const unit = meter.groups.reduce((a, b) => a + b, 0) * 0.5
    if (beats <= unit + 1e-9) return starts
    const out: number[] = []
    for (let base = 0; base < beats - 1e-9; base += unit) out.push(...starts.map((o) => base + o).filter((at) => at < beats - 1e-9))
    return out
  }
  if (meter.compound) return Array.from({ length: Math.max(1, Math.round(beats / PULSE)) }, (_, i) => i * PULSE)
  return Array.from({ length: Math.max(1, Math.floor(beats + 1e-9)) }, (_, i) => i)
}

// The count-in follows the tune's meter, the way a band leader counts off:
// 4/4 "1 . 2 . | 1 2 3 4", 3/4 "1 . . | 1 2 3", 2/4 "1 2 | 1 2",
// 6/8 "1 . 2 . | 1 2 3 4 5 6" (eighths, stronger on the pulses), 12/8 and 9/8 one bar of
// eighths counted on the pulses ("1 & a 2 & a 3 & a 4 & a"), 5/4 (3+2) and 6/4 (3+3) one bar.
export function countInClicks(chart: Chart, mode: CountInMode = 'auto'): Click[] {
  if (mode === 'off') return []
  const beats = beatsPerBar(chart.time)
  const click = (at: number, count: number, level: Click['level']): Click => ({ at, count, level })
  const barCount = (autoBars: number) => (mode === 'auto' ? autoBars : mode)
  const groups = groupsFor(chart.time, chart.groups ?? chart.bars[0]?.groups)
  if (groups) {
    const starts = barBeatOffsets(beats, { groups })
    return Array.from({ length: barCount(beats <= 4 ? 2 : 1) }, (_, b) =>
      starts.map((at, i) => click(b * beats + at, i + 1, i === 0 ? 'bar' : 'beat')),
    ).flat()
  }
  if (isCompound(chart.time)) {
    const eighths = (start: number, counted: (i: number) => number) =>
      Array.from({ length: Math.round(beats * 2) }, (_, i) =>
        click(start + i / 2, counted(i), i === 0 ? 'bar' : i % 3 === 0 ? 'beat' : 'sub'),
      )
    if (beats === 2 * PULSE) {
      if (mode === 1) return eighths(0, (i) => i + 1)
      return [...barBeatOffsets(beats, { compound: true }).map((at, i) => click(at, i + 1, i === 0 ? 'bar' : 'beat')), ...eighths(beats, (i) => i + 1)]
    }
    return Array.from({ length: barCount(1) }, (_, b) => eighths(b * beats, (i) => Math.floor(i / 3) + 1)).flat()
  }
  const bars = (list: number[][]) => list.flatMap((counts, b) => counts.map((at, i) => click(b * beats + at, i + 1, at === 0 ? 'bar' : 'beat')))
  const full = barBeatOffsets(beats)
  if (beats === 4) return bars(mode === 1 ? [full] : [[0, 2], full])
  if (beats === 3) return bars(mode === 1 ? [full] : [[0], full])
  if (beats === 2) return bars(mode === 1 ? [full] : [full, full])
  if (Number.isInteger(beats) && beats > 4) {
    // Stronger where the bar divides: 5/4 as 3+2, 6/4 as 3+3
    return Array.from({ length: barCount(1) }, (_, b) => full.map((i) => click(b * beats + i, i + 1, i === 0 ? 'bar' : i === 3 ? 'beat' : 'sub'))).flat()
  }
  return Array.from({ length: barCount(1) }, (_, b) => [0, 1, 2, 3].map((at) => click(b * beats + at, at + 1, at === 0 ? 'bar' : 'beat'))).flat()
}

// Count-in length in beats: two bars of short meters, one bar of long ones
export function countInBeats(chart: Chart, mode: CountInMode = 'auto'): number {
  if (mode === 'off') return 0
  const beats = beatsPerBar(chart.time)
  if (mode === 1 || mode === 2) return beats * mode
  const groups = groupsFor(chart.time, chart.groups ?? chart.bars[0]?.groups)
  if (groups) return beats <= 4 ? 2 * beats : beats
  if (isCompound(chart.time)) return beats === 2 * PULSE ? 2 * beats : beats
  if (!Number.isInteger(beats)) return 4
  return beats <= 4 ? 2 * beats : beats
}

// One chord span on the timeline, in beats
export interface Slot {
  chord: Chord
  start: number
  beats: number
  measure: number // bar index in the chart; -1 for the final chord
  chorus: number
  compound?: boolean // in 6/8, 9/8 or 12/8
  groups?: number[] // eighth-note beat grouping for aksak / odd meters
  barOffset?: number // offset in beats from the start of the bar (when grouped)
  sub?: true // true when this slot uses the chord's substitution (alt)
}

// One bar as played; drum grooves are chosen per bar
export interface Bar {
  start: number
  beats: number
  measure: number // -1 for the ending bar
  chorus: number
  isFirst: boolean
  isLast: boolean
  compound?: boolean // in 6/8, 9/8 or 12/8
  groups?: number[] // eighth-note beat grouping for aksak / odd meters
}

export interface Timeline {
  slots: Slot[]
  bars: Bar[]
  totalBeats: number
  countIn: number // beats before the first bar
  clicks: Click[] // the count-in
}

export type SubMode = 'off' | 'alternate' | 'random'

// Practice options: loop a range of written bars, change key every chorus, play chord substitutions
export interface PracticeOptions {
  loop?: [from: number, to: number] | null // written bar indices, inclusive
  keyStep?: number // semitones added to the key on each chorus (5 = round the cycle of fourths)
  randomKeys?: { seed: number } // deterministic shuffled keys per 12-chorus block
  keyEvery?: number // choruses played in each key before moving on (1–4, default 1)
  subs?: SubMode // whether to play optional substitution chords ('off' by default)
  substitutionSeed?: number // varies random substitution choices between arrangements
  countIn?: CountInMode // count-in bars: 'auto' (default), 'off', 1, or 2
}

function shouldSubRandom(chorus: number, measure: number, chordIndex: number, seed: number): boolean {
  let h =
    Math.imul(seed + 1, 0x27d4eb2d) ^
    Math.imul(chorus + 1, 0x9e3779b1) ^
    Math.imul(measure + 1, 0x85ebca6b) ^
    Math.imul(chordIndex + 1, 0xc2b2ae35)
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h & 1) === 1
}

export function shouldUseSubstitution(
  subs: SubMode,
  chorus: number,
  measure: number,
  chordIndex: number,
  seed = 0,
): boolean {
  if (subs === 'alternate') return chorus % 2 === 1
  if (subs === 'random') return shouldSubRandom(chorus, measure, chordIndex, seed)
  return false
}

export { chorusKeyOffset, chorusTranspose }

// Bars in the order they are played, or the looped range in written order
export function practiceOrder(chart: Chart, loop: PracticeOptions['loop']): number[] {
  if (!loop) return playbackOrder(chart)
  const [from, to] = loop[0] <= loop[1] ? loop : [loop[1], loop[0]]
  const order: number[] = []
  for (let i = Math.max(0, from); i <= Math.min(to, chart.bars.length - 1); i++) {
    if (!chart.bars[i].spacer) order.push(i)
  }
  return order.length ? order : playbackOrder(chart)
}

export function buildTimeline(chart: Chart, transpose: number, choruses: number, practice: PracticeOptions = {}): Timeline {
  const subs: SubMode = practice.subs ?? 'off'
  const chords = new Map<string, Chord>()
  const toChord = (symbol: string, chorus: number): Chord => {
    const semitones = chorusKeyOffset(practice, chorus, transpose)
    const id = `${semitones} ${symbol}`
    let chord = chords.get(id)
    if (!chord) {
      const parsed = parseChord(symbol)
      if (!parsed) throw new Error(`Could not parse chord: ${symbol}`)
      chord = transposeChord(parsed, semitones)
      chords.set(id, chord)
    }
    return chord
  }
  const resolveBarChord = (c: BarChord, chorus: number, measure: number, chordIndex: number): { chord: Chord | null; sub: boolean } => {
    if (!c.symbol) return { chord: null, sub: false }
    if (
      c.alt &&
      shouldUseSubstitution(subs, chorus, measure, chordIndex, practice.substitutionSeed) &&
      parseChord(c.alt)
    ) {
      return { chord: toChord(c.alt, chorus), sub: true }
    }
    return { chord: toChord(c.symbol, chorus), sub: false }
  }

  // Time signature and beat grouping in force at each written bar
  let time: TimeSignature = chart.time
  let rawGroups: number[] | undefined = chart.groups
  const meters = chart.bars.map((bar) => {
    if (bar.time) {
      time = bar.time
      rawGroups = bar.groups
    } else if (bar.groups !== undefined) {
      rawGroups = bar.groups
    }
    const groups = groupsFor(time, rawGroups)
    return {
      beats: beatsPerBar(time),
      compound: groups ? undefined : isCompound(time) || undefined,
      groups,
    }
  })

  const order = practiceOrder(chart, practice.loop)
  const slots: Slot[] = []
  const bars: Bar[] = []
  const countInMode: CountInMode = practice.countIn ?? 'auto'
  const countIn = countInBeats(chart, countInMode)
  let beat = countIn

  let carried: { measure: number; chordIndex: number; chord: BarChord } | null = null
  if (practice.loop) {
    for (let bi = order[0] - 1; bi >= 0 && !carried; bi--) {
      const chs = chart.bars[bi].chords
      if (chs.length > 0) carried = { measure: bi, chordIndex: chs.length - 1, chord: chs[chs.length - 1] }
    }
  }

  for (let chorus = 0; chorus < choruses; chorus++) {
    // A blank bar keeps the chord that was sounding at the end of the previous one;
    // a loop starting on a blank bar picks up the chord written before it
    const initial = carried ? resolveBarChord(carried.chord, chorus, carried.measure, carried.chordIndex) : { chord: null, sub: false }
    let held: Chord | null = initial.chord
    let heldSub = initial.sub
    order.forEach((measure, n) => {
      const bar = chart.bars[measure]
      const { beats, compound, groups } = meters[measure]
      bars.push({ start: beat, beats, measure, chorus, isFirst: n === 0, isLast: n === order.length - 1, compound, ...(groups ? { groups } : {}) })

      if (bar.chords.length === 0) {
        if (held) {
          slots.push({
            chord: held,
            start: beat,
            beats,
            measure,
            chorus,
            compound,
            ...(groups ? { groups } : {}),
            ...(heldSub ? { sub: true as const } : {}),
          })
        }
      } else {
        let at = beat
        bar.chords.forEach((c, chordIndex) => {
          const resolved = resolveBarChord(c, chorus, measure, chordIndex)
          held = resolved.chord
          heldSub = resolved.sub
          if (held) {
            const barOffset = groups && at > beat ? at - beat : undefined
            slots.push({
              chord: held,
              start: at,
              beats: c.beats,
              measure,
              chorus,
              compound,
              ...(groups ? { groups } : {}),
              ...(barOffset !== undefined ? { barOffset } : {}),
              ...(heldSub ? { sub: true as const } : {}),
            })
          }
          at += c.beats
        })
      }
      beat += beats
    })
  }

  // Ending: resolve to the first chord played (usually the tonic) and hold for a bar of the
  // last meter (two bars of a short one), in the last chorus's key
  const first = order.flatMap((m) => chart.bars[m].chords).find((c) => c.symbol)?.symbol
  if (first && choruses > 0) {
    const last = meters[order[order.length - 1]] ?? { beats: 4 }
    const beats = last.beats >= 3 ? last.beats : last.beats * 2
    bars.push({ start: beat, beats, measure: -1, chorus: choruses, isFirst: false, isLast: false, compound: last.compound, ...(last.groups ? { groups: last.groups } : {}) })
    slots.push({
      chord: toChord(first, choruses - 1),
      start: beat,
      beats,
      measure: -1,
      chorus: choruses,
      compound: last.compound,
      ...(last.groups ? { groups: last.groups } : {}),
    })
    beat += beats
  }

  return { slots, bars, totalBeats: beat, countIn, clicks: countInClicks(chart, countInMode) }
}

export function slotAtBeat(timeline: Timeline, beat: number): Slot | undefined {
  const { slots } = timeline
  let lo = 0
  let hi = slots.length - 1
  if (hi < 0 || beat < slots[0].start) return undefined
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (slots[mid].start <= beat) lo = mid
    else hi = mid - 1
  }
  return slots[lo]
}
