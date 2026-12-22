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

/** The chords bass and piano play: everything outside the player's turns. */
export function bandSlots(slots: Slot[], bars: Bar[]): Slot[] {
  if (!bars.some((b) => b.solo)) return slots
  const out: Slot[] = []
  let i = 0
  for (const slot of slots) {
    while (i + 1 < bars.length && bars[i + 1].start <= slot.start + 1e-9) i++
    if (!bars[i].solo) out.push(slot)
  }
  return out
}

/** Beats where a turn of the player's begins. */
export function soloStarts(bars: Bar[]): number[] {
  return bars.filter((b, i) => b.solo && !bars[i - 1]?.solo).map((b) => b.start)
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
