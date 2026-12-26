// Reader for iReal Pro share links (irealb:// and irealbook://).
//
// A link holds one or more songs separated by "===", followed by the playlist
// name. Each song is "title=composer=?=style=key=transpose=music=…=bpm=repeats".
// The music string of irealb:// links is lightly scrambled; once restored it is
// a sequence of 16-cell rows: chords, blank cells, barlines and markings.

import { readSection, SECTION_TEXT } from '../music/sections'
import { MAX_GAP, beatsPerBar, evenSplit, type BarChord, type Chart, type ChartBar, type TimeSignature } from '../music/chart'
import { parseChord } from '../music/chords'
import { getStyle } from '../styles'

export interface IrealPlaylist {
  name: string
  charts: Chart[]
}

export const MUSIC_PREFIX = '1r34LbKcu7'

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export function pitchClass(name: string): number | null {
  const base = NOTE_PC[name[0]?.toUpperCase()]
  if (base === undefined) return null
  const acc = name[1] === 'b' ? -1 : name[1] === '#' ? 1 : 0
  return (base + acc + 12) % 12
}

// iReal style names mapped to the closest OpenStand style
export function mapStyle(name: string, time: TimeSignature = [4, 4]): string {
  const s = name.toLowerCase()
  const inThree = beatsPerBar(time) === 3
  if (/partido/.test(s)) return 'partido-alto'
  if (/xote/.test(s)) return 'xote'
  if (/xaxado/.test(s)) return 'xaxado'
  if (/maracatu/.test(s)) return 'maracatu'
  if (/frevo/.test(s)) return 'frevo'
  if (/ijex[aá]|afox[eé]/.test(s)) return 'ijexa'
  if (/baião|baiao|forr[oó]/.test(s)) return 'baiao'
  if (/choro|maxixe/.test(s)) return 'choro'
  if (/samba|marchinha/.test(s)) return 'samba'
  // Bolero and tango keep their straight-eighth Latin/chamber styles even in 3/4 (like bossa and country) rather than switching to swung jazz-waltz.
  if (/bolero/.test(s)) return 'bolero'
  if (/tango|milonga/.test(s)) return 'tango'
  if (/bossa.*swing|swing.*bossa/.test(s)) return 'bossa-swing'
  if (/electric.*bossa|bossa.*electric/.test(s)) return 'electric-bossa'
  if (/latin.*swing|swing.*latin/.test(s)) return 'latin-swing'
  if (/bossa|chacarera|\bmpb\b/.test(s)) return 'bossa-nova'
  if (/cha.?cha|chachacha/.test(s)) return 'cha-cha'
  if (/bachata/.test(s)) return 'bachata'
  if (/merengue/.test(s)) return 'merengue'
  if (/cumbia|vallenato/.test(s)) return 'cumbia'
  if (/calypso|soca/.test(s)) return 'calypso'
  const clave = /3.?2/.test(s) ? '3-2' : '2-3'
  if (/rhumba|rumba.*blues|blues.*rumba/.test(s)) return 'rhumba-blues'
  if (/chicago/.test(s)) return 'chicago-shuffle'
  if (/texas/.test(s)) return 'texas-shuffle'
  if (/flat.?tire/.test(s)) return 'flat-tire'
  if (/jump.*blues|blues.*jump/.test(s)) return 'jump-blues'
  if (/guaguanc/.test(s) || (/rumba/.test(s) && !/flamenc/.test(s))) return 'guaguanco'
  if (/guajira/.test(s)) return 'guajira'
  if (/danz[oó]n/.test(s)) return 'danzon'
  if (/songo/.test(s)) return 'songo'
  if (/timba/.test(s)) return 'timba'
  if (/mambo/.test(s)) return 'mambo'
  if (/montuno|\bson\b/.test(s)) return `son-montuno-${clave}`
  if (/salsa/.test(s)) return `salsa-${clave}`
  if (/latin/.test(s) && !/afro|rumba|pop|rock/.test(s)) return 'latin-jazz'
  if (/afro|\bcha\b|rumba|latin/.test(s)) return 'afro-cuban'
  if (/fiddle|old.?time|\breel\b|\bjig\b|hornpipe|new.?grass/.test(s)) return 'bluegrass'
  if (/bluegrass/.test(s) && !/ballad|swing/.test(s)) return 'bluegrass'
  // Country ballads keep the slower sustain-pedal pop-rock feel and Western Swing stays a swing; 3/4 country and country waltzes use country's 3/4 boom-chick patterns.
  if (/country|folk|western|two.?step|train/.test(s) && !/ballad|swing/.test(s)) return 'country'
  if (/waltz/.test(s)) return 'jazz-waltz'
  if (/hip.?hop|\brap\b|\btrap\b|boom.?bap/.test(s)) return 'hip-hop'
  if (/gospel|hymn|spiritual/.test(s)) return 'gospel'
  if (/disco/.test(s)) return 'disco'
  if (/soul/.test(s) && !/ballad|jazz/.test(s)) return 'soul'
  if (/glam.*funk/.test(s)) return 'glam-funk'
  if (/virtual.*funk/.test(s)) return 'virtual-funk'
  if (/funk/.test(s)) return 'funk'
  if (/r'?n'?b|r&b/.test(s)) return 'rnb'
  if (/\bhouse\b/.test(s)) return 'house'
  if (/\bmo.?slo\b|slow blues|blues.?slow|12\/8 blues/.test(s)) return 'slow-blues'
  if (beatsPerBar(time) === 4 && /12\/8|rock.?12/.test(s)) return 'rock-12-8'
  if (/blue note|soul.?jazz|boogaloo/.test(s) && !inThree) return 'soul-jazz'
  if (/guitar trio/.test(s) && !inThree) return 'guitar-trio'
  if (/\bcats\b/.test(s) && !inThree) return 'cool-cats'
  if (/shuffle|blues|boogie|rock'?n'?roll/.test(s) && !/swing/.test(s)) return 'shuffle'
  if (/slow.?rock|(pop|rock|soul|country|folk).*ballad/.test(s)) return 'slow-rock'
  if (/ballad/.test(s) && !inThree && /even|straight/.test(s)) return 'ballad-even'
  if (/ballad/.test(s) && !inThree && /melodic/.test(s)) return 'ballad-melodic'
  if (/ballad/.test(s) && !inThree && /double/.test(s)) return 'ballad-double-time'
  if (/ballad/.test(s) && !/pop|rock|rnb|soul|country|folk|bluegrass/.test(s)) return inThree ? 'jazz-waltz' : 'ballad'
  if (/long.?notes/.test(s)) return 'long-notes'
  if (/up.?tempo|be.?bop|^fast$|fast (swing|jazz|bop)|double.?time.*swing/.test(s) && !inThree) return 'up-tempo-swing'
  if (/gypsy|manouche/.test(s)) return 'gypsy-jazz'
  if (/two.?four|2\/4\s*swing|swing\s*2\/4/.test(s)) return inThree ? 'jazz-waltz' : 'swing-two-four'
  if (/second.?line/.test(s)) return 'second-line'
  if (/even.?16/.test(s) && !/pop|rock/.test(s)) return 'even-16ths'
  if (/even.*open/.test(s) && !/pop|rock/.test(s)) return 'even-8ths-open'
  if (/even.?8|even.?eighth/.test(s) && !/pop|rock/.test(s)) return 'even-eighths'
  if (/dixie|\btrad\b|\bmarch\b/.test(s)) return inThree ? 'jazz-waltz' : 'trad-jazz'
  if (/new orleans/.test(s) && !inThree) return 'new-orleans-swing'
  if (/slow swing/.test(s) && !inThree) return 'slow-swing'
  if (/medium.?up|^up$|^up swing/.test(s) && !inThree) return 'medium-up-swing'
  if (/smooth|fusion|pop.?jazz|jazz.?pop/.test(s)) return 'smooth-jazz'
  if (/swing|bop|jazz|trad|new orleans/.test(s)) return inThree ? 'jazz-waltz' : 'medium-swing'
  if (/\bska\b/.test(s)) return 'ska'
  if (/reggae/.test(s)) return 'reggae'
  if (/\brock\b/.test(s) && !/pop|folk|soft/.test(s)) return 'rock'
  if (/pop|rock|even|country|folk|house|bluegrass|ballad/.test(s)) return 'pop-rock'
  return inThree ? 'jazz-waltz' : 'medium-swing'
}

// The irealb:// character scramble on 50-character blocks; the swap is its own inverse
export function swapBlocks(s: string): string {
  let out = ''
  while (s.length > 51) {
    const block = s.slice(0, 50).split('')
    s = s.slice(50)
    const swapped = block.slice()
    for (let i = 0; i < 5; i++) {
      swapped[49 - i] = block[i]
      swapped[i] = block[49 - i]
    }
    for (let i = 10; i < 24; i++) {
      swapped[49 - i] = block[i]
      swapped[i] = block[49 - i]
    }
    out += swapped.join('')
  }
  return out + s
}

export function unscramble(s: string): string {
  return swapBlocks(s).replace(/Kcl/g, '| x').replace(/LZ/g, ' |').replace(/XyQ/g, '   ')
}

// iReal chord notation is close to ours; only a few spellings differ
export function normalizeChord(symbol: string): string {
  return symbol
    .replace(/^([A-G][b#]?)-\^/, '$1-^') // minor-major stays as is
    .replace(/ø/g, 'h')
    .replace(/^([A-G][b#]?)\^$/, '$1^7')
}

// One cell of the bar being read
interface Cell {
  chord?: string | null // undefined = blank cell, null = N.C.
  alt?: string
  small?: boolean
}

interface PendingBar {
  cells: Cell[]
  marks: Omit<ChartBar, 'chords' | 'cells'>
  copyOf?: number // bar index whose chords this bar repeats
  openedByBracket?: boolean
}

const CHORD_RE = /^([A-GW][b#]?)((?:[-^+ohø0-9]|sus|add|alt|b(?=\d)|#(?=\d)|\/(?![A-G])|\d)*)(\/[A-G][b#]?)?/

export function parseMusic(music: string, time: TimeSignature): { bars: ChartBar[]; time: TimeSignature } {
  const bars: ChartBar[] = []
  const bracketBars = new Set<number>()
  const lateMarks = new Set<number>() // bars whose signs stand after blank cells
  let current: PendingBar = { cells: [], marks: {} }
  let firstTime: TimeSignature | null = null
  let barTime = time
  let lastChord: string | null = null
  let small = false
  let cellCount = 0 // cells used so far, for row layout
  let copyNextFrom: number | null = null
  let nextGap = 0 // space written inside a bar belongs to the row after it

  const closeBar = () => {
    const hasContent = current.cells.length > 0 || current.copyOf !== undefined
    if (!hasContent) return false
    const startCell = cellCount
    cellCount += Math.max(1, current.cells.length)
    let chords: BarChord[]
    if (current.copyOf !== undefined) {
      const copied = bars[current.copyOf]?.chords ?? []
      const targetBeats = beatsPerBar(barTime)
      const total = copied.reduce((sum, c) => sum + c.beats, 0)
      const split = copied.length > 0 && Math.abs(total - targetBeats) > 1e-6 ? evenSplit(copied.length, barTime) : null
      chords = copied.map((c, i) => (split ? { ...c, beats: split[i] } : { ...c }))
    } else {
      chords = durations(current.cells, barTime)
    }
    if (current.openedByBracket) bracketBars.add(bars.length)
    bars.push({
      ...current.marks,
      chords,
      cells: Math.max(1, current.cells.length),
      rowStart: startCell % 16 === 0 || undefined,
    })
    current = { cells: [], marks: nextGap ? { gap: nextGap } : {} }
    nextGap = 0
    if (copyNextFrom !== null) {
      current.copyOf = copyNextFrom
      copyNextFrom = null
    }
    return true
  }

  // Markings that belong to the next bar are stored on `current` before any cell is added
  let s = music.replace(/\*(\w)([[{|])/g, '$2*$1') // a letter in front of a barline names the bar after it
  while (s.length > 0) {
    let m: RegExpExecArray | null
    if (/^(\*\w|[SQ]|T\d\d)/.test(s) && current.cells.length && current.copyOf === undefined && current.cells.every((c) => c.chord === undefined)) lateMarks.add(bars.length)

    if ((m = /^T(1[01])8/.exec(s))) {
      const t: TimeSignature = [Number(m[1]), 8]
      if (!firstTime && bars.length === 0) firstTime = t
      else current.marks.time = t
      barTime = t
      s = s.slice(4)
    } else if ((m = /^T(\d)(\d)/.exec(s))) {
      const t: TimeSignature = m[1] === '1' && m[2] === '2' ? [12, 8] : [Number(m[1]), Number(m[2])]
      if (!firstTime && bars.length === 0) firstTime = t
      else current.marks.time = t
      barTime = t
      s = s.slice(3)
    } else if ((m = /^\*(\w)/.exec(s))) {
      current.marks.section = m[1]
      s = s.slice(2)
    } else if ((m = /^<([^>]*)>/.exec(s))) {
      const parts = m[1].replace(/^\*\d\d/, '').trim().split(/\s*,\s*/)
      // "Break, 3x" says two things at once
      const count = parts.length > 1 ? parts.find((part) => /^(\d+x|x\d+)$/i.test(part)) : undefined
      const text = (count ? parts.filter((part) => part !== count) : parts).join(', ')
      const section = m[1].startsWith(SECTION_TEXT) && text.length > 1 ? readSection(text) : undefined
      const times = /^(?:(\d+)x|x(\d+))$/i.exec(count ?? text)
      // Words stand over the cell that follows them; after the last bar there is none
      const more = /[A-GWxrnp ]/.test(s.slice(m[0].length))
      const target = current.cells.length || bars.length === 0 || more ? current.marks : bars[bars.length - 1]
      if (section) {
        target.section = section
      } else if (times) {
        // "3x" sits in the bar that closes the repeat; 2x is the default
        const n = Number(times[1] ?? times[2])
        if (n > 0 && n !== 2) target.repeatTimes = n
      }
      if (section || (times && !count)) {
        // said already
      } else if (/^(d\.[cs]\.|fine)/i.test(text)) {
        // One bar can both send the band back and be where it stops the next time
        target.directive = [target.directive, text].filter(Boolean).sort((a) => (/^d/i.test(a!) ? -1 : 1)).join(', ')
      } else if (text) {
        target.comment = target.comment ? `${target.comment} ${text}` : text
      }
      s = s.slice(m[0].length)
    } else if ((m = /^N(\d)/.exec(s))) {
      const n = Number(m[1])
      if (n > 0) current.marks.ending = n
      s = s.slice(2)
    } else if (s[0] === '{') {
      closeBar()
      current.marks.repeatStart = true
      s = s.slice(1)
    } else if (s[0] === '}') {
      // The repeat sign closes the bar in front of it
      const times = current.marks.repeatTimes
      closeBar()
      if (bars.length) bars[bars.length - 1].repeatEnd = true
      if (times && bars.length) {
        bars[bars.length - 1].repeatTimes = times
        delete current.marks.repeatTimes
      }
      s = s.slice(1)
    } else if (s[0] === '[' || s[0] === '|') {
      const openedByBracket = s[0] === '['
      closeBar()
      if (openedByBracket) current.openedByBracket = true
      s = s.slice(1)
    } else if (s[0] === ']' || s[0] === 'Z') {
      const kind = s[0] === 'Z' ? 'final' : 'double'
      closeBar()
      if (bars.length) bars[bars.length - 1].barline = kind
      s = s.slice(1)
    } else if (s[0] === 'x') {
      // Repeat the previous bar
      if (current.cells.every((c) => c.chord === undefined)) current.copyOf = bars.length - 1
      current.cells.push({})
      s = s.slice(1)
    } else if (s[0] === 'r') {
      // Repeat the previous two bars: this bar and the next copy them
      current.copyOf = bars.length - 2
      copyNextFrom = bars.length - 1
      current.cells.push({})
      s = s.slice(1)
    } else if (s[0] === 'S') {
      current.marks.segno = true
      s = s.slice(1)
    } else if (s[0] === 'Q') {
      current.marks.coda = true
      s = s.slice(1)
    } else if (s[0] === 'f') {
      current.marks.fermata = true
      s = s.slice(1)
    } else if (s[0] === 'U') {
      current.marks.end = true
      s = s.slice(1)
    } else if (s[0] === '(') {
      // Alternative chord shown small above the real one; attach to the preceding chord cell if valid
      const close = s.indexOf(')')
      if (close !== -1) {
        const inside = s.slice(1, close).trim()
        const last = current.cells.at(-1)
        const cm = inside ? CHORD_RE.exec(inside) : null
        if (last && typeof last.chord === 'string' && cm && cm[0].length === inside.length && !inside.startsWith('W')) {
          const normalized = normalizeChord(inside)
          if (parseChord(normalized)) last.alt = normalized
        }
      }
      s = s.slice(close === -1 ? 1 : close + 1)
    } else if (s[0] === 'n') {
      current.cells.push({ chord: null })
      s = s.slice(1)
    } else if (s[0] === 'p') {
      current.cells.push(small ? { chord: lastChord, small: true } : { chord: lastChord })
      s = s.slice(1)
    } else if (s[0] === ' ') {
      current.cells.push({})
      s = s.slice(1)
    } else if ((m = CHORD_RE.exec(s)) && m[0].length > 0) {
      let symbol = m[0]
      if (symbol.startsWith('W')) {
        // Invisible chord: the previous chord with a new bass note
        symbol = lastChord ? lastChord.split('/')[0] + (m[3] ?? '') : (m[3]?.slice(1) ?? 'C')
      } else {
        lastChord = symbol
      }
      current.cells.push(small ? { chord: normalizeChord(symbol), small: true } : { chord: normalizeChord(symbol) })
      s = s.slice(m[0].length)
    } else if (s[0] === 'Y') {
      if (current.cells.length || current.copyOf !== undefined) nextGap = Math.min(MAX_GAP, nextGap + 1)
      else current.marks.gap = Math.min(MAX_GAP, (current.marks.gap ?? 0) + 1)
      s = s.slice(1)
    } else if (s[0] === 's') {
      small = true
      s = s.slice(1)
    } else if (s[0] === 'l') {
      small = false
      s = s.slice(1)
    } else {
      // Commas and anything unknown carry no music
      s = s.slice(1)
    }
  }
  closeBar()

  return { bars: markSpacers(bars, bracketBars, lateMarks), time: firstTime ?? time }
}

// Blank cells after a closing barline or a jump are layout space, not bars of music
function markSpacers(bars: ChartBar[], bracketBars: Set<number>, lateMarks: Set<number>): ChartBar[] {
  const isBlank = (b: ChartBar) => b.chords.length === 0 && !b.section && !b.repeatStart && !b.ending && !b.coda && !b.segno
  // Words written in the room after a closing barline are about the bar they follow
  bars.forEach((bar, i) => {
    const prev = bars[i - 1]
    const next = bars[i + 1]
    const closed = prev && (prev.repeatEnd || prev.barline)
    // Signs at the far end of that room belong to the bar after it
    if (closed && next && !bar.chords.length && !bar.repeatStart && !bar.repeatEnd && !bar.ending && !bar.barline && (lateMarks.has(i) || bar.cells <= 1)) {
      for (const mark of ['section', 'coda', 'segno', 'time'] as const) {
        if (bar[mark] === undefined) continue
        if (next[mark] === undefined) Object.assign(next, { [mark]: bar[mark] })
        delete bar[mark]
      }
    }
    if (!closed || !isBlank(bar) || bar.repeatEnd || bar.barline || !(bar.directive || bar.comment)) return
    if (bar.directive && !prev.directive) {
      prev.directive = bar.directive
      delete bar.directive
    }
    if (bar.comment && !prev.comment && !bar.directive) {
      prev.comment = bar.comment
      delete bar.comment
    }
  })
  while (bars.length && isBlank(bars[bars.length - 1]) && !bars[bars.length - 1].repeatEnd && !(bars[bars.length - 1].comment && bars[bars.length - 1].barline)) {
    const last = bars.pop()!
    if (last.barline && bars.length) bars[bars.length - 1].barline = last.barline
  }
  return bars.map((bar, i) => {
    const prev = bars[i - 1]
    const next = bars[i + 1]
    const closes =
      prev &&
      (prev.barline === 'final' ||
        /^d\.[cs]\./i.test(prev.directive ?? '') ||
        (prev.repeatEnd && next?.ending !== undefined))
    const rowPad =
      i > 0 &&
      (bracketBars.has(i) || prev.repeatEnd || prev.barline === 'double') &&
      !bar.barline &&
      !bar.directive &&
      !bar.end &&
      !bar.time &&
      Boolean(!next || prev.repeatEnd || prev.barline || next.section || next.repeatStart || next.coda || next.segno)
    return isBlank(bar) && !bar.repeatEnd && (closes || rowPad) ? { ...bar, spacer: true } : bar
  })
}

// Chord lengths from their cell positions within the bar
export function durations(cells: Cell[], time: TimeSignature): BarChord[] {
  const barBeats = beatsPerBar(time)
  const positions = cells.flatMap((c, i) => (c.chord !== undefined ? [i] : []))
  if (positions.length === 0) return []
  const chords = positions.map((p) => cells[p].chord ?? null)
  const first = positions[0]
  const span = Math.max(cells.length - first, positions.length)

  // Two chords in a 4/4 bar are almost always 2+2, whatever the spacing
  const lengths = positions.map((p, i) => ((positions[i + 1] ?? first + span) - p) / span)
  let beats = lengths.map((l) => Math.max(1, Math.round(l * barBeats)))
  const sum = beats.reduce((a, b) => a + b, 0)
  if (sum !== barBeats) beats = evenSplit(chords.length, time)
  return positions.map((p, i) => {
    const symbol = cells[p].chord ?? null
    const alt = cells[p].alt
    const chord: BarChord = { symbol, beats: beats[i] }
    if (alt !== undefined) chord.alt = alt
    if (symbol !== null && cells[p].small) chord.small = true
    return chord
  })
}

function parseKey(raw: string): { key: number; minor: boolean } {
  const minor = raw.endsWith('-')
  return { key: pitchClass(raw) ?? 0, minor }
}

/** One tune of an irealb:// playlist, already URL-decoded. */
export function parseSong(raw: string): Chart | null {
  const parts = raw.split('=')
  // irealb://    title=composer=?=style=key=transpose=1r34LbKcu7<music>=style2=bpm=repeats
  // irealbook:// title=composer=style=key=n=<music>
  const musicIndex = parts.findIndex((p) => p.startsWith(MUSIC_PREFIX))
  const scrambled = musicIndex !== -1
  if (!scrambled && parts.length < 6) return null
  const [title, composerRaw] = parts
  const styleName = scrambled ? parts[3] : parts[2]
  const keyRaw = scrambled ? parts[4] : parts[3]
  const music = scrambled ? unscramble(parts[musicIndex].slice(MUSIC_PREFIX.length)) : parts[5]
  const bpm = scrambled ? Number(parts[musicIndex + 2]) || 0 : 0
  if (!music) return null

  // Composer names are stored "Last First"
  const words = composerRaw.trim().split(' ')
  const composer = words.length === 2 ? `${words[1]} ${words[0]}` : composerRaw.trim()

  const { bars, time } = parseMusic(music, [4, 4])
  if (bars.length === 0) return null
  const { key, minor } = parseKey(keyRaw)
  const style = mapStyle(styleName, time)

  return {
    format: 'openstand-chart',
    version: 1,
    title: title.trim() || 'Untitled',
    composer: composer && !/unknown/i.test(composer) ? composer : undefined,
    style,
    sourceStyle: styleName,
    key,
    minor: minor || undefined,
    bpm: bpm || defaultTempo(style),
    time,
    bars,
  }
}

function defaultTempo(style: string): number {
  return getStyle(style).tempo.default
}

// Text that was escaped, once or partly, or cut off in the middle of an escape
function unescapeLink(text: string): string {
  const whole = text.replace(/%[0-9a-f]?$/i, '').replace(/%(?![0-9a-f]{2})/gi, '%25')
  // A letter outside plain English takes two to four escapes; the last one may have lost some
  for (const end of [whole, whole.replace(/(?:%[89a-f][0-9a-f])+$/i, '')]) {
    try {
      return decodeURIComponent(end)
    } catch {
      // Try without the broken letter
    }
  }
  return text
}

// Accepts a bare link, text containing links, an iReal HTML playlist export, or an address with a link inside it
export function parseIrealLinks(input: string): IrealPlaylist[] {
  const text = input.replace(/&amp;/g, '&').replace(/irealb(?:ook)?%3A%2F%2F[^\s"'<>&#]+/gi, unescapeLink)
  // Titles have apostrophes (You'll Never Know); one that closes a quoted link is followed by a space or a sign
  const links = text.match(/(?<=')irealb(?:ook)?:\/\/[^\s"'<>]+|irealb(?:ook)?:\/\/(?:[^\s"'<>]|'(?=[\w%=,.!?()-]))+/g) ?? []
  return links.map((link) => {
    const body = unescapeLink(link.replace(/^irealb(?:ook)?:\/\//, ''))
    const parts = body.split('===')
    const name = parts.length > 1 ? (parts.pop() ?? '').trim() : ''
    const charts = parts.map(parseSong).filter((c): c is Chart => c !== null)
    return { name: name || (charts.length === 1 ? charts[0].title : 'Imported tunes'), charts }
  })
}

// Chords our parser can't read yet, for reporting
export function unknownChords(chart: Chart): string[] {
  const out = new Set<string>()
  for (const bar of chart.bars) {
    for (const c of bar.chords) if (c.symbol && !parseChord(c.symbol)) out.add(c.symbol)
  }
  return [...out]
}
