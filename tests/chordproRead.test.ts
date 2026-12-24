import { describe, expect, test } from 'vitest'
import { chartToChordPro } from '../src/formats/chordpro'
import { looksLikeChordPro, parseChordPro } from '../src/formats/chordproRead'
import { chartFromMeasures, type Chart } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { updateBar } from '../src/music/edit'
import { EXAMPLES } from './examples'

// Same chord whatever the spelling (Cb^7 = B^7)
const sound = (symbol: string | null) => {
  const c = symbol ? parseChord(symbol) : null
  return c ? `${c.root}${c.suffix}/${c.bass}` : symbol
}
const sounds = (chart: Chart) => chart.bars.filter((b) => !b.spacer).map((b) => b.chords.map((c) => sound(c.symbol)))
const symbols = (chart: Chart) => chart.bars.map((b) => b.chords.map((c) => c.symbol))

describe('parseChordPro', () => {
  test('reads metadata and chords over lyrics, one bar per chord', () => {
    const chart = parseChordPro(`{title: Morning Song}
{artist: Someone}
{key: Am}
{time: 3/4}
{tempo: 92}

{start_of_verse: Verse 1}
[Am]Woke up this [F]morning, [C]sun in my [G7]eyes
Lyrics with no chords are skipped
[Am7]Still [Dm7/F]here
{end_of_verse}`)
    expect(chart.title).toBe('Morning Song')
    expect(chart.composer).toBe('Someone')
    expect(chart.key).toBe(9)
    expect(chart.minor).toBe(true)
    expect(chart.time).toEqual([3, 4])
    expect(chart.bpm).toBe(92)
    expect(symbols(chart)).toEqual([['A-'], ['F'], ['C'], ['G7'], ['A-7'], ['D-7/F']])
    expect(chart.bars.map((b) => b.lyrics)).toEqual(['Woke up this', 'morning,', 'sun in my', 'eyes', 'Still', 'here'])
    expect(chart.bars[0].section).toBe('Verse 1')
    expect(chart.bars[0].rowStart).toBe(true)
    expect(chart.bars[4].rowStart).toBe(true)
    expect(chart.bars[0].chords[0].beats).toBe(3)
    expect(chart.bars[5].barline).toBe('final')
  })

  test('words before the first chord of a line join the bar still sounding', () => {
    const chart = parseChordPro('{title: X}\n[C]one two\nthree [G]four')
    expect(chart.bars.map((b) => b.lyrics)).toEqual(['one two three', 'four'])
  })

  test('reads a chord grid with beats, holds, repeats and barlines', () => {
    const chart = parseChordPro(`{title: Grid}
{start_of_grid: A}
|: C . . . | Am7 . F . | % | G7 . . . :|
| Dm7 . G7 . || C . . . |. comment here
{end_of_grid}`)
    expect(symbols(chart)).toEqual([['C'], ['A-7', 'F'], [], ['G7'], ['D-7', 'G7'], ['C']])
    expect(chart.bars[1].chords.map((c) => c.beats)).toEqual([2, 2])
    expect(chart.bars[0].repeatStart).toBe(true)
    expect(chart.bars[0].section).toBe('A')
    expect(chart.bars[3].repeatEnd).toBe(true)
    expect(chart.bars[4].barline).toBe('double')
    expect(chart.bars[5].barline).toBe('final')
    expect(chart.bars[5].comment).toBe('comment here')
    expect(chart.bars[4].rowStart).toBe(true)
  })

  test('reads back what OpenStand writes, lyrics included', () => {
    for (const { chart: example } of EXAMPLES) {
      const back = parseChordPro(chartToChordPro(example))
      const played = example.bars.filter((b) => !b.spacer)
      expect(back.bars.length, example.title).toBe(played.length)
      expect(back.title).toBe(example.title)
      expect(back.key).toBe(example.key)
      expect(sounds(back), example.title).toEqual(sounds(example))
      const beats = (c: Chart) => c.bars.filter((b) => !b.spacer).map((b) => b.chords.map((ch) => ch.beats))
      // Durations off the beat grid (7/8 split in two halves of 1.75) can't be written in a grid
      const cell = example.time[1] === 8 ? 0.5 : 1
      const onGrid = beats(example).every((bar) => bar.every((b) => Number.isInteger(b / cell)))
      if (onGrid) expect(beats(back), example.title).toEqual(beats(example))
      expect(back.time, example.title).toEqual(example.time)
    }

    const base = chartFromMeasures({ title: 'Lyric Test', style: 'pop-rock', key: 0, bpm: 100 }, [['C'], ['A-', 'F'], [], ['G7'], ['C']])
    const chart = updateBar(updateBar(updateBar(base, 0, { lyrics: 'Some words' }), 1, { lyrics: 'more words' }), 2, { lyrics: 'held on' })
    const back = parseChordPro(chartToChordPro(chart))
    expect(symbols(back)).toEqual([['C'], ['A-', 'F'], [], ['G7'], ['C']])
    expect(back.bars.map((b) => b.lyrics)).toEqual(['Some words', 'more words', 'held on', undefined, undefined])
  })

  test('detects ChordPro and rejects files without chords', () => {
    expect(looksLikeChordPro('{title: Hello}\n[C]hi')).toBe(true)
    expect(looksLikeChordPro('Some [Am]words and [G]more')).toBe(true)
    expect(looksLikeChordPro('irealb://abc')).toBe(false)
    expect(looksLikeChordPro('just text [note]')).toBe(false)
    expect(() => parseChordPro('{title: Empty}\nno chords at all')).toThrow(/No chords/)
  })
  test('{chorus} sings the last chorus again; comments go on the next bar', () => {
    const chart = parseChordPro(`{title: Song}
{start_of_verse}
[C]verse one
{end_of_verse}
{start_of_chorus}
{c: Loud}
[F]la la [G]la
{end_of_chorus}
{start_of_verse}
[Am]verse two
{end_of_verse}
{chorus}
{start_of_grid}
{comment: Outro}
| C . . . |
{end_of_grid}`)
    // The grid gives the bars when there is one, so read the lyric part on its own too
    expect(chart.bars).toHaveLength(1)
    expect(chart.bars[0].comment).toBe('Outro')

    const lyricsOnly = parseChordPro(`{start_of_chorus}
{c: Loud}
[F]la la [G]la
{end_of_chorus}
[Am]verse two
{chorus}`)
    expect(symbols(lyricsOnly)).toEqual([['F'], ['G'], ['A-'], ['F'], ['G']])
    expect(lyricsOnly.bars.map((b) => b.section)).toEqual(['Chorus', undefined, undefined, 'Chorus', undefined])
    expect(lyricsOnly.bars[0].comment).toBe('Loud')
    expect(lyricsOnly.bars[3].lyrics).toBe('la la')
    expect(lyricsOnly.bars[3].rowStart).toBe(true)
  })
  test('directives with a space instead of a colon, and a comment just before a grid', () => {
    const chart = parseChordPro(`{title a68}
{time: 6/8}
{comment: A}
{start_of_grid 4x6}
| C . . . . . | F . . . . . |
| . . . . . . | G . . . Am . |
{end_of_grid}`)
    expect(chart.title).toBe('a68')
    expect(symbols(chart)).toEqual([['C'], ['F'], ['F'], ['G', 'A-']])
    expect(chart.bars.map((b) => b.chords.map((c) => c.beats))).toEqual([[3], [3], [3], [2, 1]])
    expect(chart.bars[0].comment).toBe('A')
  })
})
