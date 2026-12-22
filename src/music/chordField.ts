import { beatsPerBar, type TimeSignature } from './chart'
import { barToInput, parseBarInput } from './notation'

/** What to put in place of a part of the text, and where the cursor goes. */
export interface FieldEdit {
  from: number
  to: number
  text: string
  caret: number
}

const EDGE = /[\s,|{}]/

/** The chord the cursor is in or right behind; after a space, the one before it. */
export function chordAt(text: string, caret: number): [number, number] | null {
  let to = caret
  if (to === text.length || EDGE.test(text[to])) while (to > 0 && EDGE.test(text[to - 1])) to--
  let from = to
  while (from > 0 && !EDGE.test(text[from - 1])) from--
  while (to < text.length && !EDGE.test(text[to])) to++
  return /^~?[A-G]/i.test(text.slice(from, to)) ? [from, to] : null
}

/** Writes the chord at the cursor small, as a passing chord, or back at full size. */
export function toggleSmall(text: string, caret: number): FieldEdit | null {
  const at = chordAt(text, caret)
  if (!at) return null
  const chord = text.slice(...at)
  const next = chord.startsWith('~') ? chord.slice(1) : `~${chord}`
  return { from: at[0], to: at[1], text: next, caret: Math.max(at[0], caret + next.length - chord.length) }
}

/** Makes the chord at the cursor a beat longer or shorter; its neighbour gives or takes the beat. */
export function changeLength(text: string, caret: number, beats: 1 | -1, time: TimeSignature): FieldEdit | null {
  const at = chordAt(text, caret)
  const bar = parseBarInput(text, time)
  if (!at || !bar.ok || bar.chords.length < 2) return null
  const words = (s: string) => s.split(/[\s,|]+/).filter((w) => w && w !== '/')
  const i = words(text.slice(0, at[0])).length
  const other = i + 1 < bar.chords.length ? i + 1 : i - 1
  const lengths = bar.chords.map((c, n) => c.beats + (n === i ? beats : n === other ? -beats : 0))
  if (Math.min(lengths[i], lengths[other]) < 0.5 || Math.max(...lengths) >= beatsPerBar(time)) return null
  // The chords stay as they were typed; only the lengths behind them are new
  const written = barToInput(bar.chords.map((c, n) => ({ ...c, beats: lengths[n] })), time).split(' ')
  const chords = words(text).map((word, n) => [word.split(':')[0], ...written[n].split(':').slice(1)].join(':'))
  return { from: 0, to: text.length, text: chords.join(' '), caret: chords.slice(0, i + 1).join(' ').length }
}
