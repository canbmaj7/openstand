import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { unknownChords } from '../src/formats/ireal'
import { readLibrary, withoutImported } from '../src/library/tuneLibrary'
import { getStyle } from '../src/styles'

const text = readFileSync('public/library/tunes.txt', 'utf8')
const library = await readLibrary(text)

describe('the tune library', () => {
  test('every tune is read, with its own lasting id', async () => {
    expect(library.length).toBeGreaterThan(2200)
    expect(new Set(library.map((t) => t.id)).size).toBe(library.length)
    expect((await readLibrary(text)).map((t) => t.id)).toEqual(library.map((t) => t.id))
    expect([...new Set(library.map((t) => t.playlist))]).toEqual(['Jazz standards', 'Brazilian', 'Latin', 'Blues', 'Pop', 'Country'])
    // Settings and setlists hang on ids: this one must never change
    expect(library.find((t) => t.chart.title === 'Autumn Leaves')?.id).toMatchInlineSnapshot(`"lib-1sso6bt9i530z"`)
  })

  test('every chord is understood and the band can play every tune', () => {
    for (const { chart } of library) {
      expect(unknownChords(chart), chart.title).toEqual([])
      const { timeline } = arrange(chart, getStyle(chart.style), 0, 1)
      expect(timeline.slots.length, chart.title).toBeGreaterThan(1)
    }
  }, 60_000)

  test('a tune the user imported replaces the one in the library', () => {
    const [first, second] = library
    const mine = [{ ...first, id: 'mine', source: 'import' as const, playlist: 'Jazz 1460' }]
    expect(withoutImported([first, second], mine)).toEqual([second])
    expect(withoutImported([first, second], [{ ...first, id: 'own', source: 'own' }])).toEqual([first, second])
  })
})
