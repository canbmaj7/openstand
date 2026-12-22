import { expect, test } from 'vitest'
import { chordSpellLabel } from '../src/music/chords'
import { shownChord } from '../src/music/spelling'

const label = (symbol: string, semitones: number, key: number, minor = false) =>
  chordSpellLabel(shownChord(symbol, semitones, key, minor)!, (key + semitones + 12) % 12)

test('chords are shown as written, and keep their function in another key', () => {
  expect(label('F#o7', 0, 0)).toBe('F#o7')
  expect(label('Gb7', 0, 0)).toBe('Gb7')
  expect(label('F#o7', 3, 0)).toBe('Ao7')
  expect(label('F#o7', 5, 0)).toBe('Bo7')
  expect(label('F#o7', 7, 0)).toBe('C#o7')
  expect(label('D7/F#', 2, 7)).toBe('E7/G#')
  expect(label('Ah7', 2, 7, true)).toBe('Bh7')
  expect(label('Db7', 1, 0)).toBe('D7') // not Ebb7
  expect(label('C#h7', 11, 9)).toBe('Ch7')
})

test('every chord names the note it plays, in all keys', () => {
  const pc = (name: string) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[name[0]]! + (name[1] === '#' ? 1 : name[1] === 'b' ? 11 : 0)
  for (let key = 0; key < 12; key++)
    for (let semitones = -11; semitones < 12; semitones++)
      for (const root of ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B', 'Cb', 'E#']) {
        const chord = shownChord(`${root}7`, semitones, key)!
        expect(pc(chord.spelled!.root) % 12, `${root} ${key} ${semitones}`).toBe(chord.root)
      }
})
