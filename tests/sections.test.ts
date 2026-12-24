import { expect, test } from 'vitest'
import { chartToText, textToChart } from '../src/formats/chartText'
import { chartToChordPro } from '../src/formats/chordpro'
import { parseChordPro } from '../src/formats/chordproRead'
import { parseIrealLinks } from '../src/formats/ireal'
import { irealLink } from '../src/formats/irealWrite'
import { chartToMusicXml } from '../src/formats/musicxml'
import { parseMusicXml } from '../src/formats/musicxmlRead'
import { chartFromMeasures, type Chart } from '../src/music/chart'
import { joinSection, readSection, splitSection } from '../src/music/sections'

const NAMES = ['i', 'v', 'Verse 2', 'Pre-Chorus', 'Chorus', 'Chorus 2', 'Bridge', 'Solo', 'Interlude', 'Outro', 'A', 'A2', 'Intro 2']

test('sections are read the way people write them', () => {
  expect(['intro', 'VERSE', 'verse 2', 'Verse2', 'pre chorus', 'Refrain', 'a1', 'B', 'nothing'].map(readSection)).toEqual([
    'i', 'v', 'Verse 2', 'Verse 2', 'Pre-Chorus', 'Chorus', 'A1', 'B', undefined,
  ])
  for (const name of NAMES) {
    const { base, number } = splitSection(name)
    expect(joinSection(base, number)).toBe(name)
  }
})

test('every section comes back from every format', () => {
  const chart = chartFromMeasures({ title: 'Parts', style: 'medium-swing', key: 0, bpm: 120 }, NAMES.map(() => ['C7']))
  chart.bars.forEach((bar, i) => (bar.section = NAMES[i]))
  const kept = (c: Chart) => c.bars.map((b) => b.section)
  const text = textToChart(chartToText(chart), chart)
  expect(kept(text.chart), 'text').toEqual(NAMES)
  expect(kept(parseChordPro(chartToChordPro(chart))), 'ChordPro').toEqual(NAMES)
  expect(kept(parseMusicXml(chartToMusicXml(chart))), 'MusicXML').toEqual(NAMES)
  const ireal = parseIrealLinks(irealLink([chart]))[0].charts[0]
  expect(kept(ireal), 'iReal').toEqual(NAMES)
  expect(ireal.bars.every((b) => !b.comment)).toBe(true)
})
