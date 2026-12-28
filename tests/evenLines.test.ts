import { describe, expect, it } from 'vitest'
import { parseIrealLinks } from '../src/formats/ireal'
import { irealLink } from '../src/formats/irealWrite'
import { playbackOrder, type Chart, type ChartBar } from '../src/music/chart'
import { emptyChart, evenLines, insertBar, lineLength } from '../src/music/edit'

const chartOf = (bars: Partial<ChartBar>[]): Chart => ({ ...emptyChart(), bars: bars.map((bar) => ({ chords: [], cells: 4, ...bar })) })
const starts = (chart: Chart) => chart.bars.flatMap((bar, i) => (bar.rowStart ? [i] : []))

describe('evenLines', () => {
  it('gives bars of different widths the same width, four to a line', () => {
    const uneven = chartOf([3, 3, 3, 3, 3, 2, 2, 2, 4].map((cells) => ({ cells })))
    const even = evenLines(uneven, 4)
    expect(even.bars.map((bar) => bar.cells)).toEqual(Array(9).fill(4))
    expect(starts(even)).toEqual([0, 4, 8])
    expect(lineLength(uneven)).toBeNull()
    expect(lineLength(even)).toBe(4)
  })

  it('starts a line at each section and counts on from there', () => {
    const even = evenLines(chartOf([{ section: 'A' }, {}, {}, {}, {}, { section: 'B' }, {}, {}, {}, {}]), 4)
    expect(starts(even)).toEqual([0, 4, 5, 9])
  })

  it.each([3, 5, 6])('lays %i to a line, and the iReal link keeps the lines', (n) => {
    const even = evenLines(chartOf(Array.from({ length: n * 3 }, () => ({ chords: [{ symbol: 'C', beats: 4 }] }))), n)
    expect(starts(even)).toEqual([0, n, n * 2])
    expect(lineLength(even)).toBe(n)
    const back = parseIrealLinks(irealLink([even]))[0].charts[0]
    expect(back.bars).toHaveLength(n * 3)
    expect(starts(back)).toEqual([0, n, n * 2])
  })

  it('drops blank room but not when the tune would be played differently', () => {
    const plain = evenLines(chartOf([{}, {}, { spacer: true, cells: 8 }, {}]), 4)
    expect(plain.bars).toHaveLength(3)
    const jump = chartOf([{ segno: true }, {}, { directive: 'D.S. al Fine' }, { spacer: true }, {}, {}])
    const kept = evenLines(jump, 4)
    expect(playbackOrder(kept)).toEqual(playbackOrder(jump))
  })

  it('knows an untouched new tune as four to a line, and can go to eight and back', () => {
    const tune = emptyChart()
    expect(lineLength(tune)).toBe(4)
    expect(lineLength(evenLines(tune, 8))).toBe(8)
    expect(lineLength(evenLines(evenLines(tune, 8), 4))).toBe(4)
    expect(lineLength(insertBar(evenLines(tune, 4), 1))).toBeNull()
  })
})
