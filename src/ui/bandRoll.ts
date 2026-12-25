// What the band plays, written out for a piano roll that is read down the page: beats from the first
// bar, strokes of the chords with the chord each one belongs to, and the bass under them.

import { CHANNELS } from '../engine/arrange'
import { PPQ, type NoteEvent } from '../engine/events'
import type { Slot, Timeline } from '../engine/timeline'
import { chordTones, type Chord } from '../music/chords'
import { noteAbove } from '../music/intervalNames'

export interface RollNote {
  note: number
  at: number
  beats: number
}
export interface RollStroke {
  at: number
  notes: RollNote[] // low to high
  chord: Chord | null
}
export interface RollBar {
  at: number
  beats: number
  measure: number // -1 for the ending
  chorus: number
  chords: { at: number; chord: Chord }[]
}
export interface BandRoll {
  bars: RollBar[]
  strokes: RollStroke[]
  bass: RollNote[]
  beats: number
  from: number // the beat of the arrangement the first bar starts on
  range: [low: number, high: number] // of the chords
  bassLow: number
}

const TOGETHER = 0.12 // beats between the strings of one strum
const PUSH = 0.6 // a chord played this early belongs to the bar it leads to

const pcsOf = (chord: Chord) => new Set([...chordTones(chord).map((t) => (chord.root + t) % 12), chord.bass])

// The chord a stroke plays: the one written there, or the next when the stroke leads into it
function chordOf(slots: Slot[], index: number, at: number, notes: RollNote[]): Chord | null {
  const here = slots[index]
  if (!here) return null
  const next = slots[index + 1]
  if (!next || next.start - at > PUSH) return here.chord
  const fits = (chord: Chord) => {
    const pcs = pcsOf(chord)
    return notes.filter(({ note }) => pcs.has(note % 12)).length
  }
  return fits(next.chord) >= fits(here.chord) ? next.chord : here.chord
}

export function bandRoll(events: readonly NoteEvent[], timeline: Timeline): BandRoll {
  const from = timeline.countIn
  const noteOf = (e: NoteEvent): RollNote => ({ note: e.note, at: Math.max(0, e.tick / PPQ - from), beats: e.duration / PPQ })
  const part = (channel: number) => events.filter((e) => e.channel === channel).map(noteOf).sort((a, b) => a.at - b.at || a.note - b.note)
  const slots = timeline.slots

  const strokes: RollStroke[] = []
  let last = -Infinity
  for (const note of part(CHANNELS.comp)) {
    if (note.at - last > TOGETHER) strokes.push({ at: note.at, notes: [], chord: null })
    strokes[strokes.length - 1].notes.push(note)
    last = note.at
  }
  let index = 0
  for (const stroke of strokes) {
    while (index + 1 < slots.length && slots[index + 1].start - from <= stroke.at + 1e-6) index++
    stroke.notes.sort((a, b) => a.note - b.note)
    stroke.chord = chordOf(slots, index, stroke.at + from, stroke.notes)
  }

  const bars: RollBar[] = timeline.bars.map((b) => ({ at: b.start - from, beats: b.beats, measure: b.measure, chorus: b.chorus, chords: [] }))
  let bar = 0
  for (const { start, chord } of slots) {
    while (bar + 1 < bars.length && bars[bar + 1].at <= start - from + 1e-6) bar++
    bars[bar]?.chords.push({ at: start - from, chord })
  }

  const played = strokes.flatMap((s) => s.notes.map((n) => n.note))
  const bass = part(CHANNELS.bass)
  return {
    bars,
    strokes,
    bass,
    beats: bars.reduce((end, b) => Math.max(end, b.at + b.beats), 0),
    from,
    range: played.length ? played.reduce<[number, number]>(([lo, hi], n) => [Math.min(lo, n), Math.max(hi, n)], [127, 0]) : [48, 72],
    bassLow: bass.reduce((lo, n) => Math.min(lo, n.note), 127),
  }
}

/** The last of a list, sorted by `at`, that has started at a beat; -1 before the first. */
export function lastBy(list: readonly { at: number }[], beat: number): number {
  let lo = 0
  let hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (list[mid].at <= beat) lo = mid + 1
    else hi = mid
  }
  return lo - 1
}

const BLACK = new Set([1, 3, 6, 8, 10])
export const isBlack = (note: number): boolean => BLACK.has(((note % 12) + 12) % 12)

export interface RollKey {
  note: number
  black: boolean
  left: number // both in parts of the width
  width: number
}

/** The keys from one note to another, widened to whole white keys, with their places across the page. */
export function rollKeys(low: number, high: number): RollKey[] {
  const from = isBlack(low) ? low - 1 : low
  const to = isBlack(high) ? high + 1 : high
  const notes = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  const white = 1 / notes.filter((n) => !isBlack(n)).length
  let whites = 0
  return notes.map((note) => {
    if (isBlack(note)) return { note, black: true, left: whites * white - 0.3 * white, width: 0.6 * white }
    return { note, black: false, left: whites++ * white, width: white }
  })
}

const DEGREES = ['1', '♭9', '9', '♭3', '3', '11', '♭5', '5', '♭6', '6', '♭7', '7']

/** What a note is in a chord: 3, ♭7, 9 and so on. */
export function degreeIn(chord: Chord, note: number): string {
  const step = (((note - chord.root) % 12) + 12) % 12
  const tones = chordTones(chord).map((t) => t % 12)
  const [, third, fifth, seventh] = tones
  if (step === 3 && third === 4) return '♯9'
  if (step === 6 && fifth !== 6) return '♯11'
  if (step === 8) return fifth === 8 ? '♯5' : '♭13'
  if (step === 9) return seventh === 10 || seventh === 11 ? '13' : fifth === 6 && third === 3 ? '♭♭7' : '6'
  if (step === 5 && third === 5) return '4'
  if (step === 2 && third === 2) return '2'
  return DEGREES[step]
}

/** The name of a note by what it is in its chord: the third of E7 is G♯. */
export const nameIn = (chord: Chord, root: string, note: number): string =>
  noteAbove(root, note - chord.root + 120, (Number(degreeIn(chord, note).replace(/\D/g, '')) - 1) % 7)
    .replace('#', '♯')
    .replace(/b$/, '♭')
