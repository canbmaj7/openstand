import { expect, test } from 'vitest'
import { chordsMore, LEAST_FIT, MOST_FIT, MOST_FIT_WRITING, sheetFit, SHEET_WIDTH } from '../src/ui/useSheetFit'

test('the sheet is as large as the narrower of the two ways allows', () => {
  expect(sheetFit({ w: SHEET_WIDTH, h: 2000 }, 1000)).toBe(1)
  expect(sheetFit({ w: SHEET_WIDTH / 2, h: 2000 }, 1000)).toBe(0.5)
  expect(sheetFit({ w: 3000, h: 700 }, 1000)).toBeCloseTo(0.7)
  expect(sheetFit({ w: 5000, h: 5000 }, 1000)).toBe(MOST_FIT)
})

test('a very long tune stays readable and scrolls, but is never wider than its place', () => {
  expect(sheetFit({ w: 1200, h: 500 }, 4000)).toBe(LEAST_FIT)
  expect(sheetFit({ w: 300, h: 500 }, 4000)).toBeCloseTo(1 / 3)
})

test('the chords of a long tune are larger in its wide bars, to a limit', () => {
  expect(chordsMore(SHEET_WIDTH, 1)).toBe(1)
  expect(chordsMore(SHEET_WIDTH * 0.6, 0.5)).toBeCloseTo(1.2)
  expect(chordsMore(SHEET_WIDTH * 1.5, 0.5)).toBe(1.3)
})

test('while a tune is written its sheet keeps to a usual size, and is still seen whole', () => {
  expect(sheetFit({ w: 1380, h: 870 }, 250, MOST_FIT_WRITING)).toBe(MOST_FIT_WRITING)
  expect(sheetFit({ w: 1380, h: 870 }, 1140, MOST_FIT_WRITING)).toBeCloseTo(0.763)
  for (const fit of [0.9, 0.8, 0.7]) expect(chordsMore(1080, fit, MOST_FIT_WRITING) * fit).toBeCloseTo(0.9) // chords stay as large as rows are added
})
