// What the player plays: the key they read in, and which part of the band they take over.

import type { InstrumentId } from './instrument'

export const PLAYERS = ['piano', 'guitar', 'bass', 'drums', 'voice', 'flute', 'trumpet', 'clarinet', 'tenor', 'soprano', 'alto', 'baritone', 'trombone'] as const
export type PlayerInstrument = (typeof PLAYERS)[number]

const READS_IN: Partial<Record<PlayerInstrument, InstrumentId>> = {
  trumpet: 'Bb',
  clarinet: 'Bb',
  tenor: 'Bb',
  soprano: 'Bb',
  alto: 'Eb',
  baritone: 'Eb',
}

export interface PlayerSetup {
  instrument: InstrumentId
  muted: { bass: boolean; comp: boolean; drums: boolean }
}

/** The band leaves out the part the player takes. */
export function playerSetup(player: PlayerInstrument): PlayerSetup {
  return {
    instrument: READS_IN[player] ?? 'C',
    muted: { bass: player === 'bass', comp: player === 'piano' || player === 'guitar', drums: player === 'drums' },
  }
}

const KEY = 'openstand:i-play'

export function loadPlayer(): PlayerInstrument | null {
  try {
    const saved = localStorage.getItem(KEY)
    return PLAYERS.find((p) => p === saved) ?? null
  } catch {
    return null
  }
}

export function savePlayer(player: PlayerInstrument | null): void {
  try {
    if (player) localStorage.setItem(KEY, player)
    else localStorage.removeItem(KEY)
  } catch {
    // Storage may be disabled in private browsing
  }
}

/** Who plays with the player: the band without their part, or only some of it. */
export const BACKINGS = ['band', 'rhythm', 'bass', 'chords', 'click'] as const
export type Backing = (typeof BACKINGS)[number]
type BandParts = Record<'bass' | 'comp' | 'pad' | 'second' | 'drums', boolean>

export function backingMuted(backing: Backing, player: PlayerInstrument | null): BandParts {
  const without = (bass: boolean, chords: boolean, drums: boolean): BandParts => ({ bass, comp: chords, pad: chords, second: chords, drums })
  switch (backing) {
    case 'rhythm':
      return without(false, true, false)
    case 'bass':
      return without(false, true, true)
    case 'chords':
      return without(true, false, true)
    case 'click':
      return without(true, true, true)
    default:
      return { ...without(false, false, false), ...(player && playerSetup(player).muted) }
  }
}

/** The choice that sounds as the mixer is now, or the whole band, which is without the player's own part. */
export function backingOf(muted: Pick<BandParts, 'bass' | 'comp' | 'drums'>, player: PlayerInstrument | null): Backing {
  const own = player && playerSetup(player).muted
  if (own && own.bass === muted.bass && own.comp === muted.comp && own.drums === muted.drums) return 'band'
  const only = (['rhythm', 'bass', 'chords', 'click'] as const).find((b) => {
    const m = backingMuted(b, null)
    return m.bass === muted.bass && m.comp === muted.comp && m.drums === muted.drums
  })
  return only ?? 'band'
}
