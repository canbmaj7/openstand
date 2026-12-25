import { expect, test } from 'vitest'
import { parseWakeDelay } from '../src/audio/wakeDelay'
import { arranged, createSetlist } from '../src/music/setlist'
import { swipeOf } from '../src/ui/useSwipe'

test('a swipe is long, quick and level', () => {
  expect(swipeOf(-120, 10, 200)).toBe(1)
  expect(swipeOf(120, -10, 200)).toBe(-1)
  expect(swipeOf(-40, 0, 200)).toBe(0)
  expect(swipeOf(-120, 90, 200)).toBe(0)
  expect(swipeOf(-120, 0, 2000)).toBe(0)
})

test('setlists keep the order they were given; new ones stand on top', () => {
  const lists = ['a', 'b', 'c', 'd'].map((id) => createSetlist(id, id))
  expect(arranged(lists, []).map((s) => s.id)).toEqual(['a', 'b', 'c', 'd'])
  expect(arranged(lists, ['c', 'a', 'gone', 'b']).map((s) => s.id)).toEqual(['d', 'c', 'a', 'b'])
})

test('only the waits on offer are taken', () => {
  expect(parseWakeDelay('1500')).toBe(1500)
  expect(parseWakeDelay('99999')).toBe(0)
  expect(parseWakeDelay(null)).toBe(0)
})
