import { expect, test } from 'vitest'
import { columnGrid, visibleColumns } from '../src/ui/listColumns'

test('columns go one at a time as the list gets narrower, the tempo first', () => {
  expect(visibleColumns(500, {})).toEqual(['title', 'composer', 'style', 'tempo', 'key'])
  expect(visibleColumns(430, {})).toEqual(['title', 'composer', 'style', 'key'])
  expect(visibleColumns(330, {})).toEqual(['title', 'composer', 'key'])
  expect(visibleColumns(220, {})).toEqual(['title', 'key'])
})

test('what the list is sorted by stays, and a widened column takes its room from the last ones', () => {
  expect(visibleColumns(220, {}, ['tempo'])).toEqual(['title', 'tempo', 'key'])
  expect(visibleColumns(500, { composer: 260 })).toEqual(['title', 'composer', 'key'])
  expect(columnGrid(['title', 'composer', 'key'], { composer: 260 })).toBe('minmax(0, 35fr) minmax(60px, 260px) 38px')
})
