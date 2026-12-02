// MusicXML reader: takes the chord symbols (<harmony>) of a lead sheet and makes a chart of them.
// It reads the first part of an uncompressed score-partwise file (.musicxml / .xml; MuseScore,
// Finale, Dorico, Sibelius and OpenStand's own export): title, composer, key, tempo, time
// signatures, chords with their position in the bar, repeats, endings, barlines, rehearsal marks,
// segno/coda, D.C./D.S./Fine, fermatas, line breaks and the words of the first lyric line.

import { beatsPerBar, type BarChord, type Chart, type ChartBar, type TimeSignature } from '../music/chart'
import { parseChord } from '../music/chords'
import { toChartSymbol } from '../music/notation'
import { mapStyle } from './ireal'
import { child, childText, kids, parseXml, textOf, type XmlElement } from './xml'

export function looksLikeMusicXml(text: string): boolean {
  return /<score-partwise[\s>]/.test(text.slice(0, 4000))
}

// Chart suffix for each MusicXML <kind>
const KIND_SUFFIX: Record<string, string> = {
  major: '',
  minor: '-',
  augmented: '+',
  diminished: 'o',
  dominant: '7',
  'major-seventh': '^7',
  'minor-seventh': '-7',
  'diminished-seventh': 'o7',
  'augmented-seventh': '+7',
  'half-diminished': 'h7',
  'major-minor': '-^7',
  'major-sixth': '6',
  'minor-sixth': '-6',
  'dominant-ninth': '9',
  'major-ninth': '^9',
  'minor-ninth': '-9',
  'dominant-11th': '11',
  'major-11th': '^11',
  'minor-11th': '-11',
  'dominant-13th': '13',
  'major-13th': '^13',
  'minor-13th': '-13',
  'suspended-second': 'sus2',
  'suspended-fourth': 'sus',
  power: '5',
}

const STEP_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const FIFTHS_PC = (fifths: number) => (((fifths * 7) % 12) + 12) % 12

function noteText(stepEl: XmlElement | undefined, alterEl: XmlElement | undefined): string {
  const step = textOf(stepEl).toUpperCase()
  if (!(step in STEP_PC)) return ''
  const alter = Math.round(Number(textOf(alterEl)) || 0)
  return step + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter))
}

/** A <harmony> as a chord symbol in chart notation; null for N.C.; undefined if unreadable. */
export function harmonyToSymbol(h: XmlElement): string | null | undefined {
  const kindEl = child(h, 'kind')
  const kind = textOf(kindEl)
  if (kind === 'none') return null
  const root = noteText(child(h, 'root', 'root-step'), child(h, 'root', 'root-alter'))
  if (!root || root.length > 2) return undefined
  const bassStep = child(h, 'bass', 'bass-step')
  const bass = bassStep ? noteText(bassStep, child(h, 'bass', 'bass-alter')) : ''
  const slash = bass && bass.length <= 2 ? `/${bass}` : ''

  // The display text usually names the chord as written (m7b5, maj7, 7sus4, m(maj7))
  const shown = kindEl?.attrs.text
  if (shown !== undefined && shown.trim() && kind !== 'other') {
    const fromText = toChartSymbol(root + shown.trim() + slash)
    if (fromText) return fromText
  }
  let suffix = KIND_SUFFIX[kind]
  if (suffix === undefined) {
    const fromText = shown ? toChartSymbol(root + shown.trim() + slash) : null
    return fromText ?? undefined
  }
  for (const d of kids(h, 'degree')) {
    const value = Number(childText(d, 'degree-value'))
    const alter = Math.round(Number(childText(d, 'degree-alter')) || 0)
    const type = childText(d, 'degree-type')
    if (!Number.isFinite(value) || type === 'subtract') continue
    if (alter < 0) suffix += 'b'.repeat(-alter) + value
    else if (alter > 0) suffix += '#'.repeat(alter) + value
    else if (type === 'add') suffix += `add${value}`
  }
  const symbol = root + suffix + slash
  return parseChord(symbol) ? symbol : (toChartSymbol(symbol) ?? undefined)
}

const SECTION_FOR: [RegExp, string][] = [
  [/^[A-D]$/, ''],
  [/^intro/i, 'i'],
  [/^verse/i, 'v'],
]

function sectionFrom(label: string): string | undefined {
  for (const [re, out] of SECTION_FOR) if (re.test(label)) return out || label.toUpperCase()
  return undefined
}

const DIRECTIVE_RE = /^(d\.?\s?[cs]\.?(\s+al\s+(coda|fine|2nd\s+end\.?))?|fine)$/i

function normalizeDirective(words: string): string | undefined {
  const w = words.trim().replace(/\s+/g, ' ')
  if (!DIRECTIVE_RE.test(w)) return undefined
  if (/^fine$/i.test(w)) return 'Fine'
  const head = /^d\.?\s?c/i.test(w) ? 'D.C.' : 'D.S.'
  const tail = /coda/i.test(w) ? ' al Coda' : /fine/i.test(w) ? ' al Fine' : /2nd/i.test(w) ? ' al 2nd End.' : ''
  return head + tail
}

interface Harmony {
  at: number // divisions from the start of the bar
  symbol: string | null
}

export function parseMusicXml(text: string): Chart {
  const score = parseXml(text)
  if (score.name !== 'score-partwise') {
    throw new Error(score.name === 'score-timewise' ? 'Timewise MusicXML is not supported; export it as partwise.' : 'Not a MusicXML score.')
  }
  const part = kids(score, 'part')[0]
  if (!part) throw new Error('This MusicXML file has no parts.')

  const title = childText(score, 'work', 'work-title') || childText(score, 'movement-title') || 'Untitled'
  const creators = kids(child(score, 'identification'), 'creator')
  const composer = textOf(creators.find((c) => c.attrs.type === 'composer') ?? creators[0]) || undefined

  let divisions = 1
  let time: TimeSignature | null = null
  let firstTime: TimeSignature | null = null
  let key: { key: number; minor: boolean } | null = null
  let bpm: number | null = null
  let prevSymbol: string | null = null
  let pendingEnding: number | undefined
  const bars: ChartBar[] = []

  for (const measure of kids(part, 'measure')) {
    const bar: ChartBar = { chords: [], cells: 4 }
    const harmonies: Harmony[] = []
    const words: string[] = []
    const comments: string[] = []
    let cursor = 0
    let length = 0
    let lyric = ''
    let joinNext = false

    for (const el of kids(measure)) {
      switch (el.name) {
        case 'attributes': {
          const d = Number(childText(el, 'divisions'))
          if (d > 0) divisions = d
          const keyEl = child(el, 'key')
          if (keyEl && !key && childText(keyEl, 'fifths') !== '') {
            const sig = FIFTHS_PC(Math.round(Number(childText(keyEl, 'fifths')) || 0))
            const minor = childText(keyEl, 'mode') === 'minor'
            key = { key: minor ? (sig + 9) % 12 : sig, minor }
          }
          const timeEl = child(el, 'time')
          const beats = Number(childText(timeEl, 'beats'))
          const unit = Number(childText(timeEl, 'beat-type'))
          if (beats > 0 && [2, 4, 8, 16].includes(unit)) {
            const next: TimeSignature = [beats, unit]
            if (!firstTime) firstTime = next
            else if (!time || time[0] !== beats || time[1] !== unit) bar.time = next
            time = next
          }
          break
        }
        case 'harmony': {
          const symbol = harmonyToSymbol(el)
          if (symbol === undefined) break
          const offset = Number(childText(el, 'offset')) || 0
          harmonies.push({ at: Math.max(0, cursor + offset), symbol })
          break
        }
        case 'note': {
          const dur = Number(childText(el, 'duration')) || 0
          const isChordTone = Boolean(child(el, 'chord'))
          const isGrace = Boolean(child(el, 'grace'))
          if (!isChordTone && !isGrace) cursor += dur
          const ly = kids(el, 'lyric').find((l) => (l.attrs.number ?? '1') === '1') ?? kids(el, 'lyric')[0]
          const syl = childText(ly, 'text')
          if (ly && syl) {
            lyric += (lyric && !joinNext ? ' ' : '') + syl
            const syllabic = childText(ly, 'syllabic')
            joinNext = syllabic === 'begin' || syllabic === 'middle'
          }
          break
        }
        case 'backup':
          cursor -= Number(childText(el, 'duration')) || 0
          break
        case 'forward':
          cursor += Number(childText(el, 'duration')) || 0
          break
        case 'direction': {
          for (const dt of kids(el, 'direction-type')) {
            const rehearsal = childText(dt, 'rehearsal')
            if (rehearsal) {
              const section = sectionFrom(rehearsal)
              if (section) bar.section = section
              else comments.push(rehearsal)
            }
            if (child(dt, 'segno')) bar.segno = true
            if (child(dt, 'coda')) bar.coda = true
            for (const w of kids(dt, 'words')) if (textOf(w)) words.push(textOf(w))
            const perMinute = Number(childText(dt, 'metronome', 'per-minute'))
            if (!bpm && perMinute > 0) bpm = perMinute
          }
          const sound = child(el, 'sound')
          if (!bpm && Number(sound?.attrs.tempo) > 0) bpm = Number(sound!.attrs.tempo)
          break
        }
        case 'sound':
          if (!bpm && Number(el.attrs.tempo) > 0) bpm = Number(el.attrs.tempo)
          break
        case 'print':
          if (el.attrs['new-system'] === 'yes') bar.rowStart = true
          break
        case 'barline': {
          const repeat = child(el, 'repeat')
          if (repeat?.attrs.direction === 'forward') bar.repeatStart = true
          if (repeat?.attrs.direction === 'backward') {
            bar.repeatEnd = true
            const times = Number(repeat.attrs.times)
            if (times > 2) bar.repeatTimes = times
          }
          const style = childText(el, 'bar-style')
          if (el.attrs.location !== 'left' && !bar.repeatEnd) {
            if (style === 'light-heavy') bar.barline = 'final'
            else if (style === 'light-light') bar.barline = 'double'
          }
          if (child(el, 'fermata')) bar.fermata = true
          const ending = child(el, 'ending')
          if (ending?.attrs.type === 'start') pendingEnding = Number(ending.attrs.number?.split(/[,\s]/)[0]) || undefined
          break
        }
      }
      length = Math.max(length, cursor)
    }

    for (const w of words) {
      const directive = normalizeDirective(w)
      if (directive) bar.directive = directive
      else comments.push(w)
    }
    if (comments.length) bar.comment = comments.join(' · ')
    if (pendingEnding !== undefined) {
      bar.ending = pendingEnding
      pendingEnding = undefined
    }
    if (lyric.trim()) bar.lyrics = lyric.trim()

    const meter = time ?? [4, 4]
    const barBeats = beatsPerBar(meter)
    const total = Math.max(length, Math.round(barBeats * divisions))
    bar.chords = chordsOf(harmonies, total, barBeats, prevSymbol)
    if (bar.chords.length) prevSymbol = bar.chords[bar.chords.length - 1].symbol
    bars.push(bar)
  }

  if (!bars.some((b) => b.chords.length)) throw new Error('No chord symbols found in this MusicXML file.')
  // Rows: the score's own line breaks, or four bars to a line
  if (!bars.some((b) => b.rowStart)) bars.forEach((b, i) => i % 4 === 0 && (b.rowStart = true))
  bars[0].rowStart = true
  const last = bars[bars.length - 1]
  if (!last.repeatEnd && !last.barline) last.barline = 'final'

  const chartTime = firstTime ?? [4, 4]
  return {
    format: 'openstand-chart',
    version: 1,
    title,
    ...(composer ? { composer } : {}),
    style: mapStyle('', chartTime),
    key: key?.key ?? 0,
    ...(key?.minor ? { minor: true } : {}),
    bpm: bpm ? Math.max(20, Math.min(400, Math.round(bpm))) : 120,
    time: chartTime,
    bars,
  }
}

// Chords of one bar from the harmony positions: each lasts until the next one; a bar that starts
// before its first chord keeps the previous chord sounding; beats scale to the written meter
function chordsOf(harmonies: Harmony[], total: number, barBeats: number, prev: string | null): BarChord[] {
  if (harmonies.length === 0) return []
  const sorted = [...harmonies].sort((a, b) => a.at - b.at)
  const points = sorted[0].at > 0 ? [{ at: 0, symbol: prev }, ...sorted] : sorted
  const chords: BarChord[] = []
  points.forEach((p, i) => {
    const end = i + 1 < points.length ? points[i + 1].at : total
    const len = Math.max(0, Math.min(end, total) - p.at)
    if (len <= 0) return
    chords.push({ symbol: p.symbol, beats: (len / total) * barBeats })
  })
  // Round to a sixteenth so sums stay exact
  const rounded = chords.map((c) => ({ ...c, beats: Math.round(c.beats * 4) / 4 }))
  const diff = barBeats - rounded.reduce((n, c) => n + c.beats, 0)
  if (rounded.length) rounded[rounded.length - 1].beats += diff
  return rounded.filter((c) => c.beats > 0)
}
