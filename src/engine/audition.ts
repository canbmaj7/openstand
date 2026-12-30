import { closeVoicingTones, colourTones, type Chord } from '../music/chords'
import { CHANNELS, PART_REVERB } from './arrange'
import { DRUM_NOTES, type DrumName } from '../styles/drums'
import { PPQ, type NoteEvent } from './events'
import { writeMidi } from './midiWriter'

export interface AuditionOptions {
  program: number
  scale?: number[]
  notes?: number[] // these exact notes in place of a close voicing
  bpm?: number
}

const DEFAULT_BPM = 120
const CHORD_VELOCITY = 82
const BASS_VELOCITY = 86
const SCALE_VELOCITY = 84

// Places the chord's root around middle C (G3..F#4) so close voicings sit in the middle register.
function voicingRootMidi(root: number): number {
  const pc = ((root % 12) + 12) % 12
  return (pc >= 7 ? 48 : 60) + pc
}

export function auditionMidi(chord: Chord, options: AuditionOptions): Uint8Array {
  const bpm = options.bpm ?? DEFAULT_BPM
  const rootMidi = voicingRootMidi(chord.root)
  const chordTicks = Math.max(1, Math.round((bpm / 60) * PPQ))
  const scale = options.scale?.length ? options.scale : undefined
  const chordDuration = scale ? Math.max(1, Math.round(chordTicks * 0.9)) : chordTicks

  const events: NoteEvent[] = []

  const add = (note: number, velocity: number) => events.push({ tick: 0, channel: CHANNELS.comp, note, velocity, duration: chordDuration })

  const bassOffset = (((chord.bass - chord.root) % 12) + 12) % 12
  if (options.notes) for (const note of options.notes) add(note, CHORD_VELOCITY)
  else {
    add(rootMidi - 12 + bassOffset, BASS_VELOCITY)
    for (const interval of [...closeVoicingTones(chord), ...colourTones(chord)]) add(rootMidi + interval, CHORD_VELOCITY)
  }

  if (scale) {
    const eighthTicks = Math.max(1, Math.round(PPQ / 2))
    const stepDuration = Math.max(1, Math.round(eighthTicks * 0.9))
    const intervals = scale[scale.length - 1] === 12 ? scale : [...scale, 12]
    let tick = chordTicks
    intervals.forEach((interval, index) => {
      const isLast = index === intervals.length - 1
      events.push({
        tick,
        channel: CHANNELS.comp,
        note: rootMidi + interval,
        velocity: SCALE_VELOCITY,
        duration: isLast ? PPQ : stepDuration,
      })
      tick += eighthTicks
    })
  }

  return writeMidi(bpm, [
    {
      name: 'Comp',
      channel: CHANNELS.comp,
      program: options.program,
      pan: 74,
      reverb: PART_REVERB.comp,
      events,
    },
  ])
}

/** One hit on a drum. */
export function hitMidi(drum: DrumName, velocity: number, kit: number): Uint8Array {
  const events: NoteEvent[] = [{ tick: 0, channel: CHANNELS.drums, note: DRUM_NOTES[drum], velocity, duration: PPQ }]
  return writeMidi(DEFAULT_BPM, [{ name: 'Drums', channel: CHANNELS.drums, program: kit, pan: 64, reverb: PART_REVERB.drums, events }])
}
