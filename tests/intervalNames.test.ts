import { expect, test } from 'vitest'
import { chordToneData, closeCompTones, parseChord, rootlessVoicings } from '../src/music/chords'
import { scaleSpelling } from '../src/music/intervalNames'
import { SCALES } from '../src/music/scales'

const notes = (symbol: string, keyPc = 0) => chordToneData(parseChord(symbol)!, keyPc).toneNames.join(' ')

test('chord tones are named by what they are to the root', () => {
  expect(notes('C7')).toBe('C E G Bb')
  expect(notes('C-7')).toBe('C Eb G Bb')
  expect(notes('G-7')).toBe('G Bb D F')
  expect(notes('Co7')).toBe('C Eb Gb A')
  expect(notes('F#h7', 4)).toBe('F# A C E')
  expect(notes('C7b9')).toBe('C E G Bb Db')
  expect(notes('A7#9')).toBe('A C# E G B#')
  expect(notes('C+')).toBe('C E G#')
  expect(notes('E7#11')).toBe('E G# B D A#')
  expect(notes('Db7', 5)).toBe('Db F Ab Cb')
})

test('a scale of seven notes has every letter once, and no double flats are written', () => {
  expect(scaleSpelling('C', SCALES.dorian.intervals).join(' ')).toBe('C D Eb F G A Bb')
  expect(scaleSpelling('F#', SCALES.ionian.intervals).join(' ')).toBe('F# G# A# B C# D# E#')
  expect(scaleSpelling('G', SCALES.altered.intervals).join(' ')).toBe('G Ab Bb Cb Db Eb F')
  expect(scaleSpelling('C', SCALES['whole-tone'].intervals).join(' ')).toBe('C D E F# G# Bb')
  expect(scaleSpelling('C', SCALES['half-whole'].intervals).join(' ')).toBe('C Db Eb E F# G A Bb')
  for (const root of ['C', 'Db', 'C#', 'Gb', 'F#', 'Ab', 'B']) {
    for (const scale of Object.values(SCALES)) expect(scaleSpelling(root, scale.intervals).join(' ')).not.toMatch(/bb|##/)
  }
})

test('a written flat sixth and a sharp eleventh with a thirteenth are played', () => {
  const minor = parseChord('C-b6')!
  expect(closeCompTones(minor)).toContain(8)
  for (const form of rootlessVoicings(minor)) expect(form.map((n) => n % 12)).toContain(8)
  expect(closeCompTones(parseChord('C13#11')!)).toEqual([4, 6, 9, 10])
})
