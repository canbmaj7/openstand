import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'

const chart = chartFromMeasures({ title: 'T', key: 0, style: 'medium-swing' }, [['C^7'], ['A-7'], ['D-7'], ['G7']])

function brightness(styleId: string): number | undefined {
  const midi = arrange(chart, getStyle(styleId), { choruses: 1 }).midi
  for (let i = 0; i + 2 < midi.length; i++) if (midi[i] === 0xb9 && midi[i + 1] === 74) return midi[i + 2]
}

test('only the jazz kit has its cymbals softened', () => {
  expect(brightness('medium-swing')).toBeLessThan(64)
  expect(brightness('pop-rock')).toBe(64)
})
