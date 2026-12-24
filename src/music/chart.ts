// The OpenStand chart format (version 1).
//
// A chart is a list of bars laid out in rows of 16 cells, like a hand-written
// lead sheet. Each bar carries its chords with their length in beats, plus the
// markings a player reads: rehearsal marks, repeats, endings, D.C./D.S., coda.

import { parseChord } from './chords'

export type TimeSignature = [beats: number, unit: number]

export interface BarChord {
  symbol: string | null // null = N.C. (no chord)
  alt?: string // optional substitution chord symbol, same duration
  beats: number
  small?: true // smaller/passing chord display (iReal Pro `s` ... `l`)
}

export interface MelodyNote {
  at: number // quarter notes from the start of the bar
  beats: number // length in quarter notes
  pitch: number // MIDI note in the written key (60 = middle C)
  fifths: number // spelling, on the line of fifths: C = 0, G = 1, F# = 6, F = -1, Bb = -2
  tie?: true // tied to the note before it
}

export interface ChartBar {
  chords: BarChord[] // empty = keep playing the previous chord
  cells: number // width in the 16-cell row
  rowStart?: boolean
  gap?: number // extra space above this bar's row, 1 (a little) to 3 (about a row)
  section?: string // rehearsal mark: A, B, C, i (intro), v (verse)…
  time?: TimeSignature // time signature change at this bar
  groups?: number[] // beat grouping in eighth notes from this bar on (e.g. [2, 2, 2, 3])
  repeatStart?: boolean
  repeatEnd?: boolean
  repeatTimes?: number // total passes through a repeat (default 2)
  ending?: number // first/second/third ending bracket starts here
  barline?: 'double' | 'final' // closing barline
  segno?: boolean
  coda?: boolean
  fermata?: boolean
  directive?: string // D.C. al Coda, D.S. al Fine, Fine…
  comment?: string
  lyrics?: string // lyrics or practice notes shown under the bar
  melody?: MelodyNote[] // the written melody, one voice
  end?: boolean // the player stops here (iReal "U")
  spacer?: boolean // blank room on the row (e.g. before a coda); not played
}

export interface Chart {
  format: 'openstand-chart'
  version: 1
  title: string
  composer?: string
  style: string // OpenStand style id
  sourceStyle?: string // style name in the source file, e.g. "Up Tempo Swing"
  key: number // pitch class of the written key
  minor?: boolean
  bpm: number
  time: TimeSignature
  groups?: number[] // beat grouping in eighth notes (e.g. [2, 2, 2, 3] for aksak 9/8)
  bars: ChartBar[]
}

export const ROW_CELLS = 16
export const MAX_GAP = 3

export function beatsPerBar([beats, unit]: TimeSignature): number {
  // Eighth-note meters are counted in quarter notes (6/8 → 3 beats)
  return unit === 8 ? beats / 2 : unit === 2 ? beats * 2 : beats
}

// 6/8, 9/8 and 12/8 are felt in dotted quarters; 3/8 is felt in one, like a fast 3/4
export function isCompound([beats, unit]: TimeSignature): boolean {
  return unit === 8 && beats % 3 === 0 && beats > 3
}

// Split a bar between its chords, in whole beats while there are enough, the longer ones first:
// 2+1+1 in 4/4, 2+1 in 3/4, 3+2 in 5/4, a dotted quarter each in 6/8.
export function evenSplit(count: number, time: TimeSignature): number[] {
  const barBeats = beatsPerBar(time)
  if (count <= 1) return [barBeats]
  const compound = isCompound(time)
  let units = compound ? time[0] / 3 : time[1] === 8 ? time[0] : Math.max(1, Math.round(barBeats))
  if (compound && units < count) units *= 3
  while (units < count) units *= 2
  const each = Math.floor(units / count)
  const longer = units % count
  return Array.from({ length: count }, (_, i) => ((each + (i < longer ? 1 : 0)) * barBeats) / units)
}

// Build a plain chart from lists of chords per bar, four bars to a row
export function chartFromMeasures(
  meta: Omit<Chart, 'format' | 'version' | 'bars' | 'time'> & { time?: TimeSignature },
  measures: string[][],
): Chart {
  const time = meta.time ?? [4, 4]
  return {
    format: 'openstand-chart',
    version: 1,
    ...meta,
    time,
    bars: measures.map((symbols, i) => {
      const split = evenSplit(symbols.length, time)
      return {
        chords: symbols.map((raw, j) => {
          const m = /^(.+?)\(([^()]+)\)$/.exec(raw)
          if (m && parseChord(m[1]) && parseChord(m[2])) {
            return { symbol: m[1], alt: m[2], beats: split[j] }
          }
          return { symbol: raw, beats: split[j] }
        }),
        cells: 4,
        rowStart: i % 4 === 0 || undefined,
        barline: i === measures.length - 1 ? 'final' : undefined,
      }
    }),
  }
}

interface Jump {
  to: 'coda' | 'fine' | 'end'
  ending?: number // the bracket to take on the way back
}

/** Which chorus an order is for; a tune played once is both the first and the last. */
export interface ChorusPlace {
  first?: boolean
  last?: boolean
}

/**
 * The order bars are played in, following repeats, endings, D.C./D.S., coda and fine, as iReal Pro reads a
 * chart: a coda without a D.C. or D.S. is played after the last chorus only, with one it is part of every
 * chorus. A written intro is played once, and the "stop here" sign counts in the last chorus.
 */
export function playbackOrder(chart: Chart, { first = true, last = true }: ChorusPlace = {}): number[] {
  const { bars } = chart
  const order: number[] = []
  const segno = bars.findIndex((b) => b.segno)
  const codas = bars.flatMap((b, i) => (b.coda ? [i] : []))
  const directiveOf = (bar: ChartBar) => bar.directive?.toLowerCase().replace(/^d\.[cs]\. on cue.*/, '') ?? ''
  const isFine = (bar: ChartBar) => /(^|, )fine\W*$/.test(directiveOf(bar))
  const hasFine = bars.some(isFine)
  const jumps = bars.some((b) => /^d\.[cs]\./.test(directiveOf(b)))
  // Of two signs the first says where to leave from; one alone stands over the coda itself
  const codaFrom = codas.length > 1 ? codas[0] : -1
  const codaAt = codas[1] ?? codas[0] ?? -1

  let jump: Jump | null = null
  let waiting: { by: number; from: number; jump: Jump } | null = null
  let inCoda = false
  let arrived = false // the way back has reached its coda or named ending: another D.C. or D.S. may follow
  const taken = new Set<number>() // bars whose D.C. or D.S. has been followed
  let repeatStart = 0
  let pass = 1
  let bracket = -1 // the last ending played of this repeat
  let i = 0

  const enterRepeat = (at: number) => {
    repeatStart = at
    pass = 1
    bracket = -1
  }

  // An ending further on in the same group: the numbers go up, and a new repeat closes it
  const endingAfter = (from: number, wanted: (n: number) => boolean): number => {
    let n = bars[from].ending!
    for (let j = from + 1; j < bars.length; j++) {
      const { ending } = bars[j]
      if (ending !== undefined) {
        if (ending <= n) return -1
        if (wanted(ending)) return j
        n = ending
      }
      if (bars[j].repeatStart) return -1
    }
    return -1
  }
  const lastOfGroup = (from: number): number => {
    let at = from
    for (let next = from; next !== -1; next = endingAfter(at, () => true)) at = next
    return at
  }

  if (!first && bars[0]?.section === 'i') {
    const form = bars.findIndex((b) => b.section && b.section !== 'i')
    if (form !== -1) i = form
    enterRepeat(i)
  }

  while (i < bars.length && order.length < 4000) {
    const bar = bars[i]
    if (bar.spacer && i !== codaFrom && !bar.directive) {
      i++
      continue
    }
    if (!jumps && !last && i === codaAt && order.length) break
    if (bar.repeatStart && repeatStart !== i) enterRepeat(i)

    if (bar.ending) {
      // A first ending beyond the brackets already played belongs to a repeat whose opening sign was left out
      if (bar.ending === 1 && bracket !== -1 && bracket !== repeatStart && i > bracket && !jump) {
        let at = i
        while (at > bracket + 1 && !bars[at].section) at--
        enterRepeat(at)
      }
      let to = i
      if (jump && !inCoda) {
        const named = arrived ? undefined : jump.ending
        const next = endingAfter(i, () => true)
        // The sign to the coda may stand under an earlier ending
        const leavesHere = jump.to === 'coda' && codaFrom >= i && codaFrom < next
        if (named === undefined) to = leavesHere ? i : lastOfGroup(i)
        else if (bar.ending !== named) to = bars.findIndex((b, j) => j > i && b.ending === named)
        if (named !== undefined && to <= i) arrived = true
      } else if (bar.ending !== pass) to = endingAfter(i, (n) => n === pass)
      if (to > i) {
        i = to
        continue
      }
      bracket = i
    }

    if (!bar.spacer) order.push(i)
    if (bar.end && (jump || (last && !jumps))) break
    // After any jump, Fine ends the tune
    if (jump && isFine(bar) && (jump.to !== 'coda' || inCoda || codaFrom === -1)) break

    if (i === codaFrom && !inCoda && (jumps ? jump?.to === 'coda' : last)) {
      inCoda = arrived = true
      i = codaAt
      enterRepeat(i)
      continue
    }

    if (bar.repeatEnd && (!jump || inCoda)) {
      const times = bar.repeatTimes ?? Math.max(2, ...bars.slice(repeatStart, lastEndingOf(bars, i) + 1).map((b) => b.ending ?? 0))
      if (pass < times) {
        pass++
        waiting = null
        i = repeatStart
        continue
      }
      if (!bar.ending && bracket === -1) enterRepeat(i + 1)
    }

    const directive = directiveOf(bar)
    if ((!jump || arrived) && !waiting && !taken.has(i) && /^d\.[cs]\./.test(directive)) {
      const ending = /(\d)(st|nd|rd|th) end/.exec(directive)
      waiting = {
        by: i,
        from: directive.startsWith('d.s.') && segno !== -1 ? segno : 0,
        jump: {
          to: directive.includes('coda') || (directive.includes('fine') && !hasFine && codaFrom !== -1) ? 'coda' : directive.includes('fine') ? 'fine' : 'end',
          ending: ending ? Number(ending[1]) : undefined,
        },
      }
    }
    // The words are often written a bar or two before the end of the phrase, which is where the band goes back
    if (waiting && (bar.spacer || endsPhrase(bars, i, codaAt))) {
      jump = waiting.jump
      inCoda = arrived = false
      taken.add(waiting.by)
      i = waiting.from
      waiting = null
      enterRepeat(i)
      continue
    }

    i++
  }

  return order
}

function endsPhrase(bars: ChartBar[], i: number, codaAt: number): boolean {
  const next = bars[i + 1]
  return !next || !!(bars[i].barline || bars[i].repeatEnd || next.spacer || next.section || next.repeatStart || next.ending || i + 1 === codaAt)
}

/** The bar that opens the last ending of the group the repeat sign at `i` stands in. */
function lastEndingOf(bars: ChartBar[], i: number): number {
  let at = i
  let n = 0
  for (let j = i; j >= 0 && !n; j--) {
    if (bars[j].ending) n = bars[j].ending!
    if (bars[j].repeatStart) break
  }
  for (let j = i + 1; j < bars.length && n; j++) {
    const { ending, repeatStart, section } = bars[j]
    if (repeatStart || (section && !ending) || (ending && ending <= n)) break
    if (ending) [at, n] = [j, ending]
  }
  return at
}
