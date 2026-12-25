import type { Chord } from '../music/chords'
import type { Bar, Slot } from './timeline'

/** Bars per turn when trading: the band plays that many, then leaves that many to the player. */
export type TradeBars = 2 | 4 | 8 | 'chorus'

export const TRADES: readonly TradeBars[] = [2, 4, 8, 'chorus']
export const parseTrade = (value: unknown): TradeBars | undefined => TRADES.find((t) => String(t) === String(value))

// Turns are counted from the top and run on across choruses, as players do on a 12-bar blues:
// in its second chorus the band starts with the soloist's four.
export function markTrades(bars: Bar[], trade: TradeBars): Bar[] {
  let n = 0
  return bars.map((bar) => {
    if (bar.measure < 0 || bar.intro) return bar
    const solo = (trade === 'chorus' ? bar.chorus : Math.floor(n++ / trade)) % 2 === 1
    return solo ? { ...bar, solo: true as const } : bar
  })
}

// Trading with the drummer comes between the tune at the start and the tune at the end, when there are enough
// choruses for both. The player goes first and the drummer answers.
export function markDrumTrades(bars: Bar[], trade: TradeBars): Bar[] {
  const lastChorus = Math.max(...bars.filter((b) => b.measure >= 0).map((b) => b.chorus))
  const heads = lastChorus >= 2
  let n = 0
  return bars.map((bar) => {
    if (bar.measure < 0 || bar.intro || (heads && (bar.chorus === 0 || bar.chorus === lastChorus))) return bar
    const turn = trade === 'chorus' ? bar.chorus - (heads ? 1 : 0) : Math.floor(n++ / trade)
    return turn % 2 === 1 ? { ...bar, drumSolo: true as const } : bar
  })
}

const rests = (bar: Bar | undefined) => Boolean(bar?.solo || bar?.drumSolo)

/** The chords bass and piano play: everything outside the turns they sit out. */
export function bandSlots(slots: Slot[], bars: Bar[]): Slot[] {
  if (!bars.some(rests)) return slots
  const out: Slot[] = []
  let i = 0
  for (const slot of slots) {
    while (i + 1 < bars.length && bars[i + 1].start <= slot.start + 1e-9) i++
    if (!rests(bars[i])) out.push(slot)
  }
  return out
}

/** Beats where the bass and piano begin to rest. */
export function soloStarts(bars: Bar[]): number[] {
  return bars.filter((b, i) => rests(b) && !rests(bars[i - 1])).map((b) => b.start)
}

/** One slot per chord change: a chord held over several bars becomes a single long one. */
export function joinHeldChords(slots: Slot[]): Slot[] {
  const out: Slot[] = []
  for (const slot of slots) {
    const prev = out[out.length - 1]
    const held =
      prev &&
      slot.measure >= 0 &&
      prev.chorus === slot.chorus &&
      prev.chord === slot.chord &&
      Math.abs(prev.start + prev.beats - slot.start) < 1e-6
    if (held) out[out.length - 1] = { ...prev, beats: prev.beats + slot.beats }
    else out.push(slot)
  }
  return out
}

const overSameChord = (a: Chord, b: Chord) =>
  a.root === b.root && a.quality === b.quality && a.suffix === b.suffix && a.tensions.join() === b.tensions.join()

/** For the chords of the band: where only the bass moves inside a bar (C-7 C-7/Bb), one chord held over it. */
export function holdOverBass(slots: Slot[]): Slot[] {
  const out: Slot[] = []
  for (const slot of slots) {
    const prev = out[out.length - 1]
    const held =
      prev &&
      slot.measure >= 0 &&
      !slot.groups &&
      prev.measure === slot.measure &&
      prev.chorus === slot.chorus &&
      prev.barStart === slot.barStart &&
      prev.chord.bass !== slot.chord.bass &&
      overSameChord(prev.chord, slot.chord) &&
      Math.abs(prev.start + prev.beats - slot.start) < 1e-6
    if (held) out[out.length - 1] = { ...prev, beats: prev.beats + slot.beats }
    else out.push(slot)
  }
  return out
}

/** The drummer's turns, each as its bars. */
export function drumTurnsOf(bars: Bar[]): Bar[][] {
  const turns: Bar[][] = []
  bars.forEach((bar, i) => {
    if (!bar.drumSolo) return
    if (bars[i - 1]?.drumSolo) turns[turns.length - 1].push(bar)
    else turns.push([bar])
  })
  return turns
}
