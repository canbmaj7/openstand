import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { PPQ } from '../src/engine/events'
import { generateMelody, melodyNotes } from '../src/engine/melody'
import { buildTimeline } from '../src/engine/timeline'
import { chartToFile, parseChartFile } from '../src/formats/chartFile'
import { chartToMusicXml } from '../src/formats/musicxml'
import { parseMusicXml } from '../src/formats/musicxmlRead'
import type { MelodyNote } from '../src/music/chart'
import { accidentals, beamGroups, keySignatureOf, shownMelody, spellNote, staffItems, tripletGroups } from '../src/music/melody'
import { transposeChart } from '../src/music/transposeChart'
import { getStyle } from '../src/styles'

const chart = parseMusicXml(readFileSync('tests/fixtures/melody.musicxml', 'utf8'))
const name = (n: MelodyNote) => {
  const { letter, alter, step } = spellNote(n.pitch, n.fifths)
  return 'CDEFGAB'[letter] + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)) + Math.floor(step / 7)
}
const names = (bar: number, semitones = 0) => shownMelody(chart, chart.bars[bar], semitones).map(name).join(' ')

describe('melody from MusicXML', () => {
  test('keeps pitch, spelling, length and ties; a pickup moves to the end of its bar', () => {
    expect(chart.bars[0].melody!.map((n) => [name(n), n.at, n.beats])).toEqual([['F4', 1, 1], ['A4', 2, 1], ['Bb4', 3, 1]])
    expect(names(2)).toBe('C5 F4 B4 Bb4')
    expect(chart.bars[2].melody![0].tie).toBe(true)
    expect(chart.bars[2].chords.map((c) => c.symbol)).toEqual(['D-7', 'G7'])
    expect(chart.bars[4].melody!.slice(0, 3).map((n) => n.beats)).toEqual([0.333, 0.333, 0.333])
  })

  test('survives export and import, and a chart file', () => {
    const back = parseMusicXml(chartToMusicXml(chart))
    chart.bars.forEach((bar, i) => {
      expect(back.bars[i].melody?.map((n) => [n.pitch, n.fifths, Boolean(n.tie), n.beats])).toEqual(
        bar.melody?.map((n) => [n.pitch, n.fifths, Boolean(n.tie), n.beats]),
      )
      expect(back.bars[i].chords.filter((c) => c.symbol)).toEqual(bar.chords.filter((c) => c.symbol))
    })
    expect(parseChartFile(chartToFile(chart))).toEqual(chart)
    const bad = { ...chart, bars: [{ ...chart.bars[0], melody: [{ at: 0, beats: 1, pitch: 60, fifths: 1 }] }] }
    expect(() => parseChartFile(JSON.stringify(bad))).toThrow(/melody/)
  })

  test('is spelled for the new key, and goes there the short way', () => {
    expect(names(2, 2)).toBe('D5 G4 C#5 C5')
    expect(names(2, -1)).toBe('B4 E4 A#4 A4')
    expect(names(2, 10)).toBe(names(2, -2))
    const up = transposeChart(chart, 7)
    expect(up.bars[2].melody!.map(name).join(' ')).toBe('D5 G4 C#5 C5')
    expect(transposeChart(up, 5).bars.map((b) => b.melody)).toEqual(chart.bars.map((b) => b.melody))
  })
})

describe('the staff', () => {
  test('fills the gaps with rests and groups beams and triplets', () => {
    const items = staffItems(chart.bars[4].melody!, 4)
    expect(items.map((i) => (i.note ? 'n' : 'r') + i.value.base)).toEqual(['n0.5', 'n0.5', 'n0.5', 'n0.25', 'n0.25', 'n0.5', 'r1', 'n1'])
    expect(beamGroups(items, 1)).toEqual([[0, 1, 2], [3, 4, 5]])
    expect(tripletGroups(items)).toEqual([[0, 1, 2]])
    const total = chart.bars.map((b) => staffItems(b.melody!, 4).reduce((sum, i) => sum + i.beats, 0))
    for (const t of total) expect(t).toBeCloseTo(4, 1)
  })

  test('shows only the accidentals a reader needs', () => {
    const items = staffItems(chart.bars[2].melody!, 4)
    // F major: B natural is marked, and the Bb after it again
    expect(accidentals(items, keySignatureOf(5))).toEqual([null, null, 0, -1])
  })
})

describe('playing the melody', () => {
  const play = (transpose = 0, practice = {}, choruses = 1) =>
    generateMelody(melodyNotes(chart, buildTimeline(chart, transpose, choruses, practice), 0.62, transpose, choruses, practice))

  test('starts on time, joins ties and swings the eighths', () => {
    const tl = buildTimeline(chart, 0, 1)
    const events = play()
    const beats = events.map((e) => e.tick / PPQ - tl.countIn)
    expect(events.slice(0, 4).map((e) => e.note)).toEqual([65, 69, 70, 72])
    expect(beats.slice(0, 4)).toEqual([1, 2, 3, 4])
    // The C tied over the barline sounds once, for five beats
    expect(events[3].duration / PPQ).toBeCloseTo(5, 0)
    expect(beats[5]).toBe(10)
    expect(beats[8]).toBeCloseTo(12.62, 2)
    expect(play(2)[0].note).toBe(67)
  })

  test('the head can be kept to the first and last chorus', () => {
    expect(play(0, {}, 4).length).toBe(play().length * 4)
    expect(play(0, { melody: 'head' }, 4).length).toBe(play().length * 2)
    expect(play(0, { melody: 'head', loop: [1, 2] }, 4).length).toBe(play(0, { loop: [1, 2] }, 4).length)
  })

  test('charts without one get no extra track', () => {
    const tracks = (c: typeof chart) => new DataView(arrange(c, getStyle('medium-swing'), 0, 1).midi.buffer).getUint16(10)
    expect(tracks(chart)).toBe(tracks({ ...chart, bars: chart.bars.map((b) => ({ ...b, melody: undefined })) }) + 1)
  })
})
