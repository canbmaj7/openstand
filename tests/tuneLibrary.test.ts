import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { unknownChords } from '../src/formats/ireal'
import { OPENING_TUNE } from '../src/library/openingTune'
import { readLibrary, withoutImported } from '../src/library/tuneLibrary'
import { getStyle } from '../src/styles'

const text = readFileSync('public/library/tunes.txt', 'utf8')
const library = await readLibrary(text)

describe('the tune library', () => {
  test('every tune is read, with its own lasting id', { timeout: 30_000 }, async () => {
    expect(library.length).toBeGreaterThan(5100)
    expect(new Set(library.map((t) => t.id)).size).toBe(library.length)
    expect((await readLibrary(text)).map((t) => t.id)).toEqual(library.map((t) => t.id))
    expect([...new Set(library.map((t) => t.playlist))]).toEqual([
      'Jazz standards', 'Brazilian', 'Latin', 'Blues', 'Pop', 'Country', 'Gypsy jazz', 'Dixieland & trad', 'Christmas',
      'Bluegrass', 'Fiddle tunes', 'Choro', 'Tango', 'Chansons', 'Film music', 'The Beatles', 'Stevie Wonder', 'Steely Dan', 'Modern jazz', 'More jazz tunes',
    ])
    // Settings and setlists hang on ids: this one must never change
    expect(library.find((t) => t.chart.title === 'Autumn Leaves')?.id).toMatchInlineSnapshot(`"lib-1sso6bt9i530z"`)
  })

  test('the tune a first visit opens on is the one in the library', () => {
    expect(library.find((t) => t.id === OPENING_TUNE.id)).toEqual(OPENING_TUNE)
  })

  test('every chord is understood and the band can play every tune', () => {
    for (const { chart } of library) {
      expect(unknownChords(chart), chart.title).toEqual([])
      const { timeline } = arrange(chart, getStyle(chart.style), 0, 1)
      expect(timeline.slots.length, chart.title).toBeGreaterThan(1)
    }
  }, 60_000)

  test('the first playlist is there before the rest has been read', async () => {
    const parts: number[] = []
    const all = await readLibrary(text, undefined, (first) => parts.push(first.length))
    expect(parts).toEqual([1460])
    expect(all.length).toBe(library.length)
  })

  test('a tune the user imported replaces the one in the library', () => {
    const [first, second] = library
    const mine = [{ ...first, id: 'mine', source: 'import' as const, playlist: 'Jazz 1460' }]
    expect(withoutImported([first, second], mine)).toEqual([second])
    expect(withoutImported([first, second], [{ ...first, id: 'own', source: 'own' }])).toEqual([first, second])
  })
})
