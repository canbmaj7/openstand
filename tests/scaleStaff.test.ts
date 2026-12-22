import { expect, test } from 'vitest'
import { scaleNoteNames, scalesForChord } from '../src/music/scales'
import { scaleOnStaff } from '../src/music/scaleStaff'
import { parseChord } from '../src/music/chords'

const major = [0, 2, 4, 5, 7, 9, 11]

test('C major starts on the ledger line below the treble staff', () => {
  const notes = scaleOnStaff(0, major, ['C', 'D', 'E', 'F', 'G', 'A', 'B'], 'treble')
  expect(notes.map((n) => n.step)).toEqual([-2, -1, 0, 1, 2, 3, 4, 5])
  expect(notes.every((n) => n.accidental === null)).toBe(true)
})

test('and in the second space of the bass staff', () => {
  expect(scaleOnStaff(0, major, ['C', 'D', 'E', 'F', 'G', 'A', 'B'], 'bass')[0].step).toBe(3)
})

test('a line used twice gets a natural, B# and Cb stay by their letter', () => {
  const notes = scaleOnStaff(6, [0, 1], ['Gb', 'G'], 'treble')
  expect(notes.map((n) => n.accidental)).toEqual([-1, 0, -1])
  const cb = scaleOnStaff(6, major, ['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F'], 'treble')
  expect(cb.map((n) => n.step)).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
})

test('every scale of every chord climbs and stays near the staff', () => {
  for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
    for (const quality of ['^7', '7', '-7', 'h7', 'o7', '7alt', '7b9', '-6'])
      for (const clef of ['treble', 'bass'] as const) {
        const chord = parseChord(root + quality)!
        for (const scale of scalesForChord(chord)) {
          const notes = scaleOnStaff(chord.root, scale.intervals, scaleNoteNames(chord.root, scale, root), clef)
          notes.forEach((n, i) => i && expect(n.step, `${root}${quality} ${scale.id}`).toBeGreaterThanOrEqual(notes[i - 1].step))
          expect(notes.at(-1)!.step - notes[0].step).toBe(7)
          expect(notes[0].step).toBeGreaterThanOrEqual(-4)
          expect(notes.at(-1)!.step).toBeLessThanOrEqual(12)
        }
      }
})
