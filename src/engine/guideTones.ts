// Only the notes that tell one chord from another: its third and seventh (or fifth, in a plain triad).

import { closeVoicingTones, type Chord } from '../music/chords'

const LOW = 50
const HIGH = 69
const START = [57, 62]

/** The two notes around middle C, moving as little as they can from the two before. */
export function guideTones(chord: Chord, prev: number[]): number[] {
  const [, third, fifth, seventh = fifth] = closeVoicingTones(chord)
  const from = prev.length === 2 ? prev : START
  let best: number[] = []
  let least = Infinity
  const places = (tone: number) => Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i).filter((n) => (n - chord.root - tone) % 12 === 0)
  for (const a of places(third)) {
    for (const b of places(seventh)) {
      const pair = [Math.min(a, b), Math.max(a, b)]
      if (pair[0] === pair[1] || pair[1] - pair[0] >= 12) continue
      const middle = (pair[0] + pair[1]) / 2
      // A light pull back to the middle, so a long cycle of fifths doesn't sink
      const cost = Math.abs(pair[0] - from[0]) + Math.abs(pair[1] - from[1]) + Math.abs(middle - 59.5) * 0.2
      if (cost < least) {
        least = cost
        best = pair
      }
    }
  }
  return best
}
