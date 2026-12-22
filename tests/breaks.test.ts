import { describe, expect, test } from 'vitest'
import { BasicMIDI } from 'spessasynth_core'
import { arrange } from '../src/engine/arrange'
import { isBreak } from '../src/engine/breaks'
import { chartFromMeasures } from '../src/music/chart'
import { createSetlist, sorted } from '../src/music/setlist'
import { getStyle } from '../src/styles'

const chart = chartFromMeasures({ title: 'Break', style: 'medium-swing', key: 0, bpm: 120 }, [['C7'], ['C7'], ['F7'], ['G7']])
chart.bars[1].comment = 'Break'

// Notes by part, in beats from the start of the tune
function sounding(style: string, options = {}) {
  const { midi, timeline } = arrange(chart, getStyle(style), 0, 1, { countIn: 'off', ...options })
  const parsed = BasicMIDI.fromArrayBuffer(midi.slice().buffer)
  const notes: { at: number; end: number }[] = []
  for (const track of parsed.tracks) {
    const open = new Map<number, number>()
    for (const e of track.events) {
      const kind = e.statusByte & 0xf0
      if (kind === 0x90 && e.data[1] > 0) open.set(e.data[0], e.ticks)
      else if (kind === 0x80 || kind === 0x90) {
        const from = open.get(e.data[0])
        if (from !== undefined) notes.push({ at: from / parsed.timeDivision, end: e.ticks / parsed.timeDivision })
        open.delete(e.data[0])
      }
    }
  }
  return { notes, bars: (timeline.measures ?? timeline.bars).filter((b) => b.measure === 1) }
}

describe('breaks', () => {
  test('the band plays the first beat and leaves the rest of the bar', () => {
    for (const style of ['medium-swing', 'ballad', 'bossa-nova', 'funk']) {
      for (const options of [{}, { pad: 'strings' }, { barLength: 'double' }]) {
        const { notes, bars } = sounding(style, options)
        expect(bars.length).toBeGreaterThan(0)
        for (const { start, beats } of bars) {
          expect(notes.some((n) => Math.abs(n.at - start) < 0.13)).toBe(true)
          const after = notes.filter((n) => n.at < start + beats - 0.06 && n.end > start + 0.52)
          expect(after).toEqual([])
          expect(notes.some((n) => n.at >= start + beats - 0.06)).toBe(true)
        }
      }
    }
  })

  test('only the word itself is a break', () => {
    expect(['Break', '(Break)', 'BREAK', 'solo break!'].every(isBreak)).toBe(true)
    expect(['Breakaway', 'Break it down', '', undefined].some(isBreak)).toBe(false)
  })
})

test('a setlist is sorted, and keeps the tunes it cannot find', () => {
  const tune = (id: string, title: string, key: number) => ({ id, chart: { ...chart, title, key } })
  const tunes = [tune('a', 'Tune 10', 0), tune('b', 'Tune 2', 5), tune('c', 'Air', 7)]
  const list = { ...createSetlist('Gig'), tuneIds: ['gone', 'a', 'b', 'c'] }
  expect(sorted(list, tunes, 'title').tuneIds).toEqual(['c', 'b', 'a', 'gone'])
  expect(sorted(list, tunes, 'key').tuneIds).toEqual(['a', 'b', 'c', 'gone'])
})
