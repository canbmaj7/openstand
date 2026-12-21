import { describe, expect, test } from 'vitest'
import { chordToHarmony } from '../src/formats/musicxmlChords'
import { chordTones, closeVoicingTones, parseChord, rootlessVoicings } from '../src/music/chords'

const NOTES: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }

// What the piano may and may not play (the bass has the root) on chords with something unusual in them
const CASES: [symbol: string, plays: string, never: string][] = [
  ['C^7b5', 'E Gb B', 'G'],
  ['C^7#11', 'E Gb B', 'F'],
  ['C^13', 'E A B', 'Bb'],
  ['C-#5', 'Eb Ab', 'G Bb'],
  ['C-7#5', 'Eb Ab Bb', 'G'],
  ['C-11', 'Eb F Bb', 'E'],
  ['C+', 'E Ab', 'G Bb'],
  ['C+7', 'E Ab Bb', 'G'],
  ['Cadd2', 'D E G', 'A Bb'],
  ['C-add2', 'D Eb G', 'Bb'],
  ['C7b5', 'E Gb Bb', 'G'],
  ['C7b9', 'Db E Bb', 'D A'],
  ['C13b9', 'Db E A Bb', 'D'],
  ['C7#9', 'Eb E Bb', 'D A'],
  ['C11', 'D F Bb', 'E'],
  ['C9sus', 'D F Bb', 'E'],
  ['C13sus', 'F A Bb', 'E'],
  ['C7susb9', 'Db F Bb', 'D E'],
  ['C7susb9b13', 'Db F Ab Bb', 'D E G'],
]

describe('voicings play the notes the symbol asks for', () => {
  test.each(CASES)('%s', (symbol, plays, never) => {
    const chord = parseChord(symbol)!
    const pcs = (names: string) => names.split(' ').map((n) => NOTES[n])
    for (const voicing of rootlessVoicings(chord)) {
      expect(voicing, symbol).toEqual([...voicing].sort((a, b) => a - b))
      const heard = voicing.map((i) => i % 12)
      for (const pc of pcs(plays)) expect(heard, symbol).toContain(pc)
      for (const pc of pcs(never)) expect(heard, symbol).not.toContain(pc)
    }
  })

  test('the bass and close voicings follow an altered fifth too', () => {
    expect(chordTones(parseChord('C^7b5')!)).toEqual([0, 4, 6, 11])
    expect(chordTones(parseChord('C-7#5')!)).toEqual([0, 3, 8, 10])
    expect(closeVoicingTones(parseChord('C-#5')!)).toEqual([0, 3, 8])
    expect(closeVoicingTones(parseChord('C+')!)).toEqual([0, 4, 8])
    expect(closeVoicingTones(parseChord('Co')!)).toEqual([0, 3, 6])
    expect(closeVoicingTones(parseChord('C9sus')!)).toEqual([0, 5, 7, 10])
  })

  test('C11 is still an eleventh chord in MusicXML', () => {
    expect(chordToHarmony('C11', 0, 0)).toMatchObject({ kind: 'dominant-11th' })
  })
})
