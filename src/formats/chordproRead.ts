// ChordPro reader: turns a .cho/.chordpro file into a chart. Two kinds of content are read:
// - chord grids (`{start_of_grid}` … `| C . . . | Am . F . |`), bar by bar, as OpenStand writes them;
// - chords over lyrics (`[C]Some day my [F]prince`), where each chord starts a bar and the words
//   after it become that bar's lyrics.
// When a file has both (OpenStand's own export), the grid gives the bars and the lyrics are laid
// onto them chord by chord.

import { beatsPerBar, ROW_CELLS, type BarChord, type Chart, type ChartBar, type TimeSignature } from '../music/chart'
import { parseChord } from '../music/chords'
import { toChartSymbol } from '../music/notation'
import { mapStyle } from './ireal'

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Whether a text looks like ChordPro: a known directive or chords in square brackets. */
export function looksLikeChordPro(text: string): boolean {
  if (/irealb(ook)?:\/\//.test(text)) return false
  if (/^\s*\{\s*(title|t|start_of_\w+|so[cvbg]|key|artist|composer)\s*[:}\s]/im.test(text)) return true
  // At least two bracketed chords on a line of words
  return /^[^{#\n]*\[[A-G][^\]\n]{0,10}\][^\n]*\[[A-G][^\]\n]{0,10}\]/m.test(text)
}

function parseKey(value: string): { key: number; minor: boolean } | null {
  const m = /^\s*([A-Ga-g])\s*([b#♭♯]?)\s*(m(?!aj)|min|-)?/.exec(value)
  if (!m) return null
  const acc = m[2] === 'b' || m[2] === '♭' ? -1 : m[2] === '#' || m[2] === '♯' ? 1 : 0
  return { key: (NOTE_PC[m[1].toUpperCase()] + acc + 12) % 12, minor: Boolean(m[3]) }
}

function parseTime(value: string): TimeSignature | null {
  const m = /^\s*(\d{1,2})\s*\/\s*(2|4|8)\s*$/.exec(value)
  if (!m) return null
  const beats = Number(m[1])
  return beats > 0 ? [beats, Number(m[2])] : null
}

// A chord as written in a ChordPro file, in chart notation; `null` for N.C.; undefined if unreadable
function readChord(raw: string): string | null | undefined {
  const t = raw.trim()
  if (/^(n\.?c\.?|nc)$/i.test(t)) return null
  const symbol = toChartSymbol(t.replace(/^\*/, ''))
  if (symbol) return symbol
  return parseChord(t) ? t : undefined
}

function sectionFor(kind: string, label: string | undefined): string | undefined {
  const l = label?.trim()
  if (l) {
    if (/^[A-D]$/i.test(l)) return l.toUpperCase()
    if (/^intro/i.test(l)) return 'i'
    if (/^verse/i.test(l)) return 'v'
    if (/^(chorus|refrain)/i.test(l)) return 'C'
    if (/^bridge/i.test(l)) return 'B'
  }
  if (kind === 'verse') return 'v'
  if (kind === 'chorus') return 'C'
  if (kind === 'bridge') return 'B'
  return undefined
}

// `{start_of_grid: label="A" shape="4x4"}`, `{sog 1+4x2+4}`, `{start_of_grid: A}`
function directiveLabel(value: string | undefined): string | undefined {
  if (!value) return undefined
  const quoted = /label\s*=\s*"([^"]*)"/.exec(value)
  if (quoted) return quoted[1]
  const v = value.trim()
  if (/^(shape\s*=|\d+(\+\d+)?x\d+)/.test(v)) return undefined
  return v || undefined
}

// `{name: value}`, and also `{name value}` (ChordPro allows a space instead of the colon)
const DIRECTIVE_RE = /^\s*\{\s*([a-z_]+)(?:\s*:\s*|\s+)?(.*?)\s*\}\s*$/i
const START_RE = /^(start_of_|so)(grid|g|verse|v|chorus|c|bridge|b|tab|t)$/
const END_RE = /^(end_of_|eo)(grid|g|verse|v|chorus|c|bridge|b|tab|t)$/
const KIND: Record<string, string> = { g: 'grid', v: 'verse', c: 'chorus', b: 'bridge', t: 'tab' }

interface LyricBar {
  symbol: string | null | undefined // undefined: words before any chord on the line
  words: string
  rowStart: boolean
  section?: string
  comment?: string
}

interface GridState {
  bars: ChartBar[]
  pendingRepeatStart: boolean
  pendingSection?: string
  pendingComment?: string
}

function barlineToken(token: string): boolean {
  return /^(\|\|?|\|\.|\|:|:\||:\|:|:\|\|:|:\|\|)$/.test(token) || /^:?\|+[:.]?$/.test(token)
}

// One grid line: `|: C . . . | Am . F . :|  comment`
function readGridLine(line: string, time: TimeSignature, state: GridState, prevSymbol: () => string | null) {
  const tokens = line.replace(/(:?\|+[:.]?)/g, ' $1 ').trim().split(/\s+/).filter(Boolean)
  const firstBar = tokens.findIndex(barlineToken)
  if (firstBar < 0) return
  const barBeats = beatsPerBar(time)
  const rowBars: ChartBar[] = []
  let cells: string[] = []
  let lastBarline = firstBar

  const closeBar = (closing: string) => {
    if (cells.length === 0) return false
    const symbols: { symbol: string | null; count: number }[] = []
    let repeatPrev = false
    for (const cell of cells) {
      if (cell === '.' || cell === '/' || cell === '~' || cell === '-') {
        if (repeatPrev && symbols.length === 0) continue // `% . . .` holds the whole bar
        if (symbols.length === 0) symbols.push({ symbol: prevSymbol(), count: 1 })
        else symbols[symbols.length - 1].count++
        continue
      }
      if (cell === '%') {
        repeatPrev = true
        continue
      }
      const chord = readChord(cell)
      if (chord === undefined) {
        if (symbols.length === 0) symbols.push({ symbol: prevSymbol(), count: 1 })
        else symbols[symbols.length - 1].count++
        continue
      }
      symbols.push({ symbol: chord, count: 1 })
    }
    const total = symbols.reduce((n, s) => n + s.count, 0)
    const chords: BarChord[] =
      repeatPrev && symbols.length === 0 ? [] : symbols.map((s) => ({ symbol: s.symbol, beats: (s.count / total) * barBeats }))
    const bar: ChartBar = { chords, cells: 4 }
    if (state.pendingRepeatStart) bar.repeatStart = true
    state.pendingRepeatStart = false
    if (state.pendingSection) bar.section = state.pendingSection
    state.pendingSection = undefined
    if (state.pendingComment) bar.comment = state.pendingComment
    state.pendingComment = undefined
    if (closing.startsWith(':')) bar.repeatEnd = true
    else if (closing === '||' || closing === ':||') bar.barline = 'double'
    else if (closing === '|.') bar.barline = 'final'
    rowBars.push(bar)
    cells = []
    return true
  }

  if (tokens[firstBar].endsWith(':')) state.pendingRepeatStart = true
  for (let i = firstBar + 1; i < tokens.length; i++) {
    const token = tokens[i]
    if (barlineToken(token)) {
      closeBar(token)
      lastBarline = i
      if (token.endsWith(':') && token !== ':') state.pendingRepeatStart = true
      continue
    }
    cells.push(token)
  }
  // Words after the last barline are a comment on the row's last bar
  const comment = tokens.slice(lastBarline + 1).join(' ')
  if (comment && rowBars.length) {
    const last = rowBars[rowBars.length - 1]
    last.comment = last.comment ? `${last.comment} · ${comment}` : comment
  }

  if (rowBars.length === 0) return
  const width = Math.max(1, Math.floor(ROW_CELLS / rowBars.length))
  rowBars.forEach((bar, i) => {
    bar.cells = Math.min(4, width)
    if (i === 0) bar.rowStart = true
  })
  state.bars.push(...rowBars)
}

// One lyrics line: `[C]Some day my [F]prince will come`
function readLyricLine(line: string, section: string | undefined): LyricBar[] {
  const out: LyricBar[] = []
  const re = /\[([^\]]*)\]/g
  let last = 0
  let m: RegExpExecArray | null
  let current: LyricBar | null = null
  const push = (words: string) => {
    const w = words.replace(/\s+/g, ' ')
    if (current) current.words += w
    else if (w.trim()) {
      current = { symbol: undefined, words: w, rowStart: out.length === 0 }
      out.push(current)
    }
  }
  while ((m = re.exec(line))) {
    push(line.slice(last, m.index))
    last = m.index + m[0].length
    const chord = readChord(m[1])
    if (chord === undefined) continue
    current = { symbol: chord, words: '', rowStart: out.length === 0 }
    out.push(current)
  }
  push(line.slice(last))
  if (out.length && section) out[0].section = section
  return out
}

export function parseChordPro(text: string): Chart {
  let title = ''
  let composer: string | undefined
  let artist: string | undefined
  let key = 0
  let minor = false
  let bpm = 100
  let time: TimeSignature = [4, 4]

  const grid: GridState = { bars: [], pendingRepeatStart: false }
  const lyrics: LyricBar[] = []
  let mode: string | null = null
  let pendingSection: string | undefined
  let pendingComment: string | undefined
  let chorusStart = -1
  let lastChorus: LyricBar[] = []

  const lastGridSymbol = () => {
    for (let i = grid.bars.length - 1; i >= 0; i--) {
      const chords = grid.bars[i].chords
      if (chords.length) return chords[chords.length - 1].symbol
    }
    return null
  }

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.replace(/\s+$/, '')
    if (/^\s*#/.test(line)) continue
    const d = DIRECTIVE_RE.exec(line)
    if (d) {
      const name = d[1].toLowerCase()
      const value = d[2]
      if (name === 'title' || name === 't') title = value?.trim() ?? title
      else if (name === 'composer') composer = value?.trim() || composer
      else if (name === 'artist') artist = value?.trim() || artist
      else if (name === 'key') {
        const k = value ? parseKey(value) : null
        if (k) ({ key, minor } = k)
      } else if (name === 'time') time = (value && parseTime(value)) || time
      else if (name === 'tempo') {
        const n = Number(value)
        if (Number.isFinite(n) && n >= 20 && n <= 400) bpm = Math.round(n)
      } else if (START_RE.test(name)) {
        const kind = KIND[START_RE.exec(name)![2][0]]
        mode = kind
        pendingSection = sectionFor(kind, directiveLabel(value))
        if (kind === 'grid') {
          grid.pendingSection = pendingSection
          // A comment just before the grid marks its first bar
          if (pendingComment) grid.pendingComment = pendingComment
          pendingComment = undefined
        }
        if (kind === 'chorus') chorusStart = lyrics.length
      } else if (END_RE.test(name)) {
        if (mode === 'chorus' && chorusStart >= 0) lastChorus = lyrics.slice(chorusStart)
        chorusStart = -1
        mode = null
        pendingSection = undefined
      } else if (name === 'chorus') {
        // Sing the last chorus again
        const again = lastChorus.map((l, i) => ({ ...l, rowStart: l.rowStart || i === 0 }))
        if (again.length) {
          again[0] = { ...again[0], section: sectionFor('chorus', directiveLabel(value)) }
          lyrics.push(...again)
        }
      } else if (/^(comment|c|comment_italic|ci|comment_box|cb|highlight)$/.test(name) && value?.trim()) {
        if (mode === 'grid') grid.pendingComment = value.trim()
        else pendingComment = value.trim()
      }
      continue
    }
    if (mode === 'tab' || !line.trim()) continue
    if (mode === 'grid') {
      readGridLine(line, time, grid, lastGridSymbol)
      continue
    }
    if (!line.includes('[')) continue // lyrics without chords: nothing to place
    const read = readLyricLine(line, mode && mode !== 'grid' ? pendingSection : undefined)
    if (read.length) {
      pendingSection = undefined
      if (pendingComment) read[0].comment = pendingComment
      pendingComment = undefined
    }
    lyrics.push(...read)
  }

  const bars = grid.bars.length ? withLyricsOnGrid(grid.bars, lyrics) : barsFromLyrics(lyrics, time)
  if (bars.length === 0) throw new Error('No chords found in this ChordPro file.')
  const last = bars[bars.length - 1]
  if (!last.repeatEnd) last.barline = 'final'

  return {
    format: 'openstand-chart',
    version: 1,
    title: title || 'Untitled',
    ...(composer || artist ? { composer: composer || artist } : {}),
    style: mapStyle('pop', time),
    key,
    ...(minor ? { minor: true } : {}),
    bpm,
    time,
    bars,
  }
}

// Chords over lyrics only: every chord is a bar of the meter, the words after it are its lyrics
function barsFromLyrics(lyrics: LyricBar[], time: TimeSignature): ChartBar[] {
  const barBeats = beatsPerBar(time)
  const bars: ChartBar[] = []
  for (const l of lyrics) {
    if (l.symbol === undefined) {
      // Words before the first chord of a line: they belong to the bar still sounding
      const prev = bars[bars.length - 1]
      if (prev) prev.lyrics = joinWords(prev.lyrics, l.words)
      else bars.push(bar([], l))
      continue
    }
    bars.push(bar([{ symbol: l.symbol, beats: barBeats }], l))
  }
  return bars

  function bar(chords: BarChord[], l: LyricBar): ChartBar {
    const b: ChartBar = { chords, cells: 4 }
    if (l.rowStart) b.rowStart = true
    if (l.section) b.section = l.section
    if (l.comment) b.comment = l.comment
    const words = l.words.trim()
    if (words) b.lyrics = words
    return b
  }
}

// Grid and lyrics together: walk the grid's chords in order and give each lyric chord's words to
// the bar that chord is in. Words before any chord join the bar of the previous chord.
function withLyricsOnGrid(bars: ChartBar[], lyrics: LyricBar[]): ChartBar[] {
  // Each chord is a slot; a bar holding the previous chord is one slot too (written as that chord again)
  const slots: number[] = []
  bars.forEach((b, i) => (b.chords.length ? b.chords.forEach(() => slots.push(i)) : slots.push(i)))
  let k = 0
  let lastBar = -1
  for (const l of lyrics) {
    let target = lastBar
    if (l.symbol !== undefined) {
      if (k >= slots.length) break
      target = slots[k++]
      lastBar = target
    }
    const words = l.words.trim()
    if (target >= 0 && words) bars[target].lyrics = joinWords(bars[target].lyrics, words)
  }
  return bars
}

function joinWords(a: string | undefined, b: string): string {
  const w = b.trim()
  if (!a) return w
  return w ? `${a} ${w}` : a
}
