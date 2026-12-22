import { expect, test } from 'vitest'
import { chartToFile, parseChartFile } from '../src/formats/chartFile'
import { parseMusic } from '../src/formats/ireal'
import { chartToMusic } from '../src/formats/irealWrite'
import { chartId } from '../src/library/db'
import type { Chart } from '../src/music/chart'

const read = (music: string) => parseMusic(music, [4, 4]).bars.map((b) => b.gap)
const chartOf = (music: string): Chart => ({
  format: 'openstand-chart', version: 1, title: 'Gap', style: 'medium-swing', key: 0, bpm: 120, time: [4, 4],
  bars: parseMusic(music, [4, 4]).bars,
})

test('space above a row is read where it is written', () => {
  expect(read('[*AT44C   |F   ]YY[*BG   |C   Z')).toEqual([undefined, undefined, 2, undefined])
  expect(read('[T44C   Y|F   Z')).toEqual([undefined, 1])
  expect(read('[T44C   |x   Y|F   Z')).toEqual([undefined, undefined, 1])
  expect(read('[T44C   |YYYYYF   Z')).toEqual([undefined, 3])
})

test('it survives an iReal link and a chart file', () => {
  const chart = chartOf('[*AT44C   |F   ]YY[*BG   |C   Y|D   Z')
  expect(chartOf(chartToMusic(chart)).bars).toEqual(chart.bars)
  expect(parseChartFile(chartToFile(chart)).bars).toEqual(chart.bars)
  const wrong = { ...chart, bars: [{ ...chart.bars[0], gap: 9 }] }
  expect(() => parseChartFile(JSON.stringify(wrong))).toThrow(/gap/)
})

test('a tune imported before space was read is still the same tune', async () => {
  expect(await chartId(chartOf('[T44C   |YF   Z'))).toBe(await chartId(chartOf('[T44C   |F   Z')))
})
