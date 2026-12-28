import { parseChord, type Chord, readableSuffix } from './chords'
import { formatChordRoot, type ChordNames } from './degrees'

export type ChordFont = 'Handwritten' | 'Plain'

export const CHORD_FONT_KEY = 'openstand:chord-font'

export function isChordFont(value: unknown): value is ChordFont {
  return value === 'Handwritten' || value === 'Plain'
}

export function loadChordFont(): ChordFont {
  try {
    if (typeof localStorage === 'undefined') return 'Handwritten'
    const saved = localStorage.getItem(CHORD_FONT_KEY)
    return isChordFont(saved) ? saved : 'Handwritten'
  } catch {
    return 'Handwritten'
  }
}

export interface ChordParts {
  root: string
  accidental: string
  quality: string
  extensions: string
  bass: string
}

export function accidentalPlain(a: string): string {
  return a === 'b' ? '♭' : a === '#' ? '♯' : ''
}

export function typesetPlain(suffix: string): { quality: string; extensions: string } {
  const s = suffix
    .replace('ø', 'h')
    .replace('Δ', '^')
    .replace(/^(min|mi|m)(?!aj)/, '-')
    .replace(/^maj7?/, '^7')
    .replace(/^dim/, 'o')
    .replace(/^aug/, '+')

  const match = /^([-^ho+])?(\d+)?(.*)$/.exec(s) ?? ['', '', '', s]
  const markerType = match[1] ?? ''
  const num = match[2] ?? ''
  const rawExt = match[3] ?? ''

  let extensions = rawExt
    .replace(/\^7?/g, 'Δ7')
    .replace(/b/g, '♭')
    .replace(/#/g, '♯')

  let quality = ''
  if (markerType === 'h') {
    quality = num ? 'm' + num : 'm7'
    extensions = '♭5' + extensions
  } else if (markerType === '^') {
    quality = 'Δ' + (num || '7')
  } else if (markerType === '-') {
    quality = 'm' + num
  } else if (markerType === 'o') {
    quality = '°' + num
  } else if (markerType === '+') {
    quality = '+' + num
  } else {
    quality = num
  }

  return { quality, extensions }
}

/** Quality written out in letters: m7, maj7, m7♭5, dim7, aug. */
export function typesetLetters(suffix: string): { quality: string; extensions: string } {
  const { quality, extensions } = typesetPlain(suffix)
  const long = (s: string) => s.replace(/Δ/g, 'maj').replace(/^°/, 'dim').replace(/^\+(?!\d*$)/, 'aug').replace(/^\+/, 'aug')
  // A minor chord with a major seventh reads m(maj7)
  return { quality: long(quality), extensions: quality === 'm' ? extensions.replace(/Δ(\d*)/, '(maj$1)') : long(extensions) }
}

export function plainChordParts(
  chord: Chord,
  keyPc = 0,
  chordNames: ChordNames = 'letters',
  minor = false,
  letters = false,
): ChordParts {
  const rootParts = formatChordRoot(chord.root, keyPc, minor, chordNames, chord.spelled?.root)
  const root = rootParts.root
  const accidental = accidentalPlain(rootParts.accidental)
  const { quality, extensions } = (letters ? typesetLetters : typesetPlain)(chord.suffix)
  let bass = ''
  if (chord.bass !== chord.root) {
    const bassParts = formatChordRoot(chord.bass, keyPc, minor, chordNames, chord.spelled?.bass)
    const bassAcc = accidentalPlain(bassParts.accidental)
    bass = bassParts.accidentalBefore ? `${bassAcc}${bassParts.root}` : `${bassParts.root}${bassAcc}`
  }
  return { root, accidental, quality, extensions, bass }
}

export function plainChordText(
  chord: Chord | string,
  keyPc = 0,
  chordNames: ChordNames = 'letters',
  minor = false,
): string {
  const c = typeof chord === 'string' ? parseChord(chord) : chord
  if (!c) return typeof chord === 'string' ? chord : ''
  const parts = plainChordParts(c, keyPc, chordNames, minor)
  const bassPart = parts.bass ? `/${parts.bass}` : ''
  const rootPart = chordNames === 'letters' ? `${parts.root}${parts.accidental}` : `${parts.accidental}${parts.root}`
  return `${rootPart}${parts.quality}${parts.extensions}${bassPart}`
}

/** A chord as a screen reader says it. */
export function chordAriaLabel(
  chord: Chord,
  keyPc: number,
  minor: boolean,
  chordNames: ChordNames,
  includeBass: boolean,
): string {
  const rootParts = formatChordRoot(chord.root, keyPc, minor, chordNames, chord.spelled?.root)
  const rootText = rootParts.accidentalBefore
    ? `${rootParts.accidental}${rootParts.root}`
    : `${rootParts.root}${rootParts.accidental}`
  const bassParts = includeBass && chord.bass !== chord.root ? formatChordRoot(chord.bass, keyPc, minor, chordNames, chord.spelled?.bass) : null
  const bassText = bassParts
    ? `/${bassParts.accidentalBefore ? `${bassParts.accidental}${bassParts.root}` : `${bassParts.root}${bassParts.accidental}`}`
    : ''
  return `${rootText}${readableSuffix(chord.suffix)}${bassText}`
}
