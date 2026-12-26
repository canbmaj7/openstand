// How far, in decibels, a part plays from the way its style is written, so that no instrument is lost or in
// the way: measured on every style (each part alone, by loudness) against the medium swing trio.
// Only the styles that stood out are here.

import type { StyleBalance } from './types'

export const BALANCE: Record<string, StyleBalance> = {
  // The chords covered the bass
  calypso: { comp: -3 },
  'cha-cha': { comp: -2.5 },
  'second-line': { comp: -2, drums: -1.5 },
  'son-montuno-2-3': { comp: -2 },
  'son-montuno-3-2': { comp: -2 },
  'salsa-2-3': { comp: -1.5 },
  'salsa-3-2': { comp: -1.5 },
  timba: { comp: -1 },
  guaguanco: { comp: -1.5 },
  'afro-cuban': { comp: -2.5 },
  'rock-12-8': { comp: -1.5 },
  house: { comp: -2, drums: -2 },
  'smooth-jazz': { comp: -2 },
  tango: { comp: -4 },
  gospel: { comp: -1.5 },
  // The chords were lost behind the bass
  bachata: { comp: 2.5 },
  'chicago-shuffle': { comp: 1.5 },
  'texas-shuffle': { comp: 5 },
  'flat-tire': { comp: 3 },
  'jump-blues': { comp: 1.5 },
  'rhumba-blues': { comp: 5 },
  ballad: { comp: 2, drums: 4 },
  'ballad-even': { comp: 2, drums: 3 },
  'ballad-double-time': { comp: 2, drums: 2 },
  'ballad-melodic': { comp: 4, drums: 5 },
  'long-notes': { comp: 4, drums: 5 },
  'even-8ths-open': { comp: 2 },
  choro: { comp: 2.5 },
  'partido-alto': { comp: 4 },
  samba: { comp: 4 },
  baiao: { comp: 1.5 },
  xote: { comp: 5 },
  xaxado: { comp: 5.5 },
  maracatu: { comp: 2 },
  frevo: { comp: 6, drums: -2 },
  ijexa: { comp: 3.5 },
  'up-tempo-swing': { comp: 2 },
  // Drums
  bolero: { drums: 2 },
  'electric-bossa': { drums: 1.5 },
  cumbia: { drums: 2 },
  rock: { drums: -3 },
}
