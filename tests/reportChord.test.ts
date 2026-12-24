import { expect, test } from 'vitest'
import { OPENING_TUNE } from '../src/library/openingTune'
import { reportUrl } from '../src/ui/reportChord'

test('a report names the tune and the bar as the chart shows them', () => {
  const { chart } = OPENING_TUNE
  const fields = new URL(reportUrl(chart, 1)).searchParams
  expect(fields.get('template')).toBe('chords.yml')
  expect(fields.get('tune')).toContain(chart.title)
  expect(fields.get('bar')).toBe(`Bar 2: ${chart.bars[1].chords.map((c) => c.symbol).join(' ')}`)
  expect(new URL(reportUrl(chart, null)).searchParams.has('bar')).toBe(false)
})
