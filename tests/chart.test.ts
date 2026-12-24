import { describe, expect, test } from 'vitest'
import { chartFromMeasures, playbackOrder, type Chart, type ChartBar } from '../src/music/chart'
import { decodeChart, encodeChart } from '../src/formats/share'

function chart(bars: Partial<ChartBar>[]): Chart {
  return {
    format: 'openstand-chart',
    version: 1,
    title: 'T',
    style: 'medium-swing',
    key: 0,
    bpm: 120,
    time: [4, 4],
    bars: bars.map((b) => ({ chords: [{ symbol: 'C', beats: 4 }], cells: 4, ...b })),
  }
}

describe('playback order', () => {
  test('plain form', () => {
    expect(playbackOrder(chart([{}, {}, {}]))).toEqual([0, 1, 2])
  })

  test('repeat with first and second endings', () => {
    const c = chart([{ repeatStart: true }, {}, { ending: 1, repeatEnd: true }, { ending: 2 }, {}])
    expect(playbackOrder(c)).toEqual([0, 1, 2, 0, 1, 3, 4])
  })

  test('repeat played three times', () => {
    const c = chart([{ repeatStart: true }, { repeatEnd: true, repeatTimes: 3 }, {}])
    expect(playbackOrder(c)).toEqual([0, 1, 0, 1, 0, 1, 2])
  })

  test('D.C. al Fine', () => {
    const c = chart([{}, { directive: 'Fine' }, {}, { directive: 'D.C. al Fine' }])
    expect(playbackOrder(c)).toEqual([0, 1, 2, 3, 0, 1])
  })

  test('D.S. al Coda skips repeats and jumps at the coda sign', () => {
    const c = chart([
      {},
      { segno: true, repeatStart: true },
      { coda: true, repeatEnd: true },
      { directive: 'D.S. al Coda' },
      { coda: true },
      {},
    ])
    expect(playbackOrder(c)).toEqual([0, 1, 2, 1, 2, 3, 1, 2, 4, 5])
  })

  test('words written before the end of the phrase wait for it', () => {
    const c = chart([{ section: 'A' }, { directive: 'Fine', barline: 'double' }, { section: 'B' }, { directive: 'D.C. al Fine' }, { barline: 'double' }])
    expect(playbackOrder(c)).toEqual([0, 1, 2, 3, 4, 0, 1])
  })

  test('a D.S. inside a repeat is followed the last time through', () => {
    const c = chart([{ segno: true }, { coda: true }, { repeatStart: true }, { directive: 'D.S. al Coda' }, { repeatEnd: true }, { coda: true }])
    expect(playbackOrder(c)).toEqual([0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 5])
  })

  test('a coda without a D.C. is played after the last chorus only', () => {
    const c = chart([{}, { coda: true }, {}, { coda: true }, {}])
    expect(playbackOrder(c, { first: true, last: false })).toEqual([0, 1, 2])
    expect(playbackOrder(c, { first: false, last: true })).toEqual([0, 1, 3, 4])
    const tag = chart([{}, {}, { coda: true }])
    expect(playbackOrder(tag, { first: true, last: false })).toEqual([0, 1])
    expect(playbackOrder(tag, { first: false, last: true })).toEqual([0, 1, 2])
  })

  test('an intro is played once', () => {
    const c = chart([{ section: 'i' }, { barline: 'double' }, { section: 'A' }, {}])
    expect(playbackOrder(c, { first: true, last: false })).toEqual([0, 1, 2, 3])
    expect(playbackOrder(c, { first: false, last: false })).toEqual([2, 3])
  })

  test('a third ending is a third time through', () => {
    const c = chart([{ repeatStart: true }, { ending: 1, repeatEnd: true }, { ending: 2, repeatEnd: true }, { ending: 3 }])
    expect(playbackOrder(c)).toEqual([0, 1, 0, 2, 0, 3])
  })

  test('two jumps: to the coda first, then back to the top', () => {
    const c = chart([{ directive: 'Fine', coda: true, barline: 'double' }, { directive: 'D.C. al Coda', barline: 'double' }, { coda: true }, { directive: 'D.C. al Fine' }])
    expect(playbackOrder(c)).toEqual([0, 1, 0, 2, 3, 0])
  })
})

test('share links round-trip a chart', async () => {
  const c = chartFromMeasures({ title: 'Blues', style: 'medium-swing', key: 5, bpm: 140 }, [['F7'], ['Bb7', 'B°7']])
  const encoded = await encodeChart(c)
  expect(encoded).toMatch(/^[\w-]+$/)
  expect(await decodeChart(encoded)).toEqual(c)
})
