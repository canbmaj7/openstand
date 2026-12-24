import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { buildTimeline, canEndThisChorus } from '../src/engine/timeline'
import { parseMusic } from '../src/formats/ireal'
import { chartToMusic } from '../src/formats/irealWrite'
import { readSong } from '../src/library/tuneLibrary'
import { playbackOrder, type Chart } from '../src/music/chart'

const lines = readFileSync('public/library/tunes.txt', 'utf8').trim().split('\n')
const tune = (title: string): Chart => {
  for (const line of lines) {
    const songs = line.split('===')
    const name = songs.pop()!
    const song = songs.find((s) => s.startsWith(`${title}=`))
    if (song) return readSong(song, name)!.chart
  }
  throw new Error(title)
}

const read = (music: string): Chart => ({ format: 'openstand-chart', version: 1, title: 'T', style: 'medium-swing', key: 0, bpm: 120, ...parseMusic(music, [4, 4]) })
const heard = (chart: Chart, order = playbackOrder(chart)) => order.map((i) => chart.bars[i].chords.map((c) => c.symbol).join(' ') || '-').join(' ')

test('well-known tunes come out at their length', () => {
  expect(playbackOrder(tune('Cherokee'))).toHaveLength(64)
  expect(playbackOrder(tune('Caravan'))).toHaveLength(64)
})

test('words stand over the bar that follows them', () => {
  const chart = read('{*AT44C   |F   |<Fine>G   ]*B[A   |<D.C. al Fine>D   |E   Z')
  expect(heard(chart)).toBe('C F G A D E C F G')
  expect(chart.bars[3].section).toBe('B')
})

test('blank room after a closing barline is not music, and its signs go to the next bar', () => {
  const chart = read('[T44C   |D  Q ]<solos on A>        |E   ]   YQ [G   |A   Z')
  expect(heard(chart)).toBe('C D G A')
  expect(chart.bars.find((b) => b.chords[0]?.symbol === 'D')!.comment).toBe('solos on A')
})

test('a bar can be the way back and the end', () => {
  const chart = read('{T44C   |D   |<D.C. al Fine>E <Fine>  Z')
  expect(heard(chart)).toBe('C D E C D E')
  expect(chartToMusic(chart)).toContain('<D.C. al Fine><Fine>')
})

test('choruses differ: the intro comes once and the coda last', () => {
  const chart = read('[*iT44C   ]{*AD   |E  Q |F   }[QG   |A   Z')
  const bars = buildTimeline(chart, 0, 3).bars.filter((b) => b.measure >= 0)
  const of = (n: number) => heard(chart, bars.filter((b) => b.chorus === n).map((b) => b.measure))
  expect([of(0), of(1), of(2)]).toEqual(['C D E F D E F', 'D E F D E F', 'D E G A'])
  expect(bars.filter((b) => b.isLast)).toHaveLength(3)
  // Past the sign, this chorus can no longer go to the coda
  expect(canEndThisChorus(chart, null, 1)).toBe(false)
  expect(canEndThisChorus(read('[T44C   |D  Q |F   ][QG   Z'), null, 1)).toBe(true)
  expect(canEndThisChorus(read('[T44C   |D  Q |F   ][QG   Z'), null, 2)).toBe(false)
})

test('a tune comes to rest on its tonic', () => {
  const last = (title: string) => {
    const chart = tune(title)
    const slot = buildTimeline(chart, 0, 1).slots.at(-1)!
    return [slot.chord.root === chart.key, slot.measure]
  }
  for (const title of ['Autumn Leaves', 'Cherokee', 'All The Things You Are', 'Solar']) expect([title, ...last(title)]).toEqual([title, true, -1])
})
