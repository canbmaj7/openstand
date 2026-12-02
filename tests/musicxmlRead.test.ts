import { describe, expect, test } from 'vitest'
import { chartToMusicXml } from '../src/formats/musicxml'
import { looksLikeMusicXml, parseMusicXml } from '../src/formats/musicxmlRead'
import { parseXml, childText } from '../src/formats/xml'
import { chartFromMeasures, type Chart } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { setBarTime, updateBar } from '../src/music/edit'
import { EXAMPLES } from '../src/music/songs'

const sound = (symbol: string | null) => {
  const c = symbol ? parseChord(symbol) : null
  return c ? `${c.root}${c.suffix}/${c.bass}` : symbol
}
const playable = (c: Chart) => c.bars.filter((b) => !b.spacer)
const sounds = (c: Chart) => playable(c).map((b) => b.chords.map((ch) => sound(ch.symbol)))
const beats = (c: Chart) => playable(c).map((b) => b.chords.map((ch) => ch.beats))

describe('parseXml', () => {
  test('reads elements, attributes, entities, CDATA and skips comments and DOCTYPE', () => {
    const root = parseXml(`<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "b">]><!-- c --><a k="1 &amp; 2"><b>x &lt; y</b><c/><d><![CDATA[<raw>]]></d></a>`)
    expect(root.name).toBe('a')
    expect(root.attrs.k).toBe('1 & 2')
    expect(childText(root, 'b')).toBe('x < y')
    expect(childText(root, 'd')).toBe('<raw>')
  })
})

describe('parseMusicXml', () => {
  test('reads back every built-in example as OpenStand writes it', () => {
    for (const { chart } of EXAMPLES) {
      const xml = chartToMusicXml(chart)
      expect(looksLikeMusicXml(xml)).toBe(true)
      const back = parseMusicXml(xml)
      expect(back.title).toBe(chart.title)
      expect(back.key, chart.title).toBe(chart.key)
      expect(Boolean(back.minor), chart.title).toBe(Boolean(chart.minor))
      expect(back.time, chart.title).toEqual(chart.time)
      expect(back.bpm, chart.title).toBe(chart.bpm)
      expect(sounds(back), chart.title).toEqual(sounds(chart))
      expect(beats(back), chart.title).toEqual(beats(chart))
      expect(playable(back).map((b) => b.rowStart ?? false), chart.title).toEqual(playable(chart).map((b) => b.rowStart ?? false))
    }
  })

  test('keeps markings, meter changes, lyrics and every chord quality', () => {
    let chart = chartFromMeasures({ title: 'Marks & Co', composer: 'Someone', style: 'medium-swing', key: 3, bpm: 132 }, [
      ['C-7', 'F7'],
      ['Bbh7', 'Eo7'],
      ['Ab^7', 'Db7#11'],
      ['G7alt'],
      ['C-^7/G'],
      ['F7sus', 'F7b9'],
      ['Bb6', 'Ebadd9'],
      ['NC'],
    ])
    chart = setBarTime(chart, 4, [3, 4], true)
    chart = updateBar(chart, 0, { section: 'A', repeatStart: true, segno: true, lyrics: 'Words & more' })
    chart = updateBar(chart, 1, { ending: 1, repeatEnd: true, repeatTimes: 3, comment: 'softly' })
    chart = updateBar(chart, 2, { ending: 2, section: 'B', directive: 'D.S. al Coda', fermata: true })
    chart = updateBar(chart, 3, { coda: true, barline: 'double' })
    const back = parseMusicXml(chartToMusicXml(chart))
    expect(back.composer).toBe('Someone')
    expect(sounds(back)).toEqual(sounds({ ...chart, bars: chart.bars.map((b) => ({ ...b, chords: b.chords.map((c) => ({ ...c, symbol: c.symbol === 'NC' ? null : c.symbol })) })) }))
    const [b0, b1, b2, b3, b4] = back.bars
    expect(b0).toMatchObject({ section: 'A', repeatStart: true, segno: true, lyrics: 'Words & more' })
    expect(b1).toMatchObject({ ending: 1, repeatEnd: true, repeatTimes: 3, comment: 'softly' })
    expect(b2).toMatchObject({ ending: 2, section: 'B', directive: 'D.S. al Coda', fermata: true })
    expect(b3).toMatchObject({ coda: true, barline: 'double' })
    expect(b4.time).toEqual([3, 4])
    expect(back.bars[5].time).toEqual([4, 4])
  })

  test('reads a hand-written lead sheet: harmony without text, degrees, syllables, offsets', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Little Song</movement-title>
  <part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>2</divisions><key><fifths>-1</fifths><mode>minor</mode></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
      <direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>96</per-minute></metronome></direction-type></direction>
      <harmony><root><root-step>D</root-step></root><kind>minor-seventh</kind></harmony>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><lyric number="1"><syllabic>begin</syllabic><text>Hel</text></lyric></note>
      <harmony><root><root-step>G</root-step></root><kind>dominant</kind><degree><degree-value>9</degree-value><degree-alter>-1</degree-alter><degree-type>add</degree-type></degree></harmony>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><lyric number="1"><syllabic>end</syllabic><text>lo</text></lyric></note>
    </measure>
    <measure number="2">
      <note><rest/><duration>2</duration></note>
      <harmony><root><root-step>C</root-step><root-alter>1</root-alter></root><kind>half-diminished</kind><offset>2</offset></harmony>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>6</duration><lyric><text>there</text></lyric></note>
    </measure>
  </part>
</score-partwise>`
    const chart = parseMusicXml(xml)
    expect(chart.title).toBe('Little Song')
    expect(chart.key).toBe(2)
    expect(chart.minor).toBe(true)
    expect(chart.bpm).toBe(96)
    expect(chart.bars[0].chords).toEqual([
      { symbol: 'D-7', beats: 2 },
      { symbol: 'G7b9', beats: 2 },
    ])
    expect(chart.bars[0].lyrics).toBe('Hello')
    // Rest of a beat, then the chord comes in on beat 3 (offset): the G7b9 holds until then
    expect(chart.bars[1].chords).toEqual([
      { symbol: 'G7b9', beats: 2 },
      { symbol: 'C#h7', beats: 2 },
    ])
    expect(chart.bars[1].lyrics).toBe('there')
  })

  test('rejects files that are not partwise scores or have no chords', () => {
    expect(() => parseMusicXml('<score-timewise/>')).toThrow(/partwise/)
    expect(() => parseMusicXml('<score-partwise><part id="P1"><measure/></part></score-partwise>')).toThrow(/No chord/)
    expect(looksLikeMusicXml('{title: x}')).toBe(false)
  })
})
