// The OpenStand style format.
//
// A style is plain data: new styles can be added without touching the engine.
// Positions are in beats (0 = start of the bar or chord). x.5 positions are
// off-beat eighths and are moved to the swing position automatically.

import type { DrumName } from './drums'

export type Position = number

export type StyleFamily = 'jazz' | 'latin' | 'pop' | 'funk' | 'world'

// Degrees used in bass patterns, relative to the chord's bass note
// R: root, 8: root an octave up, 3/5/7: chord tones above, 6: major sixth above,
// 5-: fifth below, app: half-step approach to the next chord's root, next: that root itself, ahead of its chord
export type BassTone = 'R' | '8' | '3' | '5' | '6' | '5-' | '7' | 'app' | 'next'

export interface BassNote {
  at: Position
  dur: number
  tone: BassTone
  vel?: number
}

// Alternative patterns by chord length in beats; the engine picks one each time.
// Other lengths are made from the longest pattern (see engine/meter.ts); 1.5 is half a 6/8 bar.
export type ByChordLength<T> = Partial<Record<'1' | '1.5' | '2' | '3' | '4', T[]>>

export type BassPart =
  | { mode: 'walking'; program: number; range?: [number, number] }
  // asDrawn: stil atölyesinde yazıldı, sesler yazıldığı oktavda çalınır / written in the style lab: each tone keeps its octave
  | { mode: 'pattern'; program: number; range?: [number, number]; patterns: ByChordLength<BassNote[]>; asDrawn?: true }

// What a hand plays of a chord in a montuno: the lead note in octaves, or two notes between them
export type Voice = 'outer' | 'inner'

// [position, duration], and optionally the velocity and the part of the chord that is played (none: all of it)
export type CompHit = [at: Position, dur: number, vel?: number, voice?: Voice]

// A comping idea that runs over several bars, each with its own hits (none: the bar rests).
// A hit on the last off-beat (3.5 in 4/4) plays the chord of the bar that follows.
export type CompPhrase = CompHit[][]

export interface CompPart {
  program: number
  voicing: 'rootless' | 'close' | 'guitar'
  lowest?: number // no note under this one, for an instrument that starts higher
  velocity: [min: number, max: number]
  rhythms: ByChordLength<CompHit[]>
  twoBar?: CompHit[][] // optional 2-bar figures (positions 0..8) used on full 4/4 bars
  phrases?: { '3'?: CompPhrase[]; '4'?: CompPhrase[] } // by bar length; rhythms fill in where phrases don't fit
  steady?: CompPhrase // the one figure a guitar keeps to all the way, over a thumb on one and three
  anticipation?: number // probability of hitting the chord an eighth early
  asDrawn?: true // made in the style lab: each chord plays its own beats of the bar's rhythm, nothing added
  pedal?: boolean // sustain pedal held through each chord (legato piano)
}

// [position, drum, velocity, probability?, duration?]
export type DrumHit = [at: Position, drum: DrumName, vel: number, chance?: number, dur?: number]

export interface Groove {
  bars: 1 | 2
  beats?: number // length of one groove bar in beats (default 4; 3 for a waltz)
  hits: DrumHit[]
}

export interface DrumPart {
  kit: number // GS drum kit program (0 standard, 32 jazz, 40 brush)
  countIn: DrumHit[]
  grooves: {
    middle: Groove[] // middle of the form; two-bar grooves span a pair of bars
    first?: Groove[] // first bar of the form
    last?: Groove[] // last bar of the form (fill)
  }
  ending: DrumHit[]
  asDrawn?: true // made in the style lab: the grooves are played as they stand from the first chorus on
}

/** Decibels a part plays above or below its written touch. */
export interface StyleBalance {
  comp?: number
  drums?: number
}

export interface StyleDefinition {
  id: string
  name: string
  family: StyleFamily
  swing: number // position of the off-beat eighth: 0.5 straight, ~0.66 swing
  swingChosen?: true // set by the player: it stays the same at every tempo
  tempo: { default: number; min: number; max: number }
  bass: BassPart
  comp: CompPart
  second?: CompPart // another harmony instrument behind the first
  drums: DrumPart
  noFills?: true // the drummer adds no fills of their own
  balance?: StyleBalance
  // The band's other feel. 'sections': on the first and last chorus it plays every section but A (Latin on A,
  // swing on the bridge); 'choruses': there it rests. Either way the choruses in between are all its own.
  contrast?: { turns: 'sections' | 'choruses'; swing: number; bass: BassPart; comp: CompPart; drums: DrumPart }
  firstChorus?: { bass?: BassPart; drums?: DrumPart; comp?: CompPart }
}
