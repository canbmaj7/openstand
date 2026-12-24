import { expect, test } from 'vitest'
import { textToChart } from '../src/formats/chartText'
import { parseIrealLinks } from '../src/formats/ireal'
import { irealFile, irealForumCode, irealLink } from '../src/formats/irealWrite'
import { emptyChart } from '../src/music/edit'

const chart = { ...textToChart('Cmaj7 | Am /G /F# | Dm7 | G7 |', emptyChart()).chart, title: "You'll Never Know <1>", composer: 'Harry Warren' }
const titles = (text: string) => parseIrealLinks(text).map((list) => list.charts.map((c) => c.title))
const music = (text: string) => parseIrealLinks(text)[0].charts[0].bars.map((b) => b.chords.map((c) => c.symbol))

test('a bass note alone keeps the chord before it', () => {
  expect(chart.bars[1].chords.map((c) => c.symbol)).toEqual(['A-', 'A-/G', 'A-/F#'])
  expect(textToChart('/G | C |', emptyChart()).errors[0].message).toContain('Write a chord before')
})

test('a title with an apostrophe does not cut the link short, whatever is around it', () => {
  const raw = irealLink([chart]).replace(/%27/g, "'")
  for (const text of [raw, `<a href="${raw}">x</a>`, `see ${raw} and more`, `'${irealLink([chart])}'`, `${raw}'`]) expect(titles(text), text).toEqual([[chart.title]])
  expect(music(`<a href='${irealLink([chart])}'>x</a>`)).toEqual(chart.bars.map((b) => b.chords.map((c) => c.symbol)))
})

test('a playlist goes into a file and comes back, and a tune into a forum post', () => {
  const file = irealFile([chart, { ...chart, title: 'Two' }], 'Bob & Al\'s "gig"')
  expect(titles(file)).toEqual([[chart.title, 'Two']])
  expect(parseIrealLinks(file)[0].name).toBe('Bob & Al\'s "gig"')
  expect(titles(irealForumCode(chart))).toEqual([[chart.title]])
})
