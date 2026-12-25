import { PPQ, type NoteEvent } from './events'

// Standard MIDI File (format 1) writer

export interface TrackSpec {
  name: string
  channel: number
  program: number
  programs?: { tick: number; program: number }[] // changes of sound along the way
  pan?: number
  reverb?: number
  brightness?: number // 64 leaves the sound as it is, less takes from the top of it
  drums?: boolean // turns a non-9 channel into a percussion part via Roland GS SysEx, or (false) back into a plain one
  events: NoteEvent[]
  pedal?: { tick: number; value: number }[] // sustain pedal (CC 64)
}

interface RawEvent {
  tick: number
  order: number // at the same tick: note-offs first, then everything else
  bytes: number[]
}

function varLen(value: number): number[] {
  const bytes = [value & 0x7f]
  let v = value >> 7
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80)
    v >>= 7
  }
  return bytes
}

function text(s: string): number[] {
  return Array.from(new TextEncoder().encode(s))
}

function chunk(type: string, data: number[]): number[] {
  const len = data.length
  return [...text(type), (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...data]
}

function encodeTrack(events: RawEvent[]): number[] {
  events.sort((a, b) => a.tick - b.tick || a.order - b.order)
  const data: number[] = []
  let last = 0
  for (const e of events) {
    data.push(...varLen(e.tick - last), ...e.bytes)
    last = e.tick
  }
  data.push(0, 0xff, 0x2f, 0) // end of track
  return chunk('MTrk', data)
}

// Truncates overlapping notes of the same pitch: a new hit ends the previous one
function noteEvents(spec: TrackSpec): RawEvent[] {
  const ch = spec.channel
  const sorted = [...spec.events].sort((a, b) => a.tick - b.tick)
  const lastOff = new Map<number, RawEvent>()
  const out: RawEvent[] = []
  for (const e of sorted) {
    const prev = lastOff.get(e.note)
    if (prev && prev.tick > e.tick) prev.tick = e.tick
    const off: RawEvent = { tick: e.tick + Math.max(1, e.duration), order: 0, bytes: [0x80 | ch, e.note, 0] }
    out.push({ tick: e.tick, order: 1, bytes: [0x90 | ch, e.note, e.velocity] })
    out.push(off)
    lastOff.set(e.note, off)
  }
  return out
}

// Roland GS "Use for Rhythm Part" SysEx (assigns Drum Map 1 to a non-channel-10 MIDI channel)
function gsDrumSysEx(channel: number, drums = true): number[] {
  const part = channel === 9 ? 0x10 : 0x10 + channel + (channel < 9 ? 1 : 0)
  const body = [0x40, part, 0x15, drums ? 1 : 0]
  const checksum = (128 - (body.reduce((a, b) => a + b, 0) & 0x7f)) & 0x7f
  const data = [0x41, 0x10, 0x42, 0x12, ...body, checksum, 0xf7]
  return [0xf0, ...varLen(data.length), ...data]
}

export interface TempoChange {
  tick: number
  bpm: number
}

// Events on the tempo track besides tempo: time signatures, lyrics and rehearsal marks
export interface ConductorEvent {
  tick: number
  time?: [beats: number, unit: number]
  lyric?: string
  marker?: string
}

function metaText(type: number, s: string): number[] {
  const bytes = text(s)
  return [0xff, type, ...varLen(bytes.length), ...bytes]
}

// FF 58: numerator, log2(denominator), MIDI clocks per metronome click, 32nds per quarter
function timeSignatureBytes([beats, unit]: [number, number]): number[] {
  const log2 = Math.max(0, Math.round(Math.log2(unit)))
  const compound = unit === 8 && beats % 3 === 0 && beats > 3
  const clocks = compound ? 36 : Math.round((24 * 4) / unit)
  return [0xff, 0x58, 4, beats & 0xff, log2, clocks & 0xff, 8]
}

function conductorEvents(events: readonly ConductorEvent[]): RawEvent[] {
  const out: RawEvent[] = []
  for (const e of events) {
    const tick = Math.max(0, Math.round(e.tick))
    if (e.time) out.push({ tick, order: 0, bytes: timeSignatureBytes(e.time) })
    if (e.marker) out.push({ tick, order: 0, bytes: metaText(0x06, e.marker) })
    if (e.lyric) out.push({ tick, order: 0, bytes: metaText(0x05, e.lyric) })
  }
  return out
}

function tempoEvent(tick: number, bpm: number): RawEvent {
  const mpqn = Math.round(60_000_000 / bpm)
  return { tick, order: 0, bytes: [0xff, 0x51, 3, (mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff] }
}

export function writeMidi(
  bpm: number,
  tracks: TrackSpec[],
  tempoChanges?: TempoChange[],
  conductor: readonly ConductorEvent[] = [],
): Uint8Array {
  const extraTempos = (tempoChanges ?? [])
    .map((c) => ({ tick: Math.round(c.tick), bpm: c.bpm }))
    .filter((c) => c.tick > 0 && Number.isFinite(c.bpm) && c.bpm > 0)
    .sort((a, b) => a.tick - b.tick)
    .map((c) => tempoEvent(c.tick, c.bpm))
  // 4/4 unless the conductor events set a meter at the start
  const startsWithTime = conductor.some((e) => e.time && Math.round(e.tick) <= 0)
  const tempoTrack = encodeTrack([
    tempoEvent(0, bpm),
    ...(startsWithTime ? [] : [{ tick: 0, order: 0, bytes: timeSignatureBytes([4, 4]) }]),
    ...conductorEvents(conductor),
    ...extraTempos,
  ])

  const noteTracks = tracks.map((t) => {
    const name = text(t.name)
    const setup: RawEvent[] = [
      { tick: 0, order: 0, bytes: [0xff, 0x03, ...varLen(name.length), ...name] },
      ...(t.drums !== undefined && t.channel !== 9 ? [{ tick: 0, order: 0, bytes: gsDrumSysEx(t.channel, t.drums) }] : []),
      { tick: 0, order: 0, bytes: [0xc0 | t.channel, t.program] },
      ...(t.programs ?? []).map(({ tick, program }) => ({ tick, order: 0, bytes: [0xc0 | t.channel, program] })),
      { tick: 0, order: 0, bytes: [0xb0 | t.channel, 10, t.pan ?? 64] },
      { tick: 0, order: 0, bytes: [0xb0 | t.channel, 91, t.reverb ?? 30] },
      { tick: 0, order: 0, bytes: [0xb0 | t.channel, 74, t.brightness ?? 64] },
      // Pedal up, in case a previous song stopped with it down
      { tick: 0, order: 0, bytes: [0xb0 | t.channel, 64, 0] },
    ]
    // A pedal change at the same tick as a note-on comes first, so the new note isn't caught by the old pedal
    const pedal = (t.pedal ?? []).map((p): RawEvent => ({ tick: p.tick, order: 0, bytes: [0xb0 | t.channel, 64, p.value] }))
    return encodeTrack([...setup, ...pedal, ...noteEvents(t)])
  })

  const header = chunk('MThd', [0, 1, 0, tracks.length + 1, (PPQ >> 8) & 0xff, PPQ & 0xff])
  return new Uint8Array([...header, ...tempoTrack, ...noteTracks.flat()])
}
