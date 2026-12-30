import { chordKey, chordTones, closeCompTones, closeVoicingTones, rootlessVoicings, type Chord } from '../music/chords'
import { guitarShapes } from '../music/fretboard'
import { aksakComp } from '../styles/aksak'
import type { CompHit, CompPart, StyleFamily } from '../styles/types'
import { NYLON, playsBossaGuitar, steadyGrips, steadyPart, type Grip } from './bossaGuitar'
import { catchAccents, type Accent } from './accents'
import { chance, clampVelocity, humanize, pick, place, rand, toTicks, type NoteEvent } from './events'
import { guideTones } from './guideTones'
import { patternFor } from './meter'
import { montunoVoices, nextLead } from './montuno'
import { isMontuno, planPhrases } from './phrases'
import { ring, Touch, voiceLine, type Stroke } from './pianist'
import type { CompingAmount, Slot } from './timeline'

const CHANNEL = 1
// Standard guitar tuning (E2 A2 D3 G3 B3 E4) in MIDI note numbers
const GUITAR_MIDI = [40, 45, 50, 55, 59, 64] as const

interface VoicingRange {
  lowest: number
  highestBottom: number
  highestTop: number
  home: number
}

function rangeFor(kind: CompPart['voicing'], lowest?: number): VoicingRange {
  if (lowest !== undefined) return { lowest, highestBottom: lowest + 14, highestTop: 88, home: lowest + 14 }
  if (kind === 'guitar') return { lowest: 40, highestBottom: 52, highestTop: 76, home: 56 }
  return { lowest: 48, highestBottom: 62, highestTop: 127, home: 62 }
}

// Playable 3-4 note guitar voicings as intervals above the root:
// fretboard shapes from guitarShapes plus 3-note jazz shell voicings (R-3-7 and R-7-3).
function guitarVoicingForms(chord: Chord): number[][] {
  const forms: number[][] = []
  const seen = new Set<string>()
  const push = (form: number[]) => {
    const key = form.join(',')
    if (seen.has(key)) return
    seen.add(key)
    forms.push(form)
  }

  for (const shape of guitarShapes(chord)) {
    const midi = shape.frets.flatMap((fret, s) => (fret === null ? [] : [GUITAR_MIDI[s] + fret]))
    const pcs = new Set<number>()
    const unique = midi
      .filter((n) => {
        const pc = n % 12
        if (pcs.has(pc)) return false
        pcs.add(pc)
        return true
      })
      .slice(0, 4)
    if (unique.length < 3) continue
    const offset = (((unique[0] - chord.root) % 12) + 12) % 12
    push(unique.map((n) => n - unique[0] + offset))
  }

  if (chord.bass === chord.root) {
    const [, third, fifth, seventh] = chordTones(chord)
    if (seventh < 12 && third !== fifth) {
      push([0, third, seventh])
      push([0, seventh, third + 12])
    }
  }

  if (!forms.length) push(closeVoicingTones(chord))
  return forms
}

// Voicing candidates as intervals above the root (A/B forms, inversions, or guitar shapes)
function voicingForms(chord: Chord, kind: CompPart['voicing']): number[][] {
  if (kind === 'rootless') return rootlessVoicings(chord)
  if (kind === 'guitar') return guitarVoicingForms(chord)
  const tones = closeCompTones(chord)
  return tones.map((_, r) => [...tones.slice(r), ...tones.slice(0, r).map((t) => t + 12)])
}

const average = (notes: number[]) => notes.reduce((a, b) => a + b, 0) / notes.length

// How far the notes of one voicing are from the nearest notes of another, on average
const leap = (from: number[], to: number[]) => from.reduce((sum, p) => sum + Math.min(...to.map((q) => Math.abs(p - q))), 0) / from.length

// Voice leading: each note moves as little as possible from the previous voicing, so common
// tones stay where they are and the top voice moves by step (the measure Impro-Visor and MMA
// use). A gentle pull keeps the voicings from drifting out of the middle of the instrument.
export function chooseVoicing(chord: Chord, kind: CompPart['voicing'], prev: number[], lowest?: number): number[] {
  const range = rangeFor(kind, lowest)
  let best: number[] = []
  let bestScore = Infinity
  for (const form of voicingForms(chord, kind)) {
    for (let octave = 2; octave <= 6; octave++) {
      const notes = form.map((i) => chord.root + i + octave * 12)
      if (notes[0] < range.lowest || notes[0] > range.highestBottom || notes[notes.length - 1] > range.highestTop) continue
      const drift = Math.abs(average(notes) - range.home)
      const score = prev.length
        ? leap(prev, notes) +
          leap(notes, prev) +
          0.5 * Math.abs(notes[notes.length - 1] - prev[prev.length - 1]) +
          0.1 * drift +
          rand(0, 0.6)
        : drift + rand(0, 1.5)
      if (score < bestScore) {
        bestScore = score
        best = notes
      }
    }
  }
  return best
}

// A pick crosses the strings one after another: down from the lowest on the beat, back up over the
// top strings between beats. The strings are damped together.
function strum(voicing: number[], duration: number, spread: number, up: boolean): { note: number; delay: number; duration: number; accent: number }[] {
  const strings = up ? [...voicing].reverse().slice(0, 3) : voicing
  const step = Math.min(up ? spread * 0.7 : spread, (duration * 0.4) / strings.length)
  return strings.map((note, i) => ({ note, delay: i * step, duration: duration - i * step, accent: up ? -3 * i : 0 }))
}

// The bar of a rhythm drawn in the style lab, and whether a chord lies within it
function drawnBar({ rhythms }: CompPart): { beats: number; options: CompHit[][] } | undefined {
  for (const beats of [4, 3] as const) {
    const options = rhythms[String(beats) as '3' | '4']
    if (options?.length) return { beats, options }
  }
}
function fitsDrawn(part: CompPart, slot: Slot): boolean {
  const bar = drawnBar(part)
  return !!bar && slot.start - (slot.barStart ?? slot.start) + slot.beats <= bar.beats + 1e-6
}

// Fewer hits: a strummed guitar keeps its beats and leaves out the strokes between them, a piano says
// each chord once and seldom more
function thinOut(hits: CompHit[], slot: Slot, strummed: boolean): CompHit[] {
  if (strummed) {
    const beats = hits.filter(([at]) => Number.isInteger(at))
    return beats.length ? beats : hits.slice(0, 1)
  }
  if (hits.length < 2) return hits
  const kept = pick(hits.slice(0, 2))
  const room = slot.beats - kept[0] - 0.1
  const longer: CompHit = [kept[0], Math.max(kept[1], Math.min(room, kept[1] * 1.6)), kept[2]]
  const answer = hits.at(-1)!
  return chance(0.2) && answer[0] - kept[0] >= 2 ? [longer, answer] : [longer]
}

// More hits: short, soft ones off the beat where the rhythm leaves a hole
function fillIn(hits: CompHit[], slot: Slot): CompHit[] {
  const out: CompHit[] = [...hits]
  for (let at = 0.5; at < slot.beats - 0.4; at += 1) {
    const free = out.every(([p]) => Math.abs(p - at) >= 0.95)
    if (free && chance(0.6)) out.push([at, 0.4])
  }
  out.sort((a, b) => a[0] - b[0])
  // A held chord gives way to the hit after it
  return out.map(([at, dur, vel], i) => [at, Math.min(dur, (out[i + 1]?.[0] ?? Infinity) - at), vel])
}

// The thumb and the fingers of a bossa guitar: always the same notes, on one and three and on the clave
function playGrip(events: NoteEvent[], { bass, fifth, fingers }: Grip, slot: Slot, hits: CompHit[], [low, high]: [number, number]): void {
  const inBar = slot.start - (slot.barStart ?? slot.start)
  const add = (at: number, note: number, dur: number, velocity: number) =>
    events.push(humanize({ tick: toTicks(slot.start + at), channel: CHANNEL, note, velocity, duration: toTicks(dur) }, 5, 3))
  for (let at = 0; at < slot.beats - 0.01; at++) {
    if (at && (inBar + at) % 2 !== 0) continue
    add(at, at && Math.round(at / 2) % 2 ? fifth : bass, Math.min(1.8, slot.beats - at - 0.05), low - 4)
  }
  const middle = (low + high) / 2
  for (const [at, dur] of hits) for (const note of fingers) add(at, note, dur, Number.isInteger(at) ? middle : middle + 4)
}

// Chords lasting 3 beats in a style written for 4 play beats 1, 2 and 4 of a 4-beat rhythm;
// chords in a compound meter (6/8) play `compound`, the style's 6/8 rhythms, with straight eighths.
export function generateComp(
  slots: Slot[],
  part: CompPart,
  swing: number,
  countIn: number,
  compound: CompPart = part,
  family: StyleFamily = 'pop',
  firstChorus?: CompPart,
  longChords = false,
  amount?: CompingAmount,
  guide = false, // only thirds and sevenths
  accents: Accent[] = [], // of the melody, for the piano to land on
  bpm = 120,
): NoteEvent[] {
  const events: NoteEvent[] = []
  let prev: number[] = []
  let lead: number | undefined // the top of a montuno
  let activeTwoBar: CompHit[] | null = null
  let drawn: { bar: number; hits: CompHit[] } | undefined // the rhythm of the bar, for its later chords
  const still = !longChords && !guide && !amount && playsBossaGuitar(part)
  const main = still ? steadyPart(part) : part
  const grips = still ? steadyGrips(slots) : undefined
  const partOf = (slot: Slot) => (slot.compound ? compound : slot.chorus === 0 && firstChorus ? firstChorus : main)
  const phrased = longChords ? undefined : planPhrases(slots, partOf)
  if (phrased && !still && !isMontuno(part)) catchAccents(phrased, accents, (slot) => partOf(slot).velocity[1])
  const played: { slot: Slot; hit: CompHit; velocity: number; feel: number; stroke: Stroke }[] = []
  // Jazz piano is voiced once all its strokes are known, as one line (see pianist.ts)
  const lined = (slot: Slot, p: CompPart) => family === 'jazz' && p.voicing === 'rootless' && !guide && !slot.groups && !slot.compound

  let heard = -Infinity // where the last chord was struck
  let end = 0
  const patience = Math.max(4, Math.min(9, bpm / 10)) * (amount === 'sparse' ? 1.5 : 1)

  slots.forEach((slot) => {
    const activePart = partOf(slot)
    const planned = phrased?.get(slot)
    const { rhythms, twoBar, anticipation = 0 } = activePart
    const feel = slot.groups || slot.compound ? 0.5 : swing
    const strummed = activePart.voicing === 'guitar' && activePart.program !== NYLON
    const line = slot.measure !== -1 && lined(slot, activePart)
    const voicing = line ? prev : guide ? guideTones(slot.chord, prev) : chooseVoicing(slot.chord, activePart.voicing, prev, activePart.lowest)
    prev = voicing

    if (slot.measure === -1) {
      // Final chord: one long hit, adding a low root in the left hand for piano styles
      const notes = guide || activePart.voicing === 'guitar' ? voicing : [slot.chord.root + 36, ...voicing]
      const step = strummed ? 0.06 : 0
      notes.forEach((note, i) => {
        events.push({ tick: toTicks(slot.start + i * step), channel: CHANNEL, note, velocity: activePart.velocity[1], duration: toTicks(slot.beats - 0.5 - i * step) })
      })
      return
    }

    let hits: CompHit[]
    if (longChords) {
      hits = [[0, slot.beats - 0.1]]
    } else if (planned) {
      activeTwoBar = null
      hits = planned
    } else if (slot.groups) {
      activeTwoBar = null
      hits = aksakComp(slot.groups, family, slot.barOffset ?? 0, slot.beats)
    } else if (twoBar?.length && !slot.compound && slot.beats === 4) {
      // Two-bar comping figures (0..8 beats): split across even/odd 4/4 bars on the timeline
      const barIndex = Math.max(0, Math.round((slot.start - countIn) / 4))
      const half = barIndex % 2
      if (half === 0 || !activeTwoBar) activeTwoBar = pick(twoBar)
      const offset = half * 4
      hits = activeTwoBar
        .filter(([at]) => at >= offset && at < offset + 4)
        .map(([at, dur, vel]): CompHit => [at - offset, dur, vel])
    } else if (activePart.asDrawn && !slot.compound && fitsDrawn(activePart, slot)) {
      activeTwoBar = null
      const bar = slot.barStart ?? slot.start
      if (drawn?.bar !== bar) drawn = { bar, hits: pick(drawnBar(activePart)!.options) }
      const from = slot.start - bar
      hits = drawn.hits
        .filter(([at]) => at >= from - 1e-6 && at < from + slot.beats - 1e-6)
        .map(([at, dur, vel]): CompHit => [at - from, Math.min(dur, slot.beats - (at - from)), vel])
    } else {
      activeTwoBar = null
      const timed = (rhythm: CompHit[][] | undefined) => rhythm?.map((hits) => hits.map(([at, dur, vel]) => ({ at, dur, vel })))
      const byLength = Object.fromEntries(Object.entries(rhythms).map(([length, options]) => [length, timed(options)]))
      hits = patternFor(byLength, slot.beats, !!slot.compound, { at: 0, dur: 0.6, vel: undefined }).map(
        ({ at, dur, vel }): CompHit => [at, dur, vel],
      )
    }
    const grip = planned && activePart === main ? grips?.get(chordKey(slot.chord)) : undefined
    if (grip) {
      playGrip(events, grip, slot, hits, activePart.velocity)
      return
    }
    const hands = !strummed && !guide && planned?.some((hit) => hit[3]) ? montunoVoices(slot.chord, (lead = nextLead(slot.chord, lead))) : undefined
    if (amount && !longChords && !hands) hits = (amount === 'sparse' ? thinOut : fillIn)(hits, slot, strummed)
    // A rest is part of comping, a long silence is not
    if (Math.abs(slot.start - end) > 0.01) heard = slot.start // the band was out
    end = slot.start + slot.beats
    const first = hits[0]?.[0] ?? Infinity
    if (planned && first > 1 && slot.start - heard > patience) hits = [[0, Math.min(3.6, slot.beats, first) - 0.1], ...hits]
    if (!hits.length) return
    heard = slot.start + hits[hits.length - 1][0]

    // Sometimes anticipate the chord by an eighth (not in grouped meters)
    if (!longChords && !planned && !slot.groups && hits[0][0] === 0 && slot.start > countIn && chance(anticipation)) {
      hits[0] = [-0.5, hits[0][1] + (1 - feel), hits[0][2]]
    }

    for (const [i, [at, written, vel, voice]] of hits.entries()) {
      // The phrases say where the chords fall; a stab rings as long as there is room for it
      const duration = planned && !strummed && !line && !hands ? ring(written, (hits[i + 1]?.[0] ?? slot.beats) - at, bpm) : written
      const velocity = vel ?? rand(activePart.velocity[0], activePart.velocity[1])
      if (line) {
        const start = slot.start + place(at, feel)
        played.push({ slot, hit: [at, duration], velocity, feel, stroke: { at: start, chord: slot.chord, phrase: Math.floor((slot.start - countIn) / 16) } })
        continue
      }
      if (strummed) {
        const stroke = humanize({ tick: toTicks(slot.start + place(at, feel)), channel: CHANNEL, note: 0, velocity, duration: 0 }, 6, 4)
        // In 6/8 and grouped meters the pulses fall between beats too; every stroke goes down
        const up = !Number.isInteger(at) && !slot.compound && !slot.groups
        for (const string of strum(voicing, duration, 0.03, up)) {
          events.push({
            ...stroke,
            tick: stroke.tick + toTicks(string.delay),
            note: string.note,
            velocity: Math.max(1, Math.min(127, stroke.velocity + string.accent)),
            duration: toTicks(string.duration),
          })
        }
        continue
      }
      for (const note of (voice && hands?.[voice]) || voicing) {
        events.push(
          humanize(
            {
              tick: toTicks(slot.start + place(at, feel)),
              channel: CHANNEL,
              note,
              velocity,
              duration: toTicks(duration),
            },
            6,
            4,
          ),
        )
      }
    }
  })

  const line = voiceLine(played.map((p) => p.stroke))
  const touch = new Touch()
  played.forEach(({ slot, hit: [at, written], velocity, stroke }, i) => {
    const before = played[i - 1]
    if (!before || before.stroke.phrase !== stroke.phrase) touch.newPhrase()
    const next = played[i + 1]?.stroke.at ?? Infinity
    const length = longChords ? written : ring(written, Math.min(next, slot.start + slot.beats) - stroke.at, bpm)
    const tick = toTicks(stroke.at) + touch.late(!Number.isInteger(at))
    const lean = velocity + touch.lean(length, before?.slot === slot)
    line[i].forEach((note, voice) => {
      const melody = voice === line[i].length - 1
      const roll = voice && Math.round(rand(0, 3)) // the fingers never land quite together
      events.push({
        tick: tick + roll,
        channel: CHANNEL,
        note,
        velocity: clampVelocity(lean + (melody ? 5 : voice ? -3 : 0)),
        duration: Math.max(1, toTicks(length) - roll),
      })
    })
  })

  return events.sort((a, b) => a.tick - b.tick)
}

// Piano pedal for legato styles: lifted as each new chord sounds and pressed again just after,
// so every chord rings into the next instead of stopping short (syncopated pedalling)
export function pedalChanges(events: NoteEvent[], slots: Slot[]): { tick: number; value: number }[] {
  const onsets = events.map((e) => e.tick).sort((a, b) => a - b)
  const out: { tick: number; value: number }[] = []
  for (const slot of slots) {
    // The chord's first sound, which may be an anticipation an eighth early
    const from = toTicks(slot.start - 0.6)
    const first = onsets.find((t) => t >= from && t < toTicks(slot.start + slot.beats))
    if (first === undefined) continue
    out.push({ tick: Math.max(0, first - 1), value: 0 }, { tick: first + toTicks(0.12), value: 127 })
  }
  // Let go at the very end
  const last = Math.max(0, ...events.map((e) => e.tick + e.duration))
  out.push({ tick: last, value: 0 })
  return out
}
