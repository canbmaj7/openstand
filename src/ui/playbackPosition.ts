import { slotAtBeat, type Timeline } from '../engine/timeline'
import type { Chart } from '../music/chart'
import { parseChord, transposeChord, type Chord } from '../music/chords'

export interface Position {
  measure: number // -1 during the count-in and the ending
  chorus: number
  beatInBar: number
  countIn: number // 1, 2, 3… during the count-in, otherwise 0
  ending: boolean
  barBeats: number
  barNumber: number // bars played since the start, -1 during the count-in
  barInChorus?: number // bars played since the chorus began
  playedBeatInBar?: number
  playedBarBeats?: number
  sub?: boolean
  solo?: boolean // the player's turn when trading
  drumSolo?: boolean // the drummer's
  silent?: boolean // nobody plays: the player keeps the time
  intro?: boolean
  slotChord?: Chord
  nextMeasure?: number // the written bar that comes after this one
}

export function firstChord(chart: Chart, transpose: number): Chord {
  for (const bar of chart.bars) {
    for (const c of bar.chords) {
      const parsed = c.symbol ? parseChord(c.symbol) : null
      if (parsed) return transposeChord(parsed, transpose)
    }
  }
  return transposeChord(parseChord('C')!, transpose)
}

export function playingChord(chart: Chart, position: Position | null, transpose: number): Chord | null {
  if (!position || position.countIn > 0) return null
  if (position.ending) return firstChord(chart, transpose)
  const bar = chart.bars[position.measure]
  if (!bar) return null
  if (bar.chords.length > 0) {
    const totalWrittenBeats = bar.chords.reduce((sum, c) => sum + c.beats, 0)
    const scaledBeat = position.barBeats > 0 && totalWrittenBeats > 0 ? (position.beatInBar / position.barBeats) * totalWrittenBeats : position.beatInBar
    let at = 0
    for (const c of bar.chords) {
      at += c.beats
      if (scaledBeat < at || c === bar.chords[bar.chords.length - 1]) {
        const parsed = c.symbol ? parseChord(c.symbol) : null
        return parsed ? transposeChord(parsed, transpose) : null
      }
    }
  }
  const held = chart.bars
    .slice(0, position.measure)
    .flatMap((b) => b.chords)
    .findLast((c) => c.symbol)?.symbol
  const parsed = held ? parseChord(held) : null
  return parsed ? transposeChord(parsed, transpose) : null
}

/** How finely the app follows the band, in steps of a beat; what moves in between is left to the browser. */
export const FOLLOW_STEPS = 4

/** Whether two moments look the same on screen, so nothing has to be drawn again. */
export function sameMoment(a: Position | null, b: Position | null): boolean {
  if (!a || !b) return a === b
  const step = (beat: number | undefined) => (beat === undefined ? -1 : Math.floor(beat * FOLLOW_STEPS + 1e-6))
  return (
    step(a.beatInBar) === step(b.beatInBar) &&
    step(a.playedBeatInBar) === step(b.playedBeatInBar) &&
    (Object.keys({ ...a, ...b }) as (keyof Position)[]).every((k) => k === 'beatInBar' || k === 'playedBeatInBar' || a[k] === b[k])
  )
}

export function positionAt(timeline: Timeline, beat: number): Position | null {
  // A start in the middle is counted in just before the beat it starts on
  const early = timeline.leadIn !== undefined && beat < timeline.leadIn - 1e-6 ? timeline.leadIn - timeline.countIn : 0
  const counted = Math.max(0, beat - early)
  if (counted < timeline.countIn) {
    const barBeats = timeline.countIn
    return { measure: -1, chorus: 0, beatInBar: counted, countIn: timeline.clicks.findLast((c) => c.at <= counted + 1e-6)?.count ?? 1, ending: false, barBeats, barNumber: -1 }
  }
  const barNumber = timeline.bars.findLastIndex((b) => b.start <= beat)
  const bar = timeline.bars[barNumber]
  if (!bar) return null
  const slot = slotAtBeat(timeline, beat)
  const activeSlot = slot && beat >= slot.start && beat < slot.start + slot.beats ? slot : undefined
  const span = bar.measure >= 0 ? timeline.measures?.findLast((m) => m.start <= beat) : undefined
  const chorus = activeSlot?.chorus ?? span?.chorus ?? timeline.slots.findLast((s) => s.start <= beat)?.chorus ?? 0
  return {
    measure: span ? span.measure : bar.measure,
    chorus,
    beatInBar: span ? beat - span.start : beat - bar.start,
    countIn: 0,
    ending: bar.measure === -1,
    barBeats: span ? span.beats : bar.beats,
    barNumber,
    barInChorus: Math.max(0, barNumber - timeline.bars.findLastIndex((b, i) => i <= barNumber && b.isFirst)),
    ...(span ? { playedBeatInBar: beat - bar.start, playedBarBeats: bar.beats } : {}),
    sub: Boolean(activeSlot?.sub),
    ...(bar.solo ? { solo: true } : {}),
    ...(bar.drumSolo ? { drumSolo: true } : {}),
    ...(bar.silent ? { silent: true } : {}),
    ...(bar.intro ? { intro: true } : {}),
    slotChord: activeSlot?.chord,
    nextMeasure: span ? timeline.measures?.find((m) => m.start > beat)?.measure : timeline.bars[barNumber + 1]?.measure,
  }
}
