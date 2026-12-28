// A whole chart as plain text, for writing one down quickly:
//
//   [A] 4/4 Dm7 | G7 | Cmaj7 | % |
//   { Fm7 | Bb7 | 1. Ebmaj7 | A7 } 2. Ebmaj7 / / A7 |]
//
// One line is one row. What the text can't say (lyrics, a melody, how wide a bar is drawn) stays with its
// bar when the text around it changes.

import { type Chart, type ChartBar, type TimeSignature } from '../music/chart'
import { timeAt } from '../music/edit'
import { isValidGroups } from '../music/meter'
import { barToInput, parseBarInput } from '../music/notation'
import { readSection, sectionName } from '../music/sections'

const DIRECTIVE = /^(fine$|d\.? ?[cs]\.?( |$))/i
const TOKEN = /"[^"\n]*"?|\|\]|\|\||\[[^\]\n]*\]?|[{}|]|[^\s|{}"[]+/g
const TIME = /^(\d{1,2})\/(\d{1,2})(?:\(([\d+]+)\))?$/

const sameBeat = (a: TimeSignature, b: TimeSignature) => a[0] === b[0] && a[1] === b[1]
const groupText = (groups: number[]) => `(${groups.join('+')})`
const quoted = (text: string) => `"${text.replace(/"/g, "'").replace(/\s+/g, ' ')}"`
const startsRow = (chart: Chart, index: number, hasRows: boolean) => index === 0 || (hasRows ? Boolean(chart.bars[index].rowStart) : index % 4 === 0)

/** One bar with its marks, without the barline that ends it unless it says something. */
function barText(bar: ChartBar, time: TimeSignature, meter: string): string {
  const parts: string[] = []
  if (bar.repeatStart) parts.push('{')
  if (bar.section) parts.push(`[${sectionName(bar.section)}]`)
  if (meter) parts.push(meter)
  if (bar.ending) parts.push(`${bar.ending}.`)
  if (bar.segno) parts.push('segno')
  if (bar.coda) parts.push('coda')
  if (bar.fermata) parts.push('fermata')
  parts.push(bar.spacer ? '_' : barToInput(bar.chords, time) || '.')
  if (bar.comment) parts.push(quoted(bar.comment))
  if (bar.directive) parts.push(quoted(bar.directive))
  if (bar.end) parts.push('END')
  if (bar.repeatEnd) parts.push(`}${bar.repeatTimes && bar.repeatTimes !== 2 ? `${bar.repeatTimes}x` : ''}`)
  else if (bar.barline === 'double') parts.push('||')
  else if (bar.barline === 'final') parts.push('|]')
  return parts.join(' ')
}

const meterText = (bar: ChartBar) => (bar.time ? bar.time.join('/') : '') + (bar.groups ? groupText(bar.groups) : '')

export function chartToText(chart: Chart): string {
  const hasRows = chart.bars.some((bar) => bar.rowStart)
  const lines: string[] = []
  chart.bars.forEach((bar, i) => {
    const time = timeAt(chart, i)
    const groups = i === 0 ? (bar.groups ?? chart.groups) : undefined
    const text = barText(bar, time, i === 0 ? time.join('/') + (groups ? groupText(groups) : '') : meterText(bar))
    const closed = bar.repeatEnd || bar.barline ? text : `${text} |`
    if (startsRow(chart, i, hasRows)) lines.push(closed)
    else lines[lines.length - 1] += ` ${closed}`
  })
  return `${lines.join('\n')}\n`
}

export interface TextError {
  line: number
  message: string
  kept?: true // a chord no one can read, which stays in the chart as it was typed
}

export interface TextChart {
  chart: Chart
  errors: TextError[]
  spans: [number, number][] // where each bar is in the text
}

interface Draft {
  bar: ChartBar
  words: string[]
  lineStart: boolean
  line: number
  span: [number, number]
}

/** Reads the text over the chart it was made from. */
export function textToChart(text: string, base: Chart): TextChart {
  const errors: TextError[] = []
  const drafts: Draft[] = []
  const lines = text.split('\n')
  let offset = 0
  let time: TimeSignature = timeAt(base, 0)
  let chartGroups: number[] | undefined

  lines.forEach((line, lineIndex) => {
    const fail = (message: string) => errors.push({ line: lineIndex + 1, message })
    let current: Draft | null = null
    let lineStart = true
    let closed = 'line' // what ended the bar before: a plain barline, another mark, or the line's start
    const bar = (at: number): Draft => {
      current ??= { bar: { chords: [], cells: 4 }, words: [], lineStart, line: lineIndex + 1, span: [at, at] }
      return current
    }
    const close = (how: string) => {
      if (!current) return
      drafts.push(current)
      current = null
      lineStart = false
      closed = how
    }
    // Marks at the head of a bar end the bar that is being written
    const head = (at: number): Draft => {
      if (current?.words.length) close('mark')
      return bar(at)
    }
    // A closing mark after a barline belongs to the bar before it
    const closing = (at: number): ChartBar | null => {
      if (!current && !lineStart) return drafts[drafts.length - 1].bar
      if (current) return bar(at).bar
      return null
    }

    for (const match of line.matchAll(TOKEN)) {
      const token = match[0]
      const at = offset + match.index
      const lower = token.toLowerCase()
      const meter = TIME.exec(token)
      if (token === '|') {
        if (current) close('bar')
        else if (closed === 'bar') {
          bar(at)
          close('bar')
        }
      } else if (token === '||' || token === '|]') {
        const target = closing(at)
        if (target && !target.repeatEnd) target.barline = token === '||' ? 'double' : 'final'
        close('mark')
        closed = 'mark'
      } else if (token === '}') {
        const target = closing(at)
        if (!target) fail('} has no bar to end')
        else {
          target.repeatEnd = true
          delete target.barline
        }
        close('mark')
        closed = 'mark'
      } else if (/^\d+x$/i.test(token) && !current && drafts[drafts.length - 1]?.bar.repeatEnd) {
        const times = parseInt(token, 10)
        if (times < 2 || times > 99) fail(`Can't repeat ${times} times`)
        else if (times > 2) drafts[drafts.length - 1].bar.repeatTimes = times
      } else if (token === '{') head(at).bar.repeatStart = true
      else if (token.startsWith('[')) {
        const name = token.slice(1).replace(/\]$/, '').trim()
        const section = readSection(name)
        if (section) head(at).bar.section = section
        else fail(`Can't read "${token}": sections are letters like [A] or [A2], and names like [Intro], [Verse 2], [Chorus], [Bridge] and [Outro]`)
      } else if (meter) {
        const next: TimeSignature = [Number(meter[1]), Number(meter[2])]
        const groups = meter[3]?.split('+').map(Number)
        if (next[0] < 1 || next[0] > 15 || ![2, 4, 8].includes(next[1])) fail(`Can't play in ${token}`)
        else if (groups && !isValidGroups(next, groups)) fail(`${groupText(groups)} doesn't fill a bar of ${next.join('/')}`)
        else {
          const target = head(at)
          time = next
          if (drafts.length === 0) chartGroups = groups
          else {
            target.bar.time = next
            if (groups) target.bar.groups = groups
          }
        }
      } else if (/^\([\d+]+\)$/.test(token)) {
        const groups = token.slice(1, -1).split('+').map(Number)
        if (!isValidGroups(time, groups)) fail(`${token} doesn't fill a bar of ${time.join('/')}`)
        else if (drafts.length === 0) chartGroups = groups
        else head(at).bar.groups = groups
      } else if (/^[1-9]\.$/.test(token)) head(at).bar.ending = Number(token[0])
      else if (lower === 'segno') bar(at).bar.segno = true
      else if (lower === 'coda') bar(at).bar.coda = true
      else if (lower === 'fermata') bar(at).bar.fermata = true
      else if (token === 'END') bar(at).bar.end = true
      else if (token === '_') bar(at).bar.spacer = true
      else if (token.startsWith('"')) {
        const words = token.replace(/"/g, '').trim()
        const target = current || lineStart ? bar(at).bar : drafts[drafts.length - 1].bar
        if (words && DIRECTIVE.test(words)) target.directive = words
        else if (words) target.comment = words
      } else bar(at).words.push(token)

      const written = current as Draft | null
      if (written) written.span[1] = at + token.length
    }
    close('line')
    offset += line.length + 1
  })

  let running = drafts.length ? firstTime(drafts, base, text) : time
  const chartTime = running
  drafts.forEach((draft, i) => {
    running = draft.bar.time ?? running
    if (draft.bar.spacer) return
    let words = draft.words
    const before = drafts[i - 1]?.bar.chords ?? []
    if (words.length === 1 && words[0] === '%') {
      if (i === 0) errors.push({ line: draft.line, message: '% has no bar to repeat' })
      draft.bar.chords = respread(before, running)
      return
    }
    if (words.length === 1 && words[0] === '.') words = []
    // A bar that starts on a held beat goes on with the chord before it
    if (words[0] === '/' && words.some((w) => w !== '/')) {
      const held = lastSymbol(drafts, i)
      if (held !== undefined) words = [held ?? 'NC', ...words.slice(1)]
    }
    const read = parseBarInput(words.join(' '), running, true)
    if (read.ok) {
      draft.bar.chords = read.chords
      for (const name of read.unread ?? []) errors.push({ line: draft.line, message: `Can't read "${name}"`, kept: true })
    }
    else errors.push({ line: draft.line, message: read.error })
  })

  const spans = drafts.map((draft) => draft.span)
  if (!drafts.length) return { chart: base, errors: errors.length ? errors : [{ line: 1, message: 'Write at least one bar' }], spans }
  if (text === chartToText(base)) return { chart: base, errors, spans }

  const bars = keepWhatTextLeavesOut(drafts, base, chartTime)
  layRows(drafts, bars, base)
  const last = bars[bars.length - 1]
  if (!last.barline && !last.repeatEnd) last.barline = 'final'
  const { groups: _, ...rest } = base
  return { chart: { ...rest, time: chartTime, ...(chartGroups ? { groups: chartGroups } : {}), bars }, errors, spans }
}

// The meter the tune starts in: written in the first bar, or the one it had
function firstTime(drafts: Draft[], base: Chart, text: string): TimeSignature {
  const written = text.slice(drafts[0].span[0], drafts[0].span[1]).match(TOKEN)?.map((token) => TIME.exec(token)).find(Boolean)
  if (!written) return timeAt(base, 0)
  const time: TimeSignature = [Number(written[1]), Number(written[2])]
  return time[0] >= 1 && time[0] <= 15 && [2, 4, 8].includes(time[1]) ? time : timeAt(base, 0)
}

function lastSymbol(drafts: Draft[], before: number): string | null | undefined {
  for (let i = before - 1; i >= 0; i--) {
    const { chords } = drafts[i].bar
    if (chords.length) return chords[chords.length - 1].symbol
  }
  return undefined
}

function respread(chords: ChartBar['chords'], time: TimeSignature): ChartBar['chords'] {
  const read = parseBarInput(barToInput(chords, time), time)
  return read.ok ? read.chords : chords.map((chord) => ({ ...chord }))
}

// Bars whose text is unchanged stay as they were; a bar rewritten in place keeps its lyrics and melody
function keepWhatTextLeavesOut(drafts: Draft[], base: Chart, chartTime: TimeSignature): ChartBar[] {
  let running = chartTime
  const times = drafts.map(({ bar }) => (running = bar.time ?? running))
  const oldTimes = base.bars.map((_, i) => timeAt(base, i))
  const next = drafts.map(({ bar }, i) => barText(bar, times[i], i === 0 ? '' : meterText(bar)))
  const old = base.bars.map((bar, i) => barText(bar, oldTimes[i], i === 0 ? '' : meterText(bar)))
  const from = pairUp(old, next)

  // Between two unchanged bars the same number of bars means they were rewritten one by one
  const carried = from.slice()
  for (let i = 0; i < next.length; i++) {
    if (from[i] >= 0) continue
    let end = i
    while (end < next.length && from[end] < 0) end++
    const oldStart = i ? from[i - 1] + 1 : 0
    const oldEnd = end < next.length ? from[end] : old.length
    if (oldEnd - oldStart === end - i) for (let k = i; k < end; k++) carried[k] = oldStart + k - i
    i = end
  }

  return drafts.map(({ bar }, i) => {
    const before = base.bars[carried[i]]
    if (!before) return bar
    if (from[i] >= 0) {
      const { time: _t, groups: _g, rowStart: _r, ...kept } = before
      return { ...kept, ...(bar.time ? { time: bar.time } : {}), ...(bar.groups ? { groups: bar.groups } : {}) }
    }
    const fits = sameBeat(times[i], oldTimes[carried[i]])
    return {
      ...bar,
      cells: before.cells,
      ...(before.lyrics ? { lyrics: before.lyrics } : {}),
      ...(before.melody && fits ? { melody: before.melody } : {}),
    }
  })
}

/** For each new line the old one it continues, by the longest common subsequence; -1 where there is none. */
function pairUp(old: string[], next: string[]): number[] {
  const best = Array.from({ length: old.length + 1 }, () => new Uint16Array(next.length + 1))
  for (let i = old.length - 1; i >= 0; i--)
    for (let j = next.length - 1; j >= 0; j--)
      best[i][j] = old[i] === next[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1])
  const from = next.map(() => -1)
  for (let i = 0, j = 0; i < old.length && j < next.length; ) {
    if (old[i] === next[j]) from[j++] = i++
    else if (best[i + 1][j] >= best[i][j + 1]) i++
    else j++
  }
  return from
}

const ROW = 16
const LONGEST_ROW = 8

// A line is a row; one too long for the page goes on below in fours
function layRows(drafts: Draft[], bars: ChartBar[], base: Chart): void {
  const starts = drafts.flatMap(({ lineStart }, i) => (lineStart ? [i] : []))
  const plain = !base.bars.some((bar) => bar.rowStart) && drafts.every(({ lineStart }, i) => lineStart === (i % 4 === 0))
  starts.forEach((start, k) => {
    const row = bars.slice(start, starts[k + 1] ?? bars.length)
    // Written on and on without a new line, a tune is laid in fours as well
    const long = row.length > LONGEST_ROW || (starts.length === 1 && row.length > 4 && !base.bars.some((bar) => bar.rowStart))
    const width = row.reduce((sum, bar) => sum + bar.cells, 0)
    row.forEach((bar, i) => {
      if (!plain && (i === 0 || (long && i % 4 === 0))) bar.rowStart = true
      if (long) bar.cells = 4
      else if (width > ROW) bar.cells = Math.floor(ROW / row.length)
    })
  })
}
