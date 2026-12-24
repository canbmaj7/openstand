import { describe, expect, it } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { toTicks } from '../src/engine/events'
import { mapStyle, parseIrealLinks } from '../src/formats/ireal'
import type { Chart } from '../src/music/chart'
import { getStyle } from '../src/styles'
import { chooseVoicing } from '../src/engine/comp'
import { parseChord, writtenTones } from '../src/music/chords'
import { jazzGuitarShapes } from '../src/music/jazzGuitar'

const chart = (sections: (string | undefined)[]): Chart => ({
  title: 'Two Feels', style: 'latin-swing', key: 0, bpm: 160, time: [4, 4],
  bars: Array.from({ length: 8 }, (_, i) => ({ section: sections[i], chords: [{ beats: 4, symbol: i % 2 ? 'G7' : 'C^7' }] })),
}) as unknown as Chart
const lettered = chart(['A', undefined, undefined, undefined, 'B'])

/** Bass notes in each bar of each chorus. */
function bassNotes(c: Chart, style: string, choruses: number) {
  const { band, timeline } = arrange(c, getStyle(style), 0, choruses)
  return timeline.bars.filter((b) => b.measure >= 0).map((b) => ({
    chorus: b.chorus,
    measure: b.measure,
    n: band.filter((e) => e.channel === 0 && e.tick >= toTicks(b.start) - 30 && e.tick < toTicks(b.start + b.beats) - 30).length,
  }))
}

describe('styles with two feels', () => {
  it('swing two/four walks on the bridge and through the solos, and goes back to two for the last head', () => {
    const bars = bassNotes(lettered, 'swing-two-four', 3)
    const walks = (chorus: number, from: number) => bars.filter((b) => b.chorus === chorus && b.measure >= from && b.measure < from + 4).every((b) => b.n >= 4)
    expect([0, 1, 2].map((c) => [walks(c, 0), walks(c, 4)])).toEqual([[false, true], [true, true], [false, true]])
  })

  it('a chart without letters keeps the first chorus in two', () => {
    const bars = bassNotes(chart([]), 'swing-two-four', 3)
    expect(bars.filter((b) => b.chorus === 0).every((b) => b.n < 4)).toBe(true)
    expect(bars.filter((b) => b.chorus > 0).every((b) => b.n >= 4)).toBe(true)
  })

  it('the double time ballad doubles up between the first and the last chorus', () => {
    const mean = (chorus: number) => {
      const bars = bassNotes(lettered, 'ballad-double-time', 3).filter((b) => b.chorus === chorus)
      return bars.reduce((sum, b) => sum + b.n, 0) / bars.length
    }
    expect(mean(1)).toBeGreaterThan(5)
    expect(mean(0)).toBeLessThan(4)
    expect(mean(2)).toBeLessThan(4)
  })
})

describe('style names', () => {
  it('find the style that is meant', () => {
    const names = { 'Long Notes': 'long-notes', 'Blue Note': 'soul-jazz', 'Guitar Trio': 'guitar-trio', 'Doo Doo Cats': 'cool-cats', 'Even 8ths Open': 'even-8ths-open', 'Virtual Funk': 'virtual-funk', 'Ballad Melodic': 'ballad-melodic', Soul: 'soul', Bebop: 'up-tempo-swing', 'Double Time Swing': 'up-tempo-swing', Up: 'medium-up-swing', 'Mo-Slo': 'slow-blues', 'Medium Swing': 'medium-swing', 'Ballad Double Time Feel': 'ballad-double-time' }
    for (const [name, id] of Object.entries(names)) expect(mapStyle(name), name).toBe(id)
  })
})

describe('links that arrived damaged', () => {
  const link = 'irealb://Corcovad%C3%A3o%3DJobim%3D%3DBossa%20Nova%3DC%3D%3D1r34LbKcu7'
  const titles = (text: string) => parseIrealLinks(text).map((p) => p.name)
  it('reads a link inside another address, an escaped one and one cut off in an escape', () => {
    const book = 'irealbook://My%20Tune=Me=Swing=C=n=[C^7 |G7 Z'
    expect(titles(book)).toEqual(['My Tune'])
    expect(titles(`https://example.org/#import=${encodeURIComponent(book)}&x=1`)).toEqual(['My Tune'])
    for (const cut of ['%', '%2', '%C3', '%E2%80']) expect(titles(book + cut), cut).toEqual(['My Tune'])
  })
  it('does not throw on a link that is only a beginning', () => {
    expect(() => titles(link)).not.toThrow()
  })
})

describe('written notes stay in the voicing', () => {
  const pcs = (frets: (number | null)[]) => new Set(frets.flatMap((f, i) => (f === null ? [] : [([40, 45, 50, 55, 59, 64][i] + f) % 12])))
  it('on the guitar, with the root in the bass', () => {
    for (const symbol of ['C9', 'C7b9', 'C7#9', 'C-9', 'C^9', 'C69', 'C7b9b13']) {
      const chord = parseChord(symbol)!
      const shapes = jazzGuitarShapes(chord, 'drop3')
      expect(shapes.length, symbol).toBeGreaterThan(0)
      const nine = [...writtenTones(chord)].find((tone) => tone >= 1 && tone <= 3 && !(symbol.includes('-') && tone === 3))!
      for (const shape of shapes) expect(pcs(shape.frets).has(nine), symbol).toBe(true)
    }
    for (const shape of jazzGuitarShapes(parseChord('C-11')!, 'drop2')) expect(pcs(shape.frets).has(5)).toBe(true)
  })
  it('in a dominant with a suspended second, which has no fourth', () => {
    expect(chooseVoicing(parseChord('C7sus2')!, 'rootless', []).map((n) => n % 12)).not.toContain(5)
  })
  it('on the piano, clear of a slash bass a half step away', () => {
    for (const [symbol, off] of [['C/Bb', 9], ['C-/B', 10]] as const) {
      expect(chooseVoicing(parseChord(symbol)!, 'rootless', []).map((n) => n % 12)).not.toContain(off)
    }
  })
})
