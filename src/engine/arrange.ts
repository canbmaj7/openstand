import type { Chart } from '../music/chart'
import { compoundStyle } from '../styles/compound'
import { inTwo } from '../styles/inTwo'
import type { StyleDefinition } from '../styles/types'
import { generateBass } from './bass'
import { generateMelody, MELODY_CHANNEL, MELODY_PROGRAM } from './melody'
import { CLICK_CHANNEL, generateClicks, type ClickBeats } from './click'
import { generateComp, pedalChanges } from './comp'
import { DRUM_CHANNEL, generateDrums } from './drums'
import { toTicks } from './events'
import { timeAt } from '../music/edit'
import { writeMidi, type ConductorEvent, type TempoChange, type TrackSpec } from './midiWriter'
import { rampStep } from './ramp'
import { buildTimeline, type PracticeOptions, type Timeline } from './timeline'
import { bandSlots, joinHeldChords, soloStarts } from './trade'

// Channel layout, shared with the mixer
// Reverb send (CC91) written for each part; the mixer's Reverb fader scales these
export const PART_REVERB = { bass: 20, comp: 40, drums: 35, melody: 45, click: 0 } as const

export const CHANNELS = { bass: 0, comp: 1, drums: DRUM_CHANNEL, melody: MELODY_CHANNEL, click: CLICK_CHANNEL } as const
export type Part = keyof typeof CHANNELS

// Playback rate is set relative to this tempo, so tempo changes don't regenerate the MIDI
export const BASE_BPM = 120
const BPM_RANGE: [number, number] = [40, 300]

export interface RampOptions {
  bpm: number
  every: number
  back?: boolean // climb to the middle of the choruses, then come back down
}

export interface ArrangeOptions {
  click?: boolean // add the metronome track (channel 3); off by default so plain MIDI exports keep three parts
  clickBeats?: ClickBeats // which beats it marks (default: all)
  ramp?: RampOptions
}

function buildTempoChanges(timeline: Timeline, baseBpm: number, ramp?: RampOptions): TempoChange[] | undefined {
  if (!ramp || !(ramp.bpm > 0) || !(baseBpm > 0)) return undefined
  const total = ramp.back ? timeline.bars.reduce((n, b) => (b.measure < 0 ? n : Math.max(n, b.chorus + 1)), 1) : undefined
  const changes: TempoChange[] = []
  let prevBpm = baseBpm
  for (const bar of timeline.bars) {
    if (!bar.isFirst || bar.measure < 0) continue
    const raw = baseBpm + ramp.bpm * rampStep(bar.chorus, ramp.every, total)
    const nextBpm = Math.max(BPM_RANGE[0], Math.min(BPM_RANGE[1], raw))
    if (nextBpm !== prevBpm) {
      changes.push({ tick: toTicks(bar.start), bpm: nextBpm })
      prevBpm = nextBpm
    }
  }
  return changes.length > 0 ? changes : undefined
}

const SECTION_NAMES: Record<string, string> = { i: 'Intro', v: 'Verse' }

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
    if (written?.section) event.marker = SECTION_NAMES[written.section] ?? written.section
    const lyric = written?.lyrics?.trim().replace(/\s+/g, ' ')
    if (lyric) event.lyric = lyric
    if (event.time || event.marker || event.lyric) events.push(event)
  }
  return events
}

export interface Arrangement {
  midi: Uint8Array
  timeline: Timeline
}

export function arrange(
  chart: Chart,
  style: StyleDefinition,
  transpose: number,
  choruses: number,
  practice: PracticeOptions = {},
  bpm: number = BASE_BPM,
  options: ArrangeOptions = {},
): Arrangement {
  const timeline = buildTimeline(chart, transpose, choruses, practice)
  const { swing } = style
  const firstChorus = practice.headInTwo ? (style.firstChorus ?? inTwo(style)) : style.firstChorus
  // The same band in 6/8, for bars in a compound meter
  const compound = timeline.bars.some((b) => b.compound) ? compoundStyle(style) : style
  // Bass and comping rest in the player's turns when trading. A band without a drummer (gypsy jazz)
  // keeps its rhythm guitar going, so someone holds the time.
  const slots = bandSlots(timeline.slots, timeline.bars)
  const hasDrummer = style.drums.grooves.middle.some((g) => g.hits.length > 0)
  const longChords = practice.longChords ?? false
  const turns = hasDrummer ? slots : timeline.slots
  const compSlots = longChords ? joinHeldChords(turns) : turns
  const comp = generateComp(compSlots, style.comp, swing, timeline.countIn, compound.comp, style.family, firstChorus?.comp, longChords, practice.comping)
  const compUsesPedal = (slot: (typeof timeline.slots)[number]) =>
    slot.chorus === 0 && firstChorus?.comp ? !!firstChorus.comp.pedal : !!style.comp.pedal
  const tracks: TrackSpec[] = [
    {
      name: 'Bass',
      channel: CHANNELS.bass,
      program: style.bass.program,
      pan: 60,
      reverb: PART_REVERB.bass,
      events: generateBass(slots, style.bass, swing, compound.bass, style.family, firstChorus?.bass),
    },
    {
      name: 'Comp',
      channel: CHANNELS.comp,
      program: style.comp.program,
      pan: 74,
      reverb: PART_REVERB.comp,
      events: comp,
      pedal:
        style.comp.pedal || firstChorus?.comp?.pedal
          ? [
              ...pedalChanges(comp, compSlots.filter(compUsesPedal)),
              // Nothing rings on into the player's turn
              ...(hasDrummer ? soloStarts(timeline.bars) : []).map((beat) => ({ tick: toTicks(beat), value: 0 })),
            ]
          : undefined,
    },
    {
      name: 'Drums',
      channel: CHANNELS.drums,
      program: style.drums.kit,
      pan: 64,
      reverb: PART_REVERB.drums,
      events: generateDrums(timeline.bars, style.drums, swing, timeline.clicks, compound.drums, style.family, firstChorus?.drums),
    },
  ]
  const melody = generateMelody(chart, timeline, swing, transpose, choruses, practice)
  if (melody.length) {
    tracks.push({ name: 'Melody', channel: CHANNELS.melody, program: MELODY_PROGRAM, pan: 58, reverb: PART_REVERB.melody, events: melody })
  }
  if (options.click) {
    tracks.push({
      name: 'Click',
      channel: CHANNELS.click,
      program: 0,
      pan: 64,
      reverb: PART_REVERB.click,
      drums: true,
      events: generateClicks(timeline, options.clickBeats),
    })
  }
  const midi = writeMidi(bpm, tracks, buildTempoChanges(timeline, bpm, options.ramp), buildConductor(chart, timeline))
  return { midi, timeline }
}
