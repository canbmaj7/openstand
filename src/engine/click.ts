import { DRUM_NOTES, type DrumName } from '../styles/drums'
import { toTicks, type NoteEvent } from './events'
import { barBeatOffsets, type Timeline } from './timeline'

// Separate channel from DRUM_CHANNEL (9) so the mixer can mute/level the metronome independently
export const CLICK_CHANNEL = 3

// GM percussion notes present in the sound bank: 34 Metronome Bell (accented downbeat), 33 Metronome Click (beat)
export const CLICK_NOTES = {
  accent: 34,
  beat: 33,
} as const

const ACCENT_VELOCITY = 127
const BEAT_VELOCITY = 116
const DRUM_BEAT_VELOCITY = 92 // one pitch only, so the first beat has to be told by its loudness
const CLICK_DURATION = toTicks(0.25)

/** Every beat, or 2 and 4 only, like a drummer's hi-hat foot (bars of two or four beats; others keep every beat). */
export type ClickBeats = 'all' | 'backbeat'

/** The metronome's own two pitches, or a drum that is louder on the first beat. */
export type ClickSound = 'metronome' | DrumName

/** Generates steady metronome clicks for every played bar after the count-in. */
export function generateClicks(timeline: Timeline, beats: ClickBeats = 'all', sound: ClickSound = 'metronome'): NoteEvent[] {
  const events: NoteEvent[] = []
  for (const bar of timeline.bars) {
    const offsets = barBeatOffsets(bar.beats, bar)
    const backbeat = beats === 'backbeat' && !bar.compound && !bar.groups && (bar.beats === 4 || bar.beats === 2)
    offsets.forEach((offset, i) => {
      if (backbeat && i % 2 === 0) return
      const isAccent = i === 0
      events.push({
        tick: toTicks(bar.start + offset),
        channel: CLICK_CHANNEL,
        note: sound !== 'metronome' ? DRUM_NOTES[sound] : isAccent ? CLICK_NOTES.accent : CLICK_NOTES.beat,
        velocity: isAccent ? ACCENT_VELOCITY : sound === 'metronome' ? BEAT_VELOCITY : DRUM_BEAT_VELOCITY,
        duration: CLICK_DURATION,
      })
    })
  }
  return events
}
