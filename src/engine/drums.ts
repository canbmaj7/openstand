import { aksakDrums } from '../styles/aksak'
import { BRUSH_KIT, DRUM_NOTES, type DrumName } from '../styles/drums'
import type { DrumHit, DrumPart, Groove, StyleFamily } from '../styles/types'
import { chance, humanize, pick, place, toTicks, type NoteEvent } from './events'
import type { Fill } from './fills'
import { beatMap } from './meter'
import type { Bar, Click } from './timeline'

export const DRUM_CHANNEL = 9

// The hands leave these for a fill; the feet carry on
const HANDS = new Set<number>((['hhClosed', 'hhOpen', 'ride', 'rideBell', 'snare', 'snare2', 'sidestick', 'clap'] as const).map((d) => DRUM_NOTES[d]))

function render(hits: DrumHit[], start: number, swing: number, from = 0, to = Infinity): NoteEvent[] {
  const out: NoteEvent[] = []
  for (const [at, drum, vel, p = 1, dur = 0.25] of hits) {
    if (at < from || at >= to || !chance(p)) continue
    out.push(
      humanize(
        {
          tick: toTicks(start + place(at - from, swing)),
          channel: DRUM_CHANNEL,
          note: DRUM_NOTES[drum],
          velocity: vel,
          duration: toTicks(dur),
        },
        5,
        5,
      ),
    )
  }
  return out
}

/** The count-in, on the cross-stick in every style unless the player chose something else (a closed hi-hat is too quiet to count by). */
export function generateCountIn(clicks: Click[], sound: DrumName = 'sidestick'): NoteEvent[] {
  const velocity = { bar: 112, beat: 94, sub: 64 }
  return render(
    clicks.map(({ at, level }): DrumHit => [at, sound, velocity[level]]),
    0,
    0.5,
  )
}

const LOWEST_KEY_NOTE = 55 // G below middle C, where most voices find it

/** The count-in on the first note of the key, for singers: one note, louder on the first beat. */
export function countInOnKey(clicks: Click[], key: number): NoteEvent[] {
  const note = LOWEST_KEY_NOTE + ((((key - LOWEST_KEY_NOTE) % 12) + 12) % 12)
  const velocity = { bar: 104, beat: 86, sub: 60 }
  return clicks.map(({ at, level }) => ({ tick: toTicks(at), channel: DRUM_CHANNEL, note, velocity: velocity[level], duration: toTicks(level === 'sub' ? 0.3 : 0.7) }))
}

// Plays each bar by its position in the form: first bar, middle bars (two-bar grooves), last bar.
// Bars in a compound meter (6/8) play `compound`, the style's 6/8 grooves, with straight eighths.
// Bars with an odd/aksak grouping play `aksakDrums` for the style family with straight eighths.
export function generateDrums(
  bars: Bar[],
  part: DrumPart,
  swing: number,
  clicks: Click[],
  compound: DrumPart = part,
  family: StyleFamily = 'pop',
  firstChorus?: DrumPart,
  countInSound?: DrumName,
  fills: ReadonlyMap<Bar, Fill | 'own'> = new Map(),
  solos: ReadonlyMap<Bar, DrumHit[]> = new Map(),
  outHead?: Bar, // where the tune comes back after the solos
  sections: ReadonlySet<number> = new Set(), // written bars that open a section (none: every eighth bar)
): NoteEvent[] {
  const startsCompound = bars[0]?.compound ?? false
  const events = generateCountIn(clicks, countInSound)
  const played = (hits: DrumHit[], { kit }: DrumPart) => (kit === BRUSH_KIT ? hits : hits.filter(([, drum]) => drum !== 'brushSwirl'))
  let crashNext = 0 // how likely the coming bar opens with a crash
  let groove: Groove | null = null
  let grooveBar = 0
  let half = 0 // a run of bars of two beats plays the first and the second half of the groove's bar in turn
  // A straight beat is one part for a whole section: its groove, and which of the bass drum's extra strokes are in
  const keeps = family !== 'jazz' || swing <= 0.55
  let sectionStart = true
  let sinceStart = 0
  const settled = new Map<DrumHit, boolean>()
  const steady = (hits: DrumHit[]) =>
    !keeps
      ? hits
      : hits.flatMap((hit): DrumHit[] => {
          const [at, drum, vel, p = 1, dur] = hit
          if (drum !== 'kick' || p >= 1) return [hit]
          if (!settled.has(hit)) settled.set(hit, chance(p))
          return settled.get(hit) ? [[at, drum, vel, 1, dur]] : []
        })
  let wasCompound = startsCompound
  let wasFirstChorus = !!firstChorus && bars[0]?.chorus === 0 && bars[0]?.measure >= 0

  for (const [index, bar] of bars.entries()) {
    const isFirstChorus = !!firstChorus && bar.chorus === 0 && bar.measure >= 0
    const drums = bar.compound ? compound : isFirstChorus ? firstChorus : part
    const feel = bar.compound ? 0.5 : swing
    if (bar.measure === -1) {
      events.push(...render(drums.ending, bar.start, feel))
      continue
    }
    const solo = solos.get(bar)
    if (solo) {
      groove = null
      grooveBar = 0
      crashNext = 1 // the band comes back in together
      events.push(...render(solo, bar.start, 0.5, 0, bar.beats))
      continue
    }
    if (bar === outHead) crashNext = Math.max(crashNext, 0.85)
    // Where the drummer keeps the bass drum out of it, a fill and the crash after it do too
    const inKit = (hits: DrumHit[]) => played(steady(hits), drums)
    const kicks = drums.grooves.middle.some((g) => g.hits.some(([, drum]) => drum === 'kick'))
    const allowed = (hits: DrumHit[]) => (kicks ? hits : hits.filter(([, drum]) => drum !== 'kick'))
    if (crashNext && chance(crashNext)) events.push(...render(allowed([[0, 'crash', 78], [0, 'kick', 76]]), bar.start, feel))
    crashNext = 0
    if (bar.groups) {
      groove = null
      grooveBar = 0
      const hits = aksakDrums(bar.groups, family, { isFirst: bar.isFirst, isLast: bar.isLast })
      events.push(...render(hits, bar.start, 0.5, 0, bar.beats))
      continue
    }
    // A change of meter or chorus feel starts a fresh groove
    if (!!bar.compound !== wasCompound || isFirstChorus !== wasFirstChorus) {
      groove = null
      grooveBar = 0
      wasCompound = !!bar.compound
      wasFirstChorus = isFirstChorus
    }

    if (bar.isFirst || (sections.size ? sections.has(bar.measure) : sinceStart >= 8)) {
      sectionStart = true
      sinceStart = 0
      settled.clear()
    }
    sinceStart++
    // Only a run of them: a single bar of two in a longer meter plays the groove's first beats
    const halved = bar.beats === 2 && !bar.compound
    const before = bars[index - 1]
    const after = bars[index + 1]
    half = halved && before?.beats === 2 && !bar.isFirst ? 1 - half : 0
    const firstHalf = halved && !half && after?.beats === 2 && !after.isFirst

    const planned = fills.get(bar)
    const fill = planned === 'own' ? undefined : planned
    const barEvents: NoteEvent[] = []
    let current: Groove
    let barIndex: number
    if (((bar.isLast && !fill) || planned === 'own') && drums.grooves.last) {
      current = pick(drums.grooves.last)
      barIndex = 0
      grooveBar = 0
    } else if (bar.isFirst && drums.grooves.first) {
      current = pick(drums.grooves.first)
      barIndex = 0
      grooveBar = 0
    } else {
      // A new groove is picked only at the start of a pattern so two-bar figures stay intact
      if (!groove || (grooveBar === 0 && !half && (!keeps || sectionStart))) {
        groove = pick(drums.grooves.middle)
        sectionStart = false
      }
      current = groove
      barIndex = grooveBar
      if (!firstHalf) grooveBar = (grooveBar + 1) % groove.bars
    }

    // Each groove bar has the groove's own length; a bar of another length rearranges its beats
    // (a 4/4 groove in 3/4 plays beats 1, 2 and 4)
    const unit = current.beats ?? 4
    const from = barIndex * unit
    if (Math.abs(unit - bar.beats) < 1e-9) {
      barEvents.push(...render(inKit(current.hits), bar.start, feel, from, from + unit))
    } else if (halved && unit === 4) {
      const at = from + 2 * (current === groove ? half : planned || bar.isLast ? 1 : 0)
      barEvents.push(...render(inKit(current.hits), bar.start, feel, at, at + 2))
    } else if (bar.compound) {
      // 12/8 and 9/8 repeat the 6/8 bar; an opening crash only on the first half, a fill only on the last
      const halves = Math.ceil(bar.beats / unit - 1e-9)
      for (let k = 0; k < halves; k++) {
        const at = k * unit
        const opening = (drums.grooves.first?.includes(current) ?? false) && k > 0
        const beforeFill = (drums.grooves.last?.includes(current) ?? false) && k < halves - 1
        // The other halves of an opening or fill bar play the groove's first bar
        const [hits, start] = opening || beforeFill ? [drums.grooves.middle[0].hits, 0] : [current.hits, from]
        barEvents.push(...render(inKit(hits), bar.start + at, feel, start, start + Math.min(unit, bar.beats - at)))
      }
    } else {
      beatMap(unit, bar.beats).forEach((source, beat) => {
        const length = Math.min(1, bar.beats - beat)
        barEvents.push(...render(inKit(current.hits), bar.start + beat, feel, from + source, from + source + length))
      })
    }
    if (fill) {
      const start = toTicks(bar.start + fill.from) - 24
      events.push(...barEvents.filter((e) => e.tick < start || !HANDS.has(e.note)), ...render(allowed(fill.hits), bar.start, feel))
      crashNext = fill.crash
    } else events.push(...barEvents)
  }

  return events
}
