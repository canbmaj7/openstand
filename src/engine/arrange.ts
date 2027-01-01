import type { Chart } from '../music/chart'
import type { DrumName } from '../styles/drums'
import { compoundStyle } from '../styles/compound'
import { headDrums } from '../styles/headDrums'
import { inTwo } from '../styles/inTwo'
import type { CompPart, DrumHit, StyleDefinition } from '../styles/types'
import { breakSpans, pedalWithBreaks, withBreaks } from './breaks'
import { chorusEnergy, chorusLevel, withBuild, withLevel } from './build'
import { generateBass } from './bass'
import { atTempo } from './byTempo'
import { melodyAccents } from './accents'
import { generateMelody, melodyNotes, MELODY_CHANNEL, MELODY_PROGRAM } from './melody'
import { CLICK_CHANNEL, generateClicks, type ClickBeats, type ClickSound } from './click'
import { generateComp, pedalChanges } from './comp'
import { countInOnKey, DRUM_CHANNEL, generateCountIn, generateDrums } from './drums'
import { drumSolo } from './drumSolo'
import { PPQ, chance, toTicks, type NoteEvent } from './events'
import { planFills } from './fills'
import { timeAt } from '../music/edit'
import { sectionName } from '../music/sections'
import { writeMidi, type ConductorEvent, type TempoChange, type TrackSpec } from './midiWriter'
import { generatePad, PAD_CHANNEL, PADS } from './pad'
import { rampedBpm, rampStep } from './ramp'
import { silentSpans } from './silence'
import { buildTimeline, type Bar, type PracticeOptions, type Timeline } from './timeline'
import { bandSlots, drumTurnsOf, holdOverBass, joinHeldChords, soloStarts } from './trade'

// Channel layout, shared with the mixer
// Reverb send (CC91) written for each part; the mixer's Reverb fader scales these
const JAZZ_KIT = 32
// The cymbals are recorded from close above, brighter than a trio is heard from the room. This takes about
// 2 dB from them above 5.5 kHz and leaves the drums alone.
const WARM_CYMBALS = 50

export const PART_REVERB = { bass: 20, comp: 40, drums: 35, melody: 45, pad: 70, second: 45, click: 0, count: 35 } as const

const PIANO = 0

export const CHANNELS = { bass: 0, comp: 1, drums: DRUM_CHANNEL, melody: MELODY_CHANNEL, pad: PAD_CHANNEL, second: 5, click: CLICK_CHANNEL, count: 6 } as const
export type Part = keyof typeof CHANNELS

// Playback rate is set relative to this tempo, so tempo changes don't regenerate the MIDI
export const BASE_BPM = 120
const BPM_RANGE: [number, number] = [40, 360]

export interface RampOptions {
  bpm: number
  every: number
  top?: number // no faster than this, or no slower when bpm is negative
  back?: boolean // climb to the middle of the choruses, then come back down
}

export interface ArrangeOptions {
  click?: boolean // add the metronome track (channel 3); off by default so plain MIDI exports keep three parts
  clickBeats?: ClickBeats // which beats it marks (default: all)
  clickSound?: ClickSound
  ramp?: RampOptions
  countInSound?: DrumName | 'key' // default: the cross-stick; 'key' plays the first note of the scale
  tempo?: number // the tempo it will be heard at; the band plays to it (default: the tune's own)
  countInApart?: boolean // the count-in on its own channel, so it is heard with the drums turned down
  leadInTo?: (timeline: Timeline) => number // start at this beat: count in just before it, with the band still
}

function buildTempoChanges(timeline: Timeline, baseBpm: number, ramp?: RampOptions): TempoChange[] | undefined {
  if (!ramp || !ramp.bpm || !(baseBpm > 0)) return undefined
  const total = ramp.back ? timeline.bars.reduce((n, b) => (b.measure < 0 ? n : Math.max(n, b.chorus + 1)), 1) : undefined
  const changes: TempoChange[] = []
  let prevBpm = baseBpm
  for (const bar of timeline.bars) {
    if (!bar.isFirst || bar.measure < 0) continue
    const raw = rampedBpm(baseBpm, ramp.bpm, rampStep(bar.chorus, ramp.every, total), ramp.top)
    const nextBpm = Math.max(BPM_RANGE[0], Math.min(BPM_RANGE[1], raw))
    if (nextBpm !== prevBpm) {
      changes.push({ tick: toTicks(bar.start), bpm: nextBpm })
      prevBpm = nextBpm
    }
  }
  return changes.length > 0 ? changes : undefined
}

// Time signature at the start and wherever it changes, rehearsal marks and lyrics on every pass
function buildConductor(chart: Chart, timeline: Timeline): ConductorEvent[] {
  const events: ConductorEvent[] = [{ tick: 0, time: chart.time }]
  let current = chart.time
  for (const bar of timeline.measures ?? timeline.bars) {
    if (bar.measure < 0) continue
    const tick = toTicks(bar.start)
    const written = chart.bars[bar.measure]
    const time = timeAt(chart, bar.measure)
    const event: ConductorEvent = { tick }
    if (time[0] !== current[0] || time[1] !== current[1]) {
      event.time = time
      current = time
    }
    if (written?.section) event.marker = sectionName(written.section)
    const lyric = written?.lyrics?.trim().replace(/\s+/g, ' ')
    if (lyric) event.lyric = lyric
    if (event.time || event.marker || event.lyric) events.push(event)
  }
  return events
}

export interface Arrangement {
  midi: Uint8Array
  timeline: Timeline
  band: NoteEvent[] // what the bass and the chords play, for showing it
}

type Turn = { measure: number; chorus: number }

const hasLetters = (chart: Chart) => chart.bars.some(({ section }) => section !== undefined && /^[a-hj-np-uw-z]/i.test(section))

// Where a style plays its other feel. On the first and last chorus: every section but A, a verse, and the
// parts around the tune. The choruses in between, behind the soloist, stay in it all the way. A chart
// without section letters keeps to the first feel, and a loop follows its letters on every pass.
function otherFeel(chart: Chart, style: StyleDefinition, choruses: number, looping: boolean): (at: Turn) => boolean {
  const { contrast } = style
  if (!contrast) return () => false
  const between = ({ measure, chorus }: Turn) => measure >= 0 && !looping && chorus > 0 && chorus < choruses - 1
  if (contrast.turns === 'choruses') return between
  if (!hasLetters(chart)) return () => false
  const out = new Set<number>()
  let section = 'A'
  chart.bars.forEach((bar, i) => {
    section = bar.section ?? section
    if (!/^(a|i|v|o)/i.test(section)) out.add(i)
  })
  return (at) => out.has(at.measure) || between(at)
}

// The bar a note belongs to; notes come a hair early or late
function barFinder({ bars }: Timeline): (tick: number) => Bar | undefined {
  const starts = bars.map((b) => toTicks(b.start) - 24)
  return (tick) => {
    let lo = 0
    let hi = bars.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= tick) lo = mid
      else hi = mid - 1
    }
    return bars[lo]
  }
}

export function arrange(
  chart: Chart,
  written: StyleDefinition,
  transpose: number,
  choruses: number,
  practice: PracticeOptions = {},
  bpm: number = BASE_BPM,
  options: ArrangeOptions = {},
): Arrangement {
  const tempo = options.tempo ?? chart.bpm
  const asWritten = atTempo(written, tempo)
  // In two and in four by the letters when the chart has them; without them the first chorus is in two
  const byLetters = asWritten.contrast?.turns === 'sections' && asWritten.firstChorus && hasLetters(chart)
  const style = byLetters ? { ...asWritten, ...asWritten.firstChorus } : asWritten
  const hasDrummer = style.drums.grooves.middle.some((g) => g.hits.length > 0)
  // Without a drummer there is no one to answer: the band trades instead
  const timeline = buildTimeline(chart, transpose, choruses, hasDrummer ? practice : { ...practice, tradeWith: undefined })
  const { swing } = style
  const keyNote = options.countInSound === 'key'
  const countInApart = options.countInApart || keyNote
  const opening = practice.headInTwo ? (style.firstChorus ?? inTwo(style)) : style.firstChorus
  // With solos to come, the drummer keeps the ride for them
  const head = choruses > 1 && !opening?.drums ? headDrums(style, tempo) : undefined
  const firstChorus = head ? { ...opening, drums: head } : opening
  // The same band in 6/8, for bars in a compound meter
  const compound = timeline.bars.some((b) => b.compound) ? compoundStyle(style) : style
  // Bass and comping rest in the player's turns when trading. A band without a drummer (gypsy jazz)
  // keeps its rhythm guitar going, so someone holds the time.
  const slots = bandSlots(timeline.slots, timeline.bars)
  const longChords = practice.longChords ?? false
  const turns = hasDrummer ? slots : timeline.slots
  const compSlots = longChords ? joinHeldChords(turns) : holdOverBass(turns)
  // A style may change its feel outside the A sections (Latin on A, swing on the bridge): each feel
  // plays the bars that are its own
  const inContrast = otherFeel(chart, style, choruses, !!practice.loop)
  const switches = timeline.bars.some(inContrast)
  const feels = [
    { ...style, compound, own: (at: Turn) => !inContrast(at), firstChorus },
    ...(style.contrast && switches
      ? [{ ...style, ...style.contrast, compound: compoundStyle({ ...style, ...style.contrast }), own: inContrast, firstChorus: undefined }]
      : []),
  ]
  const tune = melodyNotes(chart, timeline, (at) => (inContrast(at) ? style.contrast!.swing : swing), transpose, choruses, practice)
  const accents = melodyAccents(tune)
  const asked = (part: CompPart) => (practice.bossaGuitar === 'free' ? { ...part, steady: undefined } : part)
  const comp = feels
    .flatMap((f) =>
      generateComp(compSlots.filter(f.own), asked(f.comp), f.swing, timeline.countIn, f.compound.comp, f.family, f.firstChorus?.comp, longChords, practice.comping, practice.guideTones, accents, tempo),
    )
    .sort((a, b) => a.tick - b.tick)
  const barAt = barFinder(timeline)
  const bass = feels
    .flatMap((f) => {
      const line = generateBass(slots, f.bass, f.swing, f.compound.bass, f.family, f.firstChorus?.bass)
      return feels.length === 1 ? line : line.filter((e) => f.own(barAt(e.tick) ?? { measure: -1, chorus: 0 }))
    })
    .sort((a, b) => a.tick - b.tick)
  const levelOf = (bar: Bar | undefined) => (practice.build ? chorusLevel(bar?.chorus ?? 0, choruses, practice.build === 'endless') : 1)
  const fills = hasDrummer && !style.noFills
    ? planFills(chart, timeline.bars, {
        family: style.family,
        swing,
        bpm: tempo,
        loopBars: practice.loop ? practice.loop[1] - practice.loop[0] + 1 : undefined,
        energyAt: (bar) => (practice.build ? chorusEnergy(levelOf(bar)) : 0.5),
      })
    : undefined
  // A fill written into the style ends the form as often as a new one does
  for (const bar of fills?.keys() ?? []) if (bar.isLast && style.drums.grooves.last && chance(0.5)) fills?.delete(bar)
  const solos = new Map<Bar, DrumHit[]>()
  for (const turn of drumTurnsOf(timeline.bars)) drumSolo(turn, swing).forEach((hits, i) => solos.set(turn[i], hits))
  // After the solos the drummer brings the tune back with a cymbal
  const outHead = !style.noFills && style.family === 'jazz' && swing > 0.55 && choruses > 2 && !practice.loop ? timeline.bars.find((b) => b.isFirst && b.measure >= 0 && b.chorus === choruses - 1) : undefined
  const sections = new Set(chart.bars.flatMap((bar, i) => (bar.section ? [i] : [])))
  const drums = feels
    .flatMap((f, i) =>
      generateDrums(timeline.bars.filter(f.own), f.drums, f.swing, i || countInApart ? [] : timeline.clicks, f.compound.drums, f.family, f.firstChorus?.drums, options.countInSound === 'key' ? undefined : options.countInSound, fills, solos, outHead, sections),
    )
    .sort((a, b) => a.tick - b.tick)
  // Nothing written sounds over the drummer's turns
  const drumTurns = silentSpans(timeline.bars.map((b) => ({ ...b, silent: b.drumSolo })))
  // The second instrument leaves grouped meters to the first: two of the same pattern would only be louder
  const behind = style.second
    ? generateComp(
        compSlots.filter((s) => !s.groups && !inContrast(s)), style.second, swing, timeline.countIn,
        compoundStyle({ ...style, comp: style.second }).comp, style.family, undefined, longChords, undefined, practice.guideTones, [], tempo,
      ).map((e) => ({ ...e, channel: CHANNELS.second }))
    : []
  const silences = silentSpans(timeline.bars)
  const breaks = [...breakSpans(chart, timeline), ...silences]
  // The ending bar belongs to the last chorus; the intro is as quiet as the head it leads to
  const shaped = (events: NoteEvent[]) =>
    practice.build ? withBuild(events, (tick) => levelOf(barAt(tick))) : events
  const compUsesPedal = (slot: (typeof timeline.slots)[number]) =>
    slot.chorus === 0 && firstChorus?.comp ? !!firstChorus.comp.pedal : !!style.comp.pedal
  // Brushes under a slow tune, sticks for the solos
  const headKit = head && head.kit !== style.drums.kit ? head.kit : undefined
  const soloing = timeline.bars.find((b) => b.measure >= 0 && b.chorus > 0)
  const tracks: TrackSpec[] = [
    {
      name: 'Bass',
      channel: CHANNELS.bass,
      program: style.bass.program,
      pan: 60,
      reverb: PART_REVERB.bass,
      events: shaped(withBreaks(bass, breaks)),
    },
    {
      name: 'Comp',
      channel: CHANNELS.comp,
      program: style.comp.program,
      pan: 74,
      reverb: PART_REVERB.comp,
      events: shaped(withLevel(withBreaks(comp, breaks), style.balance?.comp)),
      pedal:
        style.comp.pedal || firstChorus?.comp?.pedal
          ? pedalWithBreaks([
              ...pedalChanges(comp, compSlots.filter(compUsesPedal)),
              // Nothing rings on into the player's turn
              ...(hasDrummer ? soloStarts(timeline.bars) : []).map((beat) => ({ tick: toTicks(beat), value: 0 })),
            ], breaks)
          : undefined,
    },
    {
      name: 'Drums',
      channel: CHANNELS.drums,
      program: headKit ?? style.drums.kit,
      programs: headKit !== undefined && soloing ? [{ tick: toTicks(soloing.start) - 24, program: style.drums.kit }] : undefined,
      pan: 64,
      reverb: PART_REVERB.drums,
      brightness: style.drums.kit === JAZZ_KIT ? WARM_CYMBALS : undefined,
      events: shaped(withLevel(withBreaks(drums, breaks), style.balance?.drums)),
    },
  ]
  const melody = generateMelody(tune)
  if (melody.length) {
    tracks.push({ name: 'Melody', channel: CHANNELS.melody, program: MELODY_PROGRAM, pan: 58, reverb: PART_REVERB.melody, events: withBreaks(melody, [...silences, ...drumTurns]) })
  }
  if (style.second) {
    tracks.push({ name: 'Second', channel: CHANNELS.second, program: style.second.program, pan: 50, reverb: PART_REVERB.second, events: shaped(withBreaks(behind, breaks)) })
  }
  if (practice.pad) {
    tracks.push({ name: 'Pad', channel: CHANNELS.pad, program: PADS[practice.pad], pan: 64, reverb: PART_REVERB.pad, events: withBreaks(generatePad(joinHeldChords(slots)), breaks) })
  }
  if (options.click) {
    tracks.push({
      name: 'Click',
      channel: CHANNELS.click,
      program: 0,
      pan: 64,
      reverb: PART_REVERB.click,
      drums: true,
      events: withBreaks(generateClicks(timeline, options.clickBeats, options.clickSound), silences),
    })
  }
  const leadIn = options.leadInTo?.(timeline)
  if (leadIn !== undefined) {
    // A note a little ahead of the beat belongs to it
    const from = toTicks(leadIn - timeline.countIn)
    const to = toTicks(leadIn) - PPQ / 10
    for (const track of tracks) track.events = track.events.filter((e) => e.tick < from || e.tick >= to)
  }
  if ((countInApart || leadIn !== undefined) && timeline.clicks.length) {
    const clicks = leadIn === undefined ? timeline.clicks : timeline.clicks.map((c) => ({ ...c, at: c.at + leadIn - timeline.countIn }))
    tracks.push({
      name: 'Count-in',
      channel: CHANNELS.count,
      program: keyNote ? PIANO : style.drums.kit,
      pan: 64,
      reverb: PART_REVERB.count,
      drums: !keyNote,
      events: (keyNote ? countInOnKey(clicks, chart.key + transpose) : generateCountIn(clicks, options.countInSound as DrumName | undefined)).map((e) => ({ ...e, channel: CHANNELS.count })),
    })
  }
  const midi = writeMidi(bpm, tracks, buildTempoChanges(timeline, bpm, options.ramp), buildConductor(chart, timeline))
  const { bass: bassChannel, comp: compChannel } = CHANNELS
  const band = tracks.filter((t) => t.channel === bassChannel || t.channel === compChannel).flatMap((t) => t.events)
  return { midi, timeline: leadIn === undefined ? timeline : { ...timeline, leadIn }, band }
}
