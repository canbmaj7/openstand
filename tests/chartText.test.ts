import { buildTimeline } from '../src/engine/timeline'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { chartToText, textToChart } from '../src/formats/chartText'
import { readLibrary } from '../src/library/tuneLibrary'
import { emptyChart } from '../src/music/edit'

const read = (text: string, base = emptyChart()) => textToChart(text, base)
const symbols = (text: string) => read(text).chart.bars.map((bar) => bar.chords.map((c) => c.symbol))

test('sections, repeats, endings, meters and marks', () => {
  const { chart, errors } = read('[A] 3/4 Dm7 | G7\n{ Cmaj7 | 1. A7 }3x 2. Cmaj7 "D.C. al Fine" ||\n[Intro] 4/4 fermata F6 "softly" |]')
  expect(errors).toEqual([])
  expect(chart.time).toEqual([3, 4])
  expect(chart.bars).toMatchObject([
    { section: 'A', rowStart: true, chords: [{ symbol: 'D-7', beats: 3 }] },
    { chords: [{ symbol: 'G7' }] },
    { repeatStart: true, rowStart: true },
    { ending: 1, repeatEnd: true, repeatTimes: 3 },
    { ending: 2, directive: 'D.C. al Fine', barline: 'double' },
    { section: 'i', time: [4, 4], fermata: true, comment: 'softly', barline: 'final', chords: [{ beats: 4 }] },
  ])
})

test('held beats, repeated bars, small and alternate chords', () => {
  const { chart } = read('C / / G7 | % | . | / G7 | ~D7 C7(Gb7) | | F')
  expect(chart.bars.map((b) => b.chords)).toEqual([
    [{ symbol: 'C', beats: 3 }, { symbol: 'G7', beats: 1 }],
    [{ symbol: 'C', beats: 3 }, { symbol: 'G7', beats: 1 }],
    [],
    [{ symbol: 'G7', beats: 2 }, { symbol: 'G7', beats: 2 }],
    [{ symbol: 'D7', small: true, beats: 2 }, { symbol: 'C7', alt: 'Gb7', beats: 2 }],
    [],
    [{ symbol: 'F', beats: 4 }],
  ])
})

test('barlines are forgiving', () => {
  expect(symbols('| C | F |\n| G |')).toEqual([['C'], ['F'], ['G']])
  expect(symbols('{ C | F | }\n| G ||')).toEqual([['C'], ['F'], ['G']])
  expect(read('C | }').chart.bars[0].repeatEnd).toBe(true)
})

test('mistakes are reported with their line', () => {
  expect(read('C | D\nHm7 | G').errors).toMatchObject([{ line: 2 }])
  expect(read('[Nothing] C').errors).toMatchObject([{ line: 1 }])
  expect(read('17/4 C').errors).toMatchObject([{ line: 1 }])
  expect(read('% | C').errors).toHaveLength(1)
  expect(read('').errors).toHaveLength(1)
})

test('lyrics stay with their bars', () => {
  const base = read('C | F | G | C').chart
  base.bars[1].lyrics = 'two'
  base.bars[2].lyrics = 'three'
  const text = chartToText(base)
  expect(read(`Am | ${text}`, base).chart.bars.map((b) => b.lyrics)).toEqual([undefined, undefined, 'two', 'three', undefined])
  expect(read(text.replace('F', 'Fmaj7'), base).chart.bars.map((b) => b.lyrics)).toEqual([undefined, 'two', 'three', undefined])
})

// A missing final barline is added; m7b5 and ø7 are one chord, and so are add2 and add9
const bars = (text: string) => text.replaceAll('m7b5', 'ø7').replaceAll('add2', 'add9').replaceAll('|]', '|').split(/[|\n]|(?<=\}\S*) /).map((bar) => bar.trim()).filter(Boolean)

test('every tune of the library reads back from its text', async () => {
  const tunes = await readLibrary(readFileSync('public/library/tunes.txt', 'utf8'))
  const wrong: string[] = []
  for (const { chart } of tunes) {
    const text = chartToText(chart)
    // Rows aren't compared: one of more than eight bars is broken up. Read over an empty chart, so nothing can be taken from the original
    const back = textToChart(text, { ...emptyChart(), title: chart.title })
    const again = bars(chartToText(back.chart))
    const at = bars(text).findIndex((line, i) => line !== again[i])
    if (back.errors.length || at >= 0) wrong.push(`${chart.title}: ${back.errors[0]?.message ?? `${bars(text)[at]} → ${again[at]}`}`)
  }
  expect(wrong.slice(0, 60)).toEqual([])
}, 60_000)

test('a chord no one can read stays in the chart, and the band rests on it', () => {
  const { chart, errors } = textToChart('Dm7 | Hz9 | G7 |]', emptyChart())
  expect(chart.bars[1].chords[0].symbol).toBe('Hz9')
  expect(errors).toEqual([{ line: 1, message: 'Can\'t read "Hz9"', kept: true }])
  expect(chartToText(chart)).toContain('Hz9')
  expect(() => buildTimeline(chart, 0, 1)).not.toThrow()
})
