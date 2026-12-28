// Typing chords: what a player types ("Dm7 G7", "Cmaj7", "Bø", "F#dim7") becomes the
// chart's own notation (D-7 G7, C^7, Bh7, F#o7), which is also iReal Pro's notation.

import { beatsPerBar, evenSplit, type BarChord, type TimeSignature } from './chart'
import { parseChord } from './chords'

const ROOT_RE = /^([A-Ga-g])([b#♭♯]?)(.*)$/

// Quality spellings, tried in order at the start of the suffix
const QUALITY: [RegExp, string][] = [
  [/^(m7b5|-7b5|min7b5|mi7b5)/, 'h7'],
  [/^[hø]/, 'h'],
  [/^(mM|-M)(?=7|9|$)/, '-^'],
  [/^(mmaj|m\(maj\)|-maj|-Δ|minmaj|(?:m|-)\^)/i, '-^'],
  [/^(dim\(?maj7?\)?|omaj7?|dimΔ|°Δ|o\^|°\^)/i, 'o^'],
  [/^(aug\(?maj7?\)?|augΔ|\+maj7?|\+Δ|\+\^)/i, '+^'],
  [/^(maj|Maj|MA|M(?=7|9|13|$)|Δ|\^)/, '^'],
  [/^(min|mi|m|-)/, '-'],
  [/^(dim|°|o)/, 'o'],
  [/^(aug|\+)/, '+'],
]

// One chord in chart notation, or null if it can't be read
export function toChartSymbol(input: string): string | null {
  const [main, bassRaw, extra] = input.trim().replace('6/9', '69').split('/')
  if (extra !== undefined) return null
  const plain = main
    .replace(/[∆△]/g, 'Δ')
    .replace(/[−–]/g, '-')
    .replace(/(\d)-(?=5|9|13)/g, '$1b') // C7-9, Cm7-5
  const m = ROOT_RE.exec(plain)
  if (!m) return null
  const root = m[1].toUpperCase() + m[2].replace('♭', 'b').replace('♯', '#')
  let rest = m[3].replace(/♭/g, 'b').replace(/♯/g, '#').replace(/[()]/g, '')
  let quality = ''
  for (const [re, out] of QUALITY) {
    const q = re.exec(rest)
    if (q) {
      quality = out
      rest = rest.slice(q[0].length)
      break
    }
  }
  // h7 already carries its seventh; a bare Δ means major seventh
  if (quality === 'h7') rest = rest.replace(/^7/, '')
  if (['^', '-^', 'o^', '+^'].includes(quality) && rest === '' && !m[3].endsWith('^')) rest = '7'
  rest = rest.replace(/sus4/g, 'sus').replace(/^add2$/, 'add9')
  if (!/^(\d|b|#|\+|sus|add|alt)*$/.test(rest)) return null

  let bass = ''
  if (bassRaw !== undefined) {
    const b = /^([A-Ga-g])([b#♭♯]?)$/.exec(bassRaw.trim())
    if (!b) return null
    bass = '/' + b[1].toUpperCase() + b[2].replace('♭', 'b').replace('♯', '#')
  }
  const symbol = root + quality + rest + bass
  return parseChord(symbol) ? symbol : null
}

/** `unread` are chords kept as they were typed, though no one can play them. */
export type BarInput = { ok: true; chords: BarChord[]; unread?: string[] } | { ok: false; error: string }

// A bar typed as text: "D-7 G7", "C^7", "NC", "Eb:3 D7:1" (beats after a colon), "Eb / / D7" (a slash holds
// the chord for another beat), "~G7" (a small, passing chord), "" (hold the chord)
export function parseBarInput(text: string, time: TimeSignature, keepUnread = false): BarInput {
  const tokens = text.trim().split(/[\s,|]+/).filter(Boolean)
  if (tokens.every((token) => token === '/')) return { ok: true, chords: [] }
  if (tokens.includes('/')) return parseSlashes(tokens, time, keepUnread)
  const barBeats = beatsPerBar(time)
  const entries: Omit<BarChord, 'beats'>[] = []
  const given: (number | null)[] = []
  const unread: string[] = []
  for (const token of tokens) {
    const [written, beatsRaw] = token.split(':')
    const small = written.startsWith('~')
    let name = small ? written.slice(1) : written
    // Am /G /F#: the chord before it stays, over a new bass note
    if (/^\/[A-G][b#♭♯]?$/.test(name)) {
      const before = entries[entries.length - 1]?.symbol
      if (!before) return { ok: false, error: `Write a chord before "${name}"` }
      name = before.replace(/\/[A-G][b#]?$/, '') + name
    }
    let symbol: string | null
    let alt: string | undefined
    if (/^(n\.?c\.?|nc)$/i.test(name)) symbol = null
    else {
      const altMatch = /^(.+?)\(([^()]*)\)$/.exec(name)
      const whole = altMatch && !altMatch[2].trim() ? null : toChartSymbol(name)
      if (whole) symbol = whole
      else {
        const [main, above] = altMatch?.[2].trim() ? [altMatch[1], altMatch[2]] : [name, undefined]
        const [mainRead, aboveRead] = [toChartSymbol(main), above === undefined ? undefined : toChartSymbol(above)]
        const bad = !mainRead || (altMatch && !above) ? main : aboveRead === null ? above : undefined
        if (bad !== undefined) {
          if (!keepUnread) return { ok: false, error: `Can't read "${bad}"` }
          unread.push(bad)
          symbol = name
        } else {
          symbol = mainRead
          alt = aboveRead ?? undefined
        }
      }
    }
    const beats = beatsRaw === undefined ? null : Number(beatsRaw)
    if (beats !== null && !(beats > 0)) return { ok: false, error: `"${token}": beats must be a number` }
    entries.push({ symbol, ...(alt !== undefined ? { alt } : {}), ...(small && symbol !== null ? { small: true as const } : {}) })
    given.push(beats)
  }
  if (entries.length > barBeats * 4) return { ok: false, error: `Too many chords for one bar` }

  let beats: number[]
  if (given.every((b) => b === null)) beats = evenSplit(entries.length, time)
  else {
    // Chords without a length share what is left of the bar
    const fixed = given.reduce<number>((sum, b) => sum + (b ?? 0), 0)
    const open = given.filter((b) => b === null).length
    const share = open ? (barBeats - fixed) / open : 0
    beats = given.map((b) => b ?? share)
    const total = beats.reduce((a, b) => a + b, 0)
    if (beats.some((b) => b <= 0) || Math.abs(total - barBeats) > 0.01)
      return { ok: false, error: `Beats add up to ${total}, the bar has ${barBeats}` }
  }
  return {
    ok: true,
    chords: entries.map((entry, i) => ({ ...entry, beats: beats[i] })),
    ...(unread.length ? { unread } : {}),
  }
}

// Each chord and each slash is one beat, or an even part of the bar where the count is another
function parseSlashes(tokens: string[], time: TimeSignature, keepUnread: boolean): BarInput {
  if (tokens[0] === '/') return { ok: false, error: 'Write the chord before the slash' }
  if (tokens.some((token) => token.includes(':'))) return { ok: false, error: 'Use slashes or beats after a colon, not both' }
  const slots: number[] = []
  for (const token of tokens) {
    if (token === '/') slots[slots.length - 1]++
    else slots.push(1)
  }
  const beat = beatsPerBar(time) / tokens.length
  return parseBarInput(
    tokens
      .filter((token) => token !== '/')
      .map((token, i) => `${token}:${slots[i] * beat}`)
      .join(' '),
    time,
    keepUnread,
  )
}

// A chord as a player would type it: Cmaj7, Dm7 and Bø7 rather than C^7, D-7 and Bh7
export const typed = (symbol: string) => symbol.replace(/\^(?=\d)/, 'maj').replace(/^([A-G][b#]?)h/, '$1ø').replace(/^([A-G][b#]?)-/, '$1m')

// The text shown for a bar; lengths are written only when they differ from an even split
export function barToInput(chords: BarChord[], time: TimeSignature): string {
  const even = evenSplit(chords.length, time)
  const uneven = chords.some((c, i) => Math.abs(c.beats - even[i]) > 1e-6)
  return chords
    .map((c) => {
      const base = c.symbol === null ? 'NC' : (c.small ? '~' : '') + (c.alt ? `${typed(c.symbol)}(${typed(c.alt)})` : typed(c.symbol))
      return base + (uneven ? `:${Math.round(c.beats * 1000) / 1000}` : '')
    })
    .join(' ')
}
