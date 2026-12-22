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

export function savePlayer(player: PlayerInstrument): void {
  try {
    localStorage.setItem(KEY, player)
  } catch {
    // Storage may be disabled in private browsing
  }
}
