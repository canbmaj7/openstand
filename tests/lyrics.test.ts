import { describe, expect, test } from 'vitest'
import { chartToFile, parseChartFile } from '../src/formats/chartFile'
import { chartToChordPro } from '../src/formats/chordpro'
import { chartToMusic } from '../src/formats/irealWrite'
import { chartToMusicXml } from '../src/formats/musicxml'
import { chartFromMeasures } from '../src/music/chart'
import { updateBar } from '../src/music/edit'

const base = chartFromMeasures({ title: 'Lyric Test', style: 'pop-rock', key: 0, bpm: 100 }, [
  ['C'],
  ['A-', 'F'],
  [],
  ['G7'],
])
const chart = updateBar(updateBar(updateBar(base, 0, { section: 'A', lyrics: 'Some  words [here]' }), 1, { lyrics: 'more & <words>' }), 2, {
  lyrics: 'held',
})

describe('bar lyrics', () => {
  test('round-trip through the chart file and reject a non-string value', () => {
    expect(parseChartFile(chartToFile(chart))).toEqual(chart)
    const bad = JSON.parse(chartToFile(chart))
    bad.bars[0].lyrics = 3
    expect(() => parseChartFile(JSON.stringify(bad))).toThrow(/lyrics/)
  })

  test('ChordPro writes chords-over-words lines after the grid', () => {
    const out = chartToChordPro(chart)
    const verse = out.slice(out.indexOf('{start_of_verse: A}'))
    expect(out.indexOf('{end_of_grid}')).toBeLessThan(out.indexOf('{start_of_verse: A}'))
    expect(verse).toContain('[C]Some words here [Am]more & <words> [F] [F]held [G7]\n{end_of_verse}')
    // Charts without lyrics stay a plain grid
    expect(chartToChordPro(base)).not.toContain('start_of_verse')
  })

  test('MusicXML puts the words on the first note of the bar, escaped', () => {
    const xml = chartToMusicXml(chart)
    expect(xml.match(/<lyric number="1">/g)).toHaveLength(3)
    expect(xml).toContain('<text>more &amp; &lt;words&gt;</text>')
    expect(xml).toContain('<text>Some words [here]</text>')
    expect(chartToMusicXml(base)).not.toContain('<lyric')
  })

  test('iReal Pro export leaves lyrics out', () => {
    const noLyrics = { ...chart, bars: chart.bars.map((bar) => ({ ...bar, lyrics: undefined })) }
    expect(chartToMusic(chart)).toBe(chartToMusic(noLyrics))
  })
})
