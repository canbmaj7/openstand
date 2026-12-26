import { BALANCE } from './balance'
import { afroCuban } from './library/afro-cuban'
import { bachata } from './library/bachata'
import { frevo, ijexa, maracatu, xaxado, xote } from './library/brazil'
import { baiao } from './library/baiao'
import { ballad } from './library/ballad'
import { bluegrass } from './library/bluegrass'
import { chicagoShuffle, flatTire, jumpBlues, rhumbaBlues, texasShuffle } from './library/blues'
import { bolero } from './library/bolero'
import { bossaNova } from './library/bossa-nova'
import { calypso } from './library/calypso'
import { chaCha } from './library/cha-cha'
import { choro } from './library/choro'
import { country } from './library/country'
import { cumbia } from './library/cumbia'
import { disco } from './library/disco'
import { evenEighths } from './library/even-eighths'
import { funk } from './library/funk'
import { gospel } from './library/gospel'
import { gypsyJazz } from './library/gypsy-jazz'
import { hipHop } from './library/hip-hop'
import { jazzWaltz } from './library/jazz-waltz'
import { mediumSwing } from './library/medium-swing'
import { merengue } from './library/merengue'
import { partidoAlto } from './library/partido-alto'
import { popRock } from './library/pop-rock'
import { reggae } from './library/reggae'
import { rock128 } from './library/rock-12-8'
import { samba } from './library/samba'
import { secondLine } from './library/second-line'
import { shuffle } from './library/shuffle'
import { ska } from './library/ska'
import { slowBlues } from './library/slow-blues'
import { smoothJazz } from './library/smooth-jazz'
import { soul } from './library/soul'
import { swingTwoFour } from './library/swing-two-four'
import { tango } from './library/tango'
import { upTempoSwing } from './library/up-tempo-swing'
import { bossaSwing, electricBossa, latinJazz, latinSwing, sonMontuno23, sonMontuno32 } from './library/more-latin'
import { balladDoubleTime, balladEven, evenSixteenths, house, rnb, rock, slowRock } from './library/more-straight'
import { mediumUpSwing, newOrleansSwing, slowSwing, tradJazz } from './library/more-swing'
import { balladMelodic, cool, evenOpen, glamFunk, guitarTrio, longNotes, soulJazz, virtualFunk } from './library/more-feels'
import { danzon, guaguanco, guajira, mambo, salsa23, salsa32, songo, timba } from './library/salsa'
import { SECOND } from './second'
import type { StyleDefinition } from './types'

const LIBRARY: StyleDefinition[] = [
  mediumSwing,
  slowSwing,
  mediumUpSwing,
  swingTwoFour,
  upTempoSwing,
  guitarTrio,
  cool,
  ballad,
  balladMelodic,
  balladEven,
  balladDoubleTime,
  longNotes,
  jazzWaltz,
  gypsyJazz,
  tradJazz,
  newOrleansSwing,
  secondLine,
  evenEighths,
  evenOpen,
  evenSixteenths,
  soulJazz,
  latinJazz,
  latinSwing,
  bossaNova,
  electricBossa,
  bossaSwing,
  samba,
  partidoAlto,
  baiao,
  xote,
  xaxado,
  maracatu,
  frevo,
  ijexa,
  choro,
  afroCuban,
  sonMontuno23,
  sonMontuno32,
  salsa23,
  salsa32,
  mambo,
  guaguanco,
  guajira,
  danzon,
  songo,
  timba,
  bolero,
  tango,
  chaCha,
  bachata,
  merengue,
  cumbia,
  calypso,
  popRock,
  rock,
  slowRock,
  smoothJazz,
  disco,
  funk,
  glamFunk,
  virtualFunk,
  soul,
  rnb,
  house,
  hipHop,
  gospel,
  shuffle,
  chicagoShuffle,
  texasShuffle,
  flatTire,
  jumpBlues,
  rhumbaBlues,
  slowBlues,
  rock128,
  reggae,
  ska,
  country,
  bluegrass,
]

export const STYLES: StyleDefinition[] = LIBRARY.map((style) => ({
  ...style,
  ...(SECOND[style.id] ? { second: SECOND[style.id] } : {}),
  ...(BALANCE[style.id] ? { balance: BALANCE[style.id] } : {}),
}))

export function getStyle(id: string): StyleDefinition {
  return STYLES.find((s) => s.id === id) ?? STYLES[0]
}

export type { StyleDefinition } from './types'
