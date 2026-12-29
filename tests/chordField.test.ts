import { expect, test } from 'vitest'
import { changeLength, chordAt, toggleSmall, type FieldEdit } from '../src/music/chordField'

const four = [4, 4] as const
// "|" marks the cursor
const at = (marked: string) => [marked.replaceAll('|', ''), marked.indexOf('|')] as const
const show = (text: string, edit: FieldEdit | null) => {
  if (!edit) return null
  const next = text.slice(0, edit.from) + edit.text + text.slice(edit.to)
  return `${next.slice(0, edit.caret)}|${next.slice(edit.caret)}`
}
const small = (marked: string) => show(at(marked)[0], toggleSmall(...at(marked)))
const longer = (marked: string, by: 1 | -1 = 1, time: readonly [number, number] = four) =>
  show(at(marked)[0], changeLength(...at(marked), by, time as [number, number]))

test('finds the chord at the cursor', () => {
  expect(chordAt('Dm7 G7', 1)).toEqual([0, 3])
  expect(chordAt('Dm7 G7 ', 7)).toEqual([4, 6])
  expect(chordAt('', 0)).toBeNull()
  expect(chordAt('NC', 2)).toBeNull()
})

test('writes a chord small and back', () => {
  expect(small('Dm7 G7|')).toBe('Dm7 ~G7|')
  expect(small('Dm7 ~G7|')).toBe('Dm7 G7|')
  expect(small('D|m7 G7')).toBe('~D|m7 G7')
  expect(small('| ')).toBeNull()
})

test('a beat goes from one chord to its neighbour', () => {
  expect(longer('Dm7| G7')).toBe('Dm7:3| G7:1')
  expect(longer('Dm7 G7|')).toBe('Dm7:1 G7:3|')
  expect(longer('Dm7:3| G7:1', -1)).toBe('Dm7| G7')
  expect(longer('Dm7 / / G7|')).toBe('Dm7 G7|')
  expect(longer('Dm7:3| G7:1')).toBeNull() // nothing would be left
  expect(longer('Cmaj7|')).toBeNull()
  expect(longer('Dm7 Q9|')).toBeNull()
  expect(longer('Am7| D7', 1, [3, 4])).toBeNull() // two beats and one already
  expect(longer('Am7 D7|', 1, [3, 4])).toBe('Am7:1 D7:2|')
})
