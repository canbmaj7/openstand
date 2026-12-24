// The drummer's own turn when trading: a few short ideas that come back and grow, with air between them,
// over a hi-hat that keeps the time.

import type { DrumName } from '../styles/drums'
import type { DrumHit } from '../styles/types'
import { chance, pick } from './events'
import type { Bar } from './timeline'

type Idea = (DrumName | null)[]

const TRIPLETS: Idea[] = [
  ['snare', null, 'snare'],
  ['snare', 'snare', 'tomHigh'],
  ['kick', null, 'snare'],
  ['tomHigh', null, 'tomLow'],
  [null, 'snare', 'kick'],
  ['tomLow', 'tomLow', 'snare'],
]
const SIXTEENTHS: Idea[] = [
  ['snare', null, 'snare', 'snare'],
  ['kick', null, 'snare', null],
  ['snare', 'snare', null, 'kick'],
  ['tomHigh', null, 'tomLow', 'tomLow'],
  [null, 'snare', 'kick', 'snare'],
  ['kick', 'snare', 'tomHigh', null],
]
const RUNS: Record<3 | 4, Idea[]> = {
  3: [['snare', 'snare', 'snare'], ['tomHigh', 'tomHigh', 'tomHigh'], ['snare', 'tomHigh', 'tomLow'], ['tomLow', 'tomLow', 'kick']],
  4: [['snare', 'snare', 'snare', 'snare'], ['tomHigh', 'tomHigh', 'tomMid', 'tomMid'], ['snare', 'tomHigh', 'tomMid', 'tomLow'], ['tomLow', 'tomLow', 'snare', 'kick']],
}
const PHRASE = 4 // bars: a longer turn is several phrases, each a little louder

// Where the beats of a bar fall: in an odd meter its groups, in 6/8 its dotted quarters
function pulses(bar: Bar): { at: number; length: number }[] {
  const out: { at: number; length: number }[] = []
  let at = 0
  const add = (length: number) => {
    out.push({ at, length })
    at += length
  }
  if (bar.groups) bar.groups.forEach((eighths) => add(eighths / 2))
  else while (at < bar.beats - 1e-6) add(Math.min(bar.compound ? 1.5 : 1, bar.beats - at))
  return out
}

/** One turn of drums alone, as hits for each of its bars. */
export function drumSolo(turn: Bar[], swing: number): DrumHit[][] {
  let ideas: Idea[] = []
  return turn.map((bar, n) => {
    const inPhrase = n % PHRASE
    const phraseBars = Math.min(PHRASE, turn.length - (n - inPhrase))
    const beats = pulses(bar)
    // The beat of an odd meter or of 6/8 falls into three; elsewhere it follows the style
    const split = (length: number): 3 | 4 => (bar.compound || length === 1.5 ? 3 : length === 1 && swing > 0.55 ? 3 : 4)
    const cells = split(beats[0].length) === 3 ? TRIPLETS : SIXTEENTHS
    if (inPhrase === 0) {
      const first = pick(cells.filter((c) => c.includes('snare'))) // the snare leads, the toms answer
      ideas = [first, pick(cells.filter((c) => c !== first))]
    }
    const growth = phraseBars > 1 ? inPhrase / (phraseBars - 1) : 1
    const loud = 60 + 18 * growth + 10 * (n / turn.length)
    const hits: DrumHit[] = beats.flatMap(({ at }, i): DrumHit[] => (i % 2 ? [[at, 'hhPedal', 70]] : []))
    if (n === 0) hits.push([0, 'crash', 84], [0, 'kick', 84])
    const running = inPhrase === phraseBars - 1 ? Math.max(1, Math.ceil(beats.length / 2)) : 0
    beats.forEach(({ at, length }, i) => {
      if (n === 0 && i === 0) return
      const run = i >= beats.length - running
      // Room to breathe, less of it as the phrase goes on
      if (!run && chance(0.24 - 0.12 * growth)) return
      const parts = split(length)
      const idea = run ? pick(RUNS[parts]) : ideas[i % 4 === 3 ? 1 : 0]
      idea.slice(0, parts).forEach((drum, k) => {
        // Exactly half a beat would be swung
        if (drum) hits.push([at + (k * length) / parts + (k ? 1e-4 : 0), drum, Math.round(loud + (k === 0 ? 12 : 0) + (run ? 3 * k : 0))])
      })
    })
    return hits
  })
}
