import { chordTones, type Chord } from '../music/chords'
import { aksakBass } from '../styles/aksak'
import type { BassNote, BassPart, StyleFamily } from '../styles/types'
import { chance, humanize, place, rand, toTicks, type NoteEvent } from './events'
import { patternFor } from './meter'
import type { Slot } from './timeline'

const CHANNEL = 0
// Yazılan bas için tavan: en yüksek kökün bir oktav üstü de sığsın
// The ceiling for a written bass: room for the octave above the highest root
const DRAWN_HIGH = 57
const DEFAULT_RANGE: [number, number] = [28, 55] // E1 – G3

// Register limits and nearest-note helpers
class Register {
  readonly low: number
  readonly high: number
  readonly center: number

  constructor([low, high]: [number, number]) {
    this.low = low
    this.high = high
    this.center = low + (high - low) * 0.45
  }

  // The note of the given pitch class closest to the reference, within the register
  nearest(pc: number, ref: number): number {
    let best = -1
    for (let n = this.low; n <= this.high; n++) {
      if (n % 12 === pc && (best < 0 || Math.abs(n - ref) < Math.abs(best - ref))) best = n
    }
    return best
  }

  // Reference for a chord's first note: near the previous note, pulled slightly toward the center
  anchor(prev: number): number {
    return prev * 0.6 + this.center * 0.4
  }

  // Reference for the root of a pattern: down where a bass sits, whatever octave the last pattern ended in
  floor(prevRoot: number): number {
    return prevRoot * 0.4 + (this.low + 8) * 0.6
  }

  contains(n: number): boolean {
    return n >= this.low && n <= this.high
  }
}

// Approach note into the next chord: chromatic, diatonic step, or its fifth
function approachNote(reg: Register, target: number, prev: number, nextFifth: number): number {
  const fromBelow = prev < target
  let note: number
  if (chance(0.55)) note = fromBelow ? target - 1 : target + 1
  else if (chance(0.6)) note = fromBelow ? target - 2 : target + 2
  else note = nextFifth
  if (reg.contains(note) && note !== prev) return note
  const other = fromBelow ? target + 1 : target - 1
  return reg.contains(other) ? other : nextFifth
}

// Inner beats of a chord: chord tones moving toward the target
function passingNote(reg: Register, slot: Slot, prev: number, target: number): number {
  const tones = [...chordTones(slot.chord), 2].map((i) => (slot.chord.root + i) % 12)
  let direction = Math.sign(target - prev) || (chance(0.5) ? 1 : -1)
  if (prev > reg.high - 5) direction = -1
  if (prev < reg.low + 5) direction = 1
  const candidates: number[] = []
  for (let n = reg.low; n <= reg.high; n++) {
    if (n !== prev && tones.includes(n % 12) && Math.abs(n - prev) <= 7) candidates.push(n)
  }
  if (candidates.length === 0) return prev
  const ideal = prev + direction * 3
  candidates.sort((a, b) => Math.abs(a - ideal) + rand(0, 2) - (Math.abs(b - ideal) + rand(0, 2)))
  return candidates[0]
}

function endingNote(reg: Register, slot: Slot): NoteEvent {
  return {
    tick: toTicks(slot.start),
    channel: CHANNEL,
    note: reg.nearest(slot.chord.root, reg.low + 8),
    velocity: 100,
    duration: toTicks(slot.beats - 0.5),
  }
}

// Rule-based walking bass for one chord slot, continuing from `prev`
function walkSlot(slot: Slot, next: Chord, prev: number, reg: Register, events: NoteEvent[], swing: number, touch: { swell: number }): number {
  let repeated = false
  for (let b = 0; b < slot.beats; b++) {
    let note: number
    if (b === 0) {
      note = reg.nearest(slot.chord.bass, reg.anchor(prev))
    } else {
      const target = reg.nearest(next.bass, reg.anchor(prev))
      if (b === slot.beats - 1) {
        note = approachNote(reg, target, prev, reg.nearest((next.root + 7) % 12, prev))
      } else {
        // Now and then the line leans on a note and plays it twice
        repeated = b > 1 && !repeated && chance(0.12)
        note = repeated ? prev : passingNote(reg, slot, prev, target)
      }
    }

    // The line breathes: a slow swell over a few bars, no two notes the same, an off beat half swallowed
    touch.swell = touch.swell * 0.93 + rand(-3, 3)
    const accent = b === 0 ? 5 : b === 2 ? 1 : 0
    const ghost = b % 2 === 1 && chance(0.05)
    const velocity = ghost ? rand(60, 68) : Math.min(116, 87 + accent + touch.swell + rand(-13, 13))
    // Sometimes the last beat kicks into the next chord with a quiet repeat on the "and"
    const skip = b === slot.beats - 1 && slot.beats > 1 && chance(0.09)
    const tick = toTicks(slot.start + b)
    events.push(humanize({ tick, channel: CHANNEL, note, velocity, duration: toTicks(skip ? 0.5 : rand(0.86, 0.96)) }, b === 0 ? 3 : 9, 0))
    if (skip) events.push(humanize({ tick: tick + toTicks(swing), channel: CHANNEL, note, velocity: velocity * 0.72, duration: toTicks(0.28) }, 4, 3))
    prev = note
  }
  return prev
}

// Resolves a pattern degree to a real note, relative to the chord's bass note
function resolveTone(reg: Register, note: BassNote, root: number, chord: Chord, next: Chord): number {
  const fifth = chordTones(chord)[2]
  const fit = (n: number) => (reg.contains(n) ? n : n + 12 <= reg.high ? n + 12 : n - 12)
  switch (note.tone) {
    case 'R':
      return root
    case '8':
      return root + 12 <= reg.high ? root + 12 : root
    case '3':
      return fit(root + chordTones(chord)[1])
    case '5':
      return fit(root + fifth)
    case '6':
      return fit(root + 9)
    case '5-':
      return fit(root + fifth - 12)
    case '7':
      return fit(root + chordTones(chord)[3])
    case 'next':
      return reg.nearest(next.bass, root)
    case 'app': {
      const target = reg.nearest(next.bass, root)
      return fit(target + (target > root ? -1 : 1))
    }
  }
}

// Renders a pattern for one chord slot, updating `prev` for voice-leading continuity
function renderPattern(
  slot: Slot,
  next: Chord,
  prev: number,
  reg: Register,
  pattern: BassNote[],
  feel: number,
  events: NoteEvent[],
  family: StyleFamily,
  roots: { last: number },
  drawn = false,
): number {
  const root = reg.nearest(slot.chord.bass, reg.floor(roots.last))
  roots.last = root
  for (const [i, note] of pattern.entries()) {
    let n = resolveTone(reg, note, root, slot.chord, next)
    // From the upper octave the hand comes down to the nearer fifth, not to the one under the root
    const closer = n + Math.sign(prev - n) * 12
    if (!drawn && i && Math.abs(n - prev) > 12 && reg.contains(closer)) n = closer
    events.push(
      humanize(
        {
          tick: toTicks(slot.start + place(note.at, feel)),
          channel: CHANNEL,
          note: n,
          velocity: (note.vel ?? (note.at === 0 ? 96 : 86)) + (family === 'jazz' ? rand(-9, 9) : 0),
          duration: toTicks(note.dur),
        },
        6,
        5,
      ),
    )
    prev = n
  }
  return prev
}

// Chords in a compound meter (6/8) are played from `compound`, the style's 6/8 patterns;
// `firstChorus` overrides normal slots during chorus 0 while keeping note continuity across transitions.
export function generateBass(
  slots: Slot[],
  part: BassPart,
  swing: number,
  compound: BassPart = part,
  family: StyleFamily = 'pop',
  firstChorus?: BassPart,
): NoteEvent[] {
  const reg = new Register(part.range ?? DEFAULT_RANGE)
  const events: NoteEvent[] = []
  let prev = reg.nearest(slots[0]?.chord.bass ?? 0, reg.center)
  const touch = { swell: 0 }
  const roots = { last: reg.low + 8 }

  slots.forEach((slot, i) => {
    const next = slots[i + 1]?.chord ?? slot.chord
    if (slot.measure === -1) {
      events.push(endingNote(reg, slot))
      return
    }
    if (slot.groups) {
      const pattern = aksakBass(slot.groups, family, slot.barOffset ?? 0, slot.beats)
      prev = renderPattern(slot, next, prev, reg, pattern, 0.5, events, family, roots)
      return
    }
    const activePart = slot.compound ? compound : slot.chorus === 0 && firstChorus ? firstChorus : part
    const drawn = activePart.mode === 'pattern' && !!activePart.asDrawn
    const [low, high] = activePart.range ?? DEFAULT_RANGE
    const activeReg = drawn ? new Register([low, Math.max(high, DRAWN_HIGH)]) : activePart.range ? new Register(activePart.range) : reg
    if (activePart.mode === 'walking') {
      prev = walkSlot(slot, next, prev, activeReg, events, swing, touch)
      return
    }
    // Without an exact match (e.g. 3 beats in a 4/4 style) the longest pattern is rearranged
    const pattern = patternFor(activePart.patterns, slot.beats, !!slot.compound, { at: 0, dur: 0.9, tone: 'R' })
    prev = renderPattern(slot, next, prev, activeReg, pattern, slot.compound ? 0.5 : swing, events, family, roots, drawn)
  })

  return events
}

export const BASS_CHANNEL = CHANNEL
