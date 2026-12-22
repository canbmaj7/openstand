// The written melody of a chart: where notes sit on the staff, how they are spelled in any key,
// and how a bar divides into notes, rests, beams and triplets.

import type { Chart, ChartBar, MelodyNote } from './chart'

// Key signatures by major key: C, Db, D… (flats negative)
const KEY_FIFTHS = [0, -5, 2, -3, 4, -1, -6, 1, -4, 3, -2, 5]
const mod = (n: number, m: number) => ((n % m) + m) % m

/** Sharps (or flats, negative) in the key signature. */
export const keySignatureOf = (keyPc: number, minor = false): number => KEY_FIFTHS[mod(keyPc + (minor ? 3 : 0), 12)]

/** A melody goes to a new key the short way, at most a tritone down. */
export const melodyShift = (semitones: number): number => mod(semitones + 6, 12) - 6

// Letters along the line of fifths from F: F C G D A E B
const LETTERS = [3, 0, 4, 1, 5, 2, 6]
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11]

export interface Spelled {
  step: number // staff position in letters: C4 = 28, D4 = 29…
  letter: number // C = 0 … B = 6
  alter: number // -1 flat, 1 sharp…
}

export function spellNote(pitch: number, fifths: number): Spelled {
  const letter = LETTERS[mod(fifths + 1, 7)]
  const alter = Math.floor((fifths + 1) / 7)
  const octave = Math.floor((pitch - alter - LETTER_PC[letter]) / 12 + 0.5) - 1
  return { step: octave * 7 + letter, letter, alter }
}

export function transposeMelody(notes: readonly MelodyNote[], semitones: number, from: number, to: number): MelodyNote[] {
  const shift = melodyShift(semitones)
  return notes.map((n) => {
    let fifths = n.fifths + to - from
    // No double sharps or flats that the original did not have
    if (Math.abs(spellNote(60, fifths).alter) > 1 && Math.abs(spellNote(60, n.fifths).alter) < 2) fifths += fifths > 0 ? -12 : 12
    return { ...n, pitch: n.pitch + shift, fifths }
  })
}

/** The bar's melody in the key shown, for a chart moved by `semitones`. */
export function shownMelody(chart: Chart, bar: ChartBar, semitones: number): MelodyNote[] {
  if (!bar.melody) return []
  if (mod(semitones, 12) === 0) return bar.melody
  const minor = Boolean(chart.minor)
  return transposeMelody(bar.melody, semitones, keySignatureOf(chart.key, minor), keySignatureOf(chart.key + semitones, minor))
}

export const hasMelody = (chart: Chart): boolean => chart.bars.some((b) => !b.spacer && b.melody?.length)

export interface NoteValue {
  base: 4 | 2 | 1 | 0.5 | 0.25 | 0.125
  dots: 0 | 1
  triplet: boolean
}

const BASES = [4, 2, 1, 0.5, 0.25, 0.125] as const
const near = (a: number, b: number) => Math.abs(a - b) < 0.02

/** The note value for a length in quarter notes; undefined when it takes more than one. */
export function noteValue(beats: number): NoteValue | undefined {
  for (const base of BASES) {
    if (near(beats, base)) return { base, dots: 0, triplet: false }
    if (near(beats, base * 1.5)) return { base, dots: 1, triplet: false }
  }
  for (const base of BASES) if (near(beats, (base * 2) / 3)) return { base, dots: 0, triplet: true }
  return undefined
}

export interface StaffItem {
  at: number
  beats: number
  value: NoteValue
  note?: MelodyNote // missing: a rest
  tied?: boolean // continues the item before it
}

// Splits a stretch into written values, breaking at the beats
function split(at: number, beats: number): { at: number; beats: number; value: NoteValue }[] {
  const out: { at: number; beats: number; value: NoteValue }[] = []
  let from = at
  let left = beats
  while (left > 0.03) {
    const intoBeat = from - Math.floor(from + 0.02)
    const toBeat = intoBeat > 0.02 ? 1 - intoBeat : left
    const options = [left, toBeat, ...BASES.filter((b) => intoBeat < 0.02 && (b <= 1 || near(from % b, 0)))]
    const next = options.filter((b) => b <= left + 0.02 && b <= toBeat + 0.02 && noteValue(b)).sort((a, b) => b - a)[0]
    if (!next) break
    out.push({ at: from, beats: next, value: noteValue(next)! })
    from += next
    left -= next
  }
  return out
}

/** Notes and rests of a bar, in order. Notes outside the bar are left out, overlaps are cut short. */
export function staffItems(notes: readonly MelodyNote[], barBeats: number): StaffItem[] {
  const out: StaffItem[] = []
  const sorted = notes.filter((n) => n.at >= 0 && n.at < barBeats - 0.02).sort((a, b) => a.at - b.at)
  let cursor = 0
  sorted.forEach((note, i) => {
    if (note.at < cursor - 0.02) return
    if (note.at > cursor + 0.02) out.push(...split(cursor, note.at - cursor))
    const end = Math.min(note.at + note.beats, sorted[i + 1]?.at ?? barBeats, barBeats)
    const whole = noteValue(end - note.at)
    const parts = whole ? [{ at: note.at, beats: end - note.at, value: whole }] : split(note.at, end - note.at)
    parts.forEach((p, j) => out.push({ ...p, note, tied: j > 0 || Boolean(note.tie) }))
    cursor = end
  })
  if (sorted.length && cursor < barBeats - 0.02) out.push(...split(cursor, barBeats - cursor))
  return out
}

/** Runs of notes shorter than a quarter that share a beam: within a beat, or a dotted beat in compound time. */
export function beamGroups(items: readonly StaffItem[], pulse: number): number[][] {
  const groups: number[][] = []
  let current: number[] = []
  let beat = -1
  const close = () => {
    if (current.length > 1) groups.push(current)
    current = []
  }
  items.forEach((item, i) => {
    const itsBeat = Math.floor((item.at + 0.02) / pulse)
    if (!item.note || item.value.base > 0.5) {
      close()
      return
    }
    if (itsBeat !== beat) close()
    beat = itsBeat
    current.push(i)
  })
  close()
  return groups
}

/** Runs of triplet values that together fill whole beats. */
export function tripletGroups(items: readonly StaffItem[]): number[][] {
  const groups: number[][] = []
  let current: number[] = []
  let sum = 0
  items.forEach((item, i) => {
    if (!item.value.triplet) {
      current = []
      sum = 0
      return
    }
    current.push(i)
    sum += item.beats
    if (near(sum, 0.5) || near(sum, 1) || near(sum, 2)) {
      if (current.length > 1) groups.push(current)
      current = []
      sum = 0
    }
  })
  return groups
}

// Order in which sharps and flats join the signature, as letters, and where they sit (letter steps)
const SHARPS = [38, 35, 39, 36, 33, 37, 34]
const FLATS = [34, 37, 33, 36, 32, 35, 31]

/** Staff positions of the key signature's accidentals. */
export const signatureSteps = (signature: number): number[] => (signature > 0 ? SHARPS.slice(0, signature) : FLATS.slice(0, -signature))

/** Which accidental each item shows, by the key signature and what came before in the bar. */
export function accidentals(items: readonly StaffItem[], signature: number): (number | null)[] {
  const inKey = new Map(signatureSteps(signature).map((s) => [mod(s, 7), Math.sign(signature)]))
  const inBar = new Map<number, number>()
  return items.map((item) => {
    if (!item.note) return null
    const { step, letter, alter } = spellNote(item.note.pitch, item.note.fifths)
    const before = inBar.get(step) ?? inKey.get(letter) ?? 0
    // A note tied over the barline keeps its accidental without showing it again
    if (item.tied || before === alter) return null
    inBar.set(step, alter)
    return alter
  })
}

// Staff lines in letter steps, and heights in staff spaces
export const TOP_LINE = 38 // F5
export const MIDDLE_LINE = 34
export const BOTTOM_LINE = 30 // E4

export interface StaffRange {
  above: number // spaces of room over the top line
  below: number // and under the bottom line
}

/** Room the whole tune needs, so that every bar's staff sits at the same height. */
export function staffRange(bars: readonly (readonly MelodyNote[])[]): StaffRange {
  let high = TOP_LINE
  let low = BOTTOM_LINE
  for (const bar of bars)
    for (const n of bar) {
      const { step } = spellNote(n.pitch, n.fifths)
      high = Math.max(high, step, step < MIDDLE_LINE ? step + 7 : 0)
      low = Math.min(low, step, step >= MIDDLE_LINE ? step - 7 : 99)
    }
  return { above: (high - TOP_LINE) / 2 + 1.2, below: (BOTTOM_LINE - low) / 2 + 0.8 }
}

export const staffHeight = (r: StaffRange) => r.above + 4 + r.below
/** Room for the clef and the key signature. */
export const staffLead = (signature: number) => 3.1 + Math.abs(signature) * 0.95
