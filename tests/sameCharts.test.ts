import { expect, test } from 'vitest'
import { sameCharts } from '../src/library/duplicates'
import type { Chart } from '../src/music/chart'
import { EXERCISES } from '../src/music/exercises'
import type { Tune } from '../src/music/songs'

const chart = EXERCISES[0].chart
const own = (id: string, of: Chart): Tune => ({ id, chart: of, source: 'own' })
const turned = Object.fromEntries(Object.entries(chart).reverse()) as unknown as Chart

test('a chart is known whatever the order of its fields and the space above its rows', () => {
  const tunes = [own('mine', chart)]
  expect(sameCharts([turned], tunes)[0]?.id).toBe('mine')
  expect(sameCharts([{ ...chart, bars: chart.bars.map((bar, i) => (i ? bar : { ...bar, gap: 2 })) }], tunes)[0]?.id).toBe('mine')
})

test('another title, tempo or chord makes another tune', () => {
  const tunes = [own('mine', chart)]
  const others = [{ ...chart, title: 'Other' }, { ...chart, bpm: chart.bpm + 1 }, { ...chart, bars: chart.bars.slice(1) }]
  expect(sameCharts(others, tunes)).toEqual([undefined, undefined, undefined])
})

test('the style of an import counts by its name in the source', () => {
  const imported = { ...chart, sourceStyle: 'Up Tempo Swing' }
  expect(sameCharts([{ ...imported, style: 'samba' }], [own('mine', imported)])[0]?.id).toBe('mine')
  expect(sameCharts([{ ...chart, style: 'samba-x' }], [own('mine', chart)])[0]).toBeUndefined()
})
