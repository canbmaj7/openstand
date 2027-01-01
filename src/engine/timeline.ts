import type { PadSound } from './pad'
import { beatsPerBar, isCompound, playbackOrder, type BarChord, type Chart, type ChorusPlace, type TimeSignature } from '../music/chart'
import { parseChord, transposeChord, type Chord } from '../music/chords'
import { groupsFor, sameGroups } from '../music/meter'
import { groupStarts } from '../styles/aksak'
import { chorusKeyOffset, chorusTranspose } from './keyOrder'
import { PULSE } from './meter'
import { markSilence, type SilentBars } from './silence'
import { markDrumTrades, markTrades, type TradeBars } from './trade'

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
    if (beats <= unit + 1e-9) return starts.filter((at) => at < beats - 1e-9)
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
  barStart?: number // where the bar it is played in starts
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
  solo?: true // the player's turn when trading: bass and comping rest, the drums keep time
  drumSolo?: true // the drummer's turn when trading with the drums: everyone else rests
  silent?: true // nobody plays: the player keeps the time
  intro?: true // before the first chorus
}

// Span of one written bar on the timeline (present when barLength scales written bars)
export interface MeasureSpan {
  start: number
  beats: number
  measure: number
  chorus: number
  intro?: true
}

export interface Timeline {
  slots: Slot[]
  bars: Bar[]
  totalBeats: number
  countIn: number // beats before the first bar
  clicks: Click[] // the count-in
  measures?: MeasureSpan[]
  leadIn?: number // the beat a start in the middle counts in to: the count-in is heard just before it
}

export type SubMode = 'off' | 'alternate' | 'random'
export type CompingAmount = 'sparse' | 'busy'
export type IntroBars = 4 | 8
export type BarLength = 'half' | 'normal' | 'double'

// Practice options: loop a range of written bars, change key every chorus, play chord substitutions
export interface PracticeOptions {
  loop?: [from: number, to: number] | null // written bar indices, inclusive
  keyStep?: number // semitones added to the key on each chorus (5 = round the cycle of fourths)
  randomKeys?: { seed: number } // deterministic shuffled keys per 12-chorus block
  keyEvery?: number // choruses played in each key before moving on (1–4, default 1)
  subs?: SubMode // whether to play optional substitution chords ('off' by default)
  substitutionSeed?: number // varies random substitution choices between arrangements
  countIn?: CountInMode // count-in bars: 'auto' (default), 'off', 1, or 2
  barLength?: BarLength // playback duration per written bar: 'half', 'normal' (default), or 'double'
  silent?: SilentBars // bars where nobody plays
  trade?: TradeBars // trade twos, fours, eights or choruses: the band plays that many bars, then leaves as many to the player
  tradeWith?: 'drums' // the band plays under the player's turns, and the other turns are drum solos
  melody?: 'head' // play a written melody in the first and last chorus only (default: every chorus)
  longChords?: boolean // comping holds each chord until the next one, with no rhythm
  comping?: CompingAmount // how much the comping plays (default: as the style is written)
  bossaGuitar?: 'free' // the bossa guitar changes its figure and its shapes (default: one of each, all the way)
  intro?: IntroBars // the band first plays the end of the form, this many bars of it (not in a loop)
  guideTones?: boolean // comping plays only thirds and sevenths
  build?: 'choruses' | 'endless' // a lighter first chorus, then solos that grow (in waves when there is no last one)
  pad?: PadSound // held chords under the band
  headInTwo?: boolean // walking styles play the first chorus with the bass in two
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

// Bars in the order they are played. A loop keeps the repeats and endings inside it: it is the first
// stretch of the tune that stays in the range, up to its last bar. A range the tune never plays through
// like that (a coda, part of a repeat with both endings) is played as written.
export function practiceOrder(chart: Chart, loop: PracticeOptions['loop'], place?: ChorusPlace): number[] {
  if (!loop) return playbackOrder(chart, place)
  const [from, to] = loop[0] <= loop[1] ? loop : [loop[1], loop[0]]
  const written: number[] = []
  for (let i = Math.max(0, from); i <= Math.min(to, chart.bars.length - 1); i++) {
    if (!chart.bars[i].spacer) written.push(i)
  }
  if (!written.length) return playbackOrder(chart)
  const whole = playbackOrder(chart)
  const start = whole.indexOf(written[0])
  if (start === -1) return written
  let stop = start
  while (stop < whole.length && whole[stop] >= from && whole[stop] <= to) stop++
  const run = whole.slice(start, stop)
  const end = run.lastIndexOf(written.at(-1)!)
  return end === -1 ? written : run.slice(0, end + 1)
}

/** The tune ends on a written N.C. */
function endsWithoutChord(chart: Chart, order: number[]): boolean {
  const last = order.findLast((i) => chart.bars[i].chords.length > 0)
  return last !== undefined && chart.bars[last].chords.at(-1)!.symbol === null
}

/** The chord a tune comes to rest on: the last chord or the first, if it is on the tonic, else the nearest tonic chord in the form. */
function closingChord(chart: Chart, last: number[], form: number[]): string | undefined {
  const symbols = (order: number[]) => order.flatMap((m) => chart.bars[m].chords.flatMap((c) => c.symbol ?? []))
  const played = symbols(last)
  const opening = symbols(form)[0]
  const home = (symbol: string | undefined) => {
    const chord = symbol ? parseChord(symbol) : null
    return !!chord && chord.root === chart.key
  }
  if (home(played.at(-1))) return played.at(-1)
  if (home(opening)) return opening
  // On the way through, the tonic as a dominant is on its way somewhere else
  return played.findLast((s) => home(s) && !/^[A-G][b#]?(7|9|13)/.test(s) && /^[A-G][b#]?(-|h|o)/.test(s) === !!chart.minor) ?? opening
}

/** Whether the chorus being played can still become the last one: not once it has gone past the way to the coda. */
export function canEndThisChorus(chart: Chart, loop: PracticeOptions['loop'], measure: number, first = false): boolean {
  const going = practiceOrder(chart, loop, { first, last: false })
  const ending = practiceOrder(chart, loop, { first, last: true })
  return going.slice(0, going.lastIndexOf(measure) + 1).every((bar, n) => bar === ending[n])
}

export function buildTimeline(chart: Chart, transpose: number, choruses: number, practice: PracticeOptions = {}): Timeline {
  const subs: SubMode = practice.subs ?? 'off'
  const chords = new Map<string, Chord>()
  // A chord no one can read is a rest for the band, as N.C. is
  const toChord = (symbol: string, chorus: number): Chord | null => {
    const semitones = chorusKeyOffset(practice, chorus, transpose)
    const id = `${semitones} ${symbol}`
    let chord = chords.get(id)
    if (!chord) {
      const parsed = parseChord(symbol)
      if (!parsed) return null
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
      time,
      beats: beatsPerBar(time),
      compound: groups ? undefined : isCompound(time) || undefined,
      groups,
    }
  })

  const barLength: BarLength = practice.barLength ?? 'normal'
  const middle = practiceOrder(chart, practice.loop, { first: false, last: false })
  const orderOf = (chorus: number) => {
    const place = { first: chorus === 0, last: chorus === choruses - 1 }
    return place.first || place.last ? practiceOrder(chart, practice.loop, place) : middle
  }
  const slots: Slot[] = []
  const bars: Bar[] = []
  const measures: MeasureSpan[] | undefined = barLength === 'normal' ? undefined : []
  const countInMode: CountInMode = practice.countIn ?? 'auto'
  const countIn = countInBeats(chart, countInMode)
  let beat = countIn

  // The chord sounding before the first of the given bars
  const chordBefore = (before: number[]): { measure: number; chordIndex: number; chord: BarChord } | null => {
    for (const measure of before.toReversed()) {
      const chs = chart.bars[measure].chords
      if (chs.length > 0) return { measure, chordIndex: chs.length - 1, chord: chs[chs.length - 1] }
    }
    return null
  }

  // The band plays the end of the form to lead in, the usual way to start a tune without a written intro
  const introBars = practice.intro && !practice.loop && middle.length > practice.intro ? practice.intro : 0
  const passes = [
    ...(introBars ? [{ chorus: 0, intro: true, order: middle.slice(-introBars), carried: chordBefore(middle.slice(0, -introBars)) }] : []),
    ...Array.from({ length: choruses }, (_, chorus) => ({
      chorus,
      intro: false,
      order: orderOf(chorus),
      carried: practice.loop ? chordBefore(Array.from({ length: Math.max(0, middle[0]) }, (_, i) => i)) : null,
    })),
  ]

  const sameMeter = (a: (typeof meters)[number], b: (typeof meters)[number]) =>
    a.time[0] === b.time[0] &&
    a.time[1] === b.time[1] &&
    Boolean(a.compound) === Boolean(b.compound) &&
    sameGroups(a.groups, b.groups)

  const pushSlot = (
    chord: Chord,
    start: number,
    slotBeats: number,
    measure: number,
    chorus: number,
    compound: boolean | undefined,
    groups: number[] | undefined,
    barStart: number,
    sub: boolean,
  ) => {
    const barOffset = groups && start - barStart > 1e-9 ? start - barStart : undefined
    slots.push({
      chord,
      start,
      beats: slotBeats,
      measure,
      chorus,
      compound,
      ...(groups ? { groups } : {}),
      ...(barOffset !== undefined ? { barOffset } : {}),
      barStart,
      ...(sub ? { sub: true as const } : {}),
    })
  }

  const emitWrittenBarSlots = (
    measure: number,
    chorus: number,
    writtenStart: number,
    playedBarStart: number,
    meterBeats: number,
    scale: number,
    compound: boolean | undefined,
    groups: number[] | undefined,
    held: Chord | null,
    heldSub: boolean,
  ): { held: Chord | null; heldSub: boolean } => {
    const bar = chart.bars[measure]
    if (bar.chords.length === 0) {
      if (held) {
        if (scale === 2) {
          pushSlot(held, writtenStart, meterBeats, measure, chorus, compound, groups, writtenStart, heldSub)
          pushSlot(held, writtenStart + meterBeats, meterBeats, measure, chorus, compound, groups, writtenStart + meterBeats, heldSub)
        } else {
          pushSlot(held, writtenStart, meterBeats * scale, measure, chorus, compound, groups, playedBarStart, heldSub)
        }
      }
      return { held, heldSub }
    }

    let relAt = 0
    bar.chords.forEach((c, chordIndex) => {
      const resolved = resolveBarChord(c, chorus, measure, chordIndex)
      held = resolved.chord
      heldSub = resolved.sub
      const dur = c.beats * scale
      const relEnd = relAt + dur
      if (held) {
        if (scale === 2 && relAt < meterBeats - 1e-9 && relEnd > meterBeats + 1e-9) {
          // Split chords that cross the midpoint between the two played Bars of a doubled bar
          pushSlot(held, writtenStart + relAt, meterBeats - relAt, measure, chorus, compound, groups, writtenStart, heldSub)
          pushSlot(held, writtenStart + meterBeats, relEnd - meterBeats, measure, chorus, compound, groups, writtenStart + meterBeats, heldSub)
        } else if (scale === 2 && relAt >= meterBeats - 1e-9) {
          pushSlot(held, writtenStart + relAt, dur, measure, chorus, compound, groups, writtenStart + meterBeats, heldSub)
        } else {
          pushSlot(held, writtenStart + relAt, dur, measure, chorus, compound, groups, playedBarStart, heldSub)
        }
      }
      relAt = relEnd
    })
    return { held, heldSub }
  }

  for (const { chorus, intro, order, carried } of passes) {
    const from = { bars: bars.length, measures: measures?.length ?? 0 }
    // A blank bar keeps the chord that was sounding at the end of the previous one;
    // a loop starting on a blank bar picks up the chord written before it
    const initial = carried ? resolveBarChord(carried.chord, chorus, carried.measure, carried.chordIndex) : { chord: null, sub: false }
    let held: Chord | null = initial.chord
    let heldSub = initial.sub

    // barLength rules:
    // - 'normal': 1 played Bar per written bar (unchanged).
    // - 'double': 2 played Bars of the original meter per written bar so grooves and 2-bar comping stay intact;
    //   isFirst only on the first half of bar 0, isLast only on the second half of the last bar.
    // - 'half': each written bar lasts 0.5x its written beats. Two consecutive written bars within the same chorus
    //   that share the same meter (time signature, compound flag, and aksak groups) are combined into 1 played Bar
    //   of that meter's full length so drum grooves and aksak/compound patterns play across the pair. Any unpaired
    //   bar (odd bar count, chorus end, or immediately before a meter/grouping change) emits 1 played Bar of
    //   half length (beats * 0.5), which drums/click/bass/comp clip or remap to the shorter duration.
    let n = 0
    while (n < order.length) {
      const measure = order[n]
      const meter = meters[measure]
      const { beats, compound, groups } = meter

      if (barLength === 'double') {
        bars.push({ start: beat, beats, measure, chorus, isFirst: n === 0, isLast: false, compound, ...(groups ? { groups } : {}) })
        bars.push({
          start: beat + beats,
          beats,
          measure,
          chorus,
          isFirst: false,
          isLast: n === order.length - 1,
          compound,
          ...(groups ? { groups } : {}),
        })
        measures?.push({ start: beat, beats: beats * 2, measure, chorus })
        ;({ held, heldSub } = emitWrittenBarSlots(measure, chorus, beat, beat, beats, 2, compound, groups, held, heldSub))
        beat += beats * 2
        n += 1
      } else if (barLength === 'half') {
        const nextMeasure = n + 1 < order.length ? order[n + 1] : -1
        const paired = nextMeasure >= 0 && sameMeter(meter, meters[nextMeasure])
        const halfBeats = beats * 0.5
        const playedBeats = paired ? beats : halfBeats
        const playedStart = beat
        bars.push({
          start: playedStart,
          beats: playedBeats,
          measure,
          chorus,
          isFirst: n === 0,
          isLast: paired ? n + 1 === order.length - 1 : n === order.length - 1,
          compound,
          ...(groups ? { groups } : {}),
        })
        measures?.push({ start: beat, beats: halfBeats, measure, chorus })
        ;({ held, heldSub } = emitWrittenBarSlots(measure, chorus, beat, playedStart, beats, 0.5, compound, groups, held, heldSub))
        beat += halfBeats
        if (paired) {
          measures?.push({ start: beat, beats: halfBeats, measure: nextMeasure, chorus })
          ;({ held, heldSub } = emitWrittenBarSlots(nextMeasure, chorus, beat, playedStart, beats, 0.5, compound, groups, held, heldSub))
          beat += halfBeats
        }
        n += paired ? 2 : 1
      } else {
        bars.push({ start: beat, beats, measure, chorus, isFirst: n === 0, isLast: n === order.length - 1, compound, ...(groups ? { groups } : {}) })
        ;({ held, heldSub } = emitWrittenBarSlots(measure, chorus, beat, beat, beats, 1, compound, groups, held, heldSub))
        beat += beats
        n += 1
      }
    }
    if (intro) {
      for (const bar of bars.slice(from.bars)) Object.assign(bar, { intro: true, isFirst: false })
      for (const span of measures?.slice(from.measures) ?? []) span.intro = true
    }
  }

  // Ending: resolve to the tonic and hold for a bar of the
  // last meter (two bars of a short one), in the last chorus's key
  const lastOrder = passes.at(-1)?.order ?? middle
  const first = closingChord(chart, lastOrder, middle)
  if (first && choruses > 0) {
    const last = meters[lastOrder[lastOrder.length - 1]] ?? { beats: 4 }
    const beats = last.beats >= 3 ? last.beats : last.beats * 2
    bars.push({ start: beat, beats, measure: -1, chorus: choruses, isFirst: false, isLast: false, compound: last.compound, ...(last.groups ? { groups: last.groups } : {}) })
    // After a last bar without a chord the drums end alone
    const closing = endsWithoutChord(chart, lastOrder) ? null : toChord(first, choruses - 1)
    if (closing) slots.push({
      chord: closing,
      start: beat,
      beats,
      measure: -1,
      chorus: choruses,
      compound: last.compound,
      ...(last.groups ? { groups: last.groups } : {}),
    })
    beat += beats
  }

  const traded = practice.trade ? (practice.tradeWith === 'drums' ? markDrumTrades : markTrades)(bars, practice.trade) : bars
  return { slots, bars: practice.silent ? markSilence(traded, practice.silent) : traded, totalBeats: beat, countIn, clicks: countInClicks(chart, countInMode), ...(measures ? { measures } : {}) }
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
