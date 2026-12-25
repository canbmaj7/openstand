import { expect, test } from 'vitest'
import { textToChart } from '../src/formats/chartText'
import { emptyChart } from '../src/music/edit'
import { repeatSigns } from '../src/music/repeatedBars'

const signs = (text: string) => [...repeatSigns(textToChart(text, emptyChart()).chart.bars)]

test('a repeated bar, and a repeated pair of bars', () => {
  expect(signs('Dm7 | Dm7 | G7 | C |')).toEqual([[1, 'one']])
  expect(signs('Dm7 | G7 | Dm7 | G7 |')).toEqual([[2, 'two'], [3, 'covered']])
})

test('a sign never looks back over a section, a barline or a jump', () => {
  expect(signs('Dm7 || Dm7 | G7 | C |')).toEqual([])
  expect(signs('[A] Dm7 | G7 | [B] Dm7 | G7 |')).toEqual([])
  expect(signs('{ Dm7 } Dm7 | G7 |')).toEqual([])
})
