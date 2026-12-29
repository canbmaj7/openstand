import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { unknownChords } from '../src/formats/ireal'
import { OPENING_TUNE } from '../src/library/openingTune'
import { FIRST_FOUR, startTunes } from '../src/library/startTunes'
import { firstTunes } from '../src/library/startingLists'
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

  test('the start page has the same tunes before and after the library is in', () => {
    expect(FIRST_FOUR).toEqual(firstTunes(library, 4))
    expect(startTunes(FIRST_FOUR, {}, false)).toEqual(FIRST_FOUR)
    const played = (last: number) => ({ last, bpm: 120, keys: [0], seconds: 60, choruses: 1, days: {} })
    const [a, b] = [library[1000], FIRST_FOUR[1]]
    const log = { [a.id]: played(1), [b.id]: played(2), 'import-gone': played(3) }
    expect(startTunes(FIRST_FOUR, log, false)).toBeNull() // one of them is still to come
    expect(startTunes([a, ...FIRST_FOUR], log, false)).toEqual([b, a])
    expect(startTunes(FIRST_FOUR, log, true)).toEqual([b])
  })

  test('every chord is understood and the band can play every tune', () => {
    for (const { chart } of library) {
      expect(unknownChords(chart), chart.title).toEqual([])
      const { timeline } = arrange(chart, getStyle(chart.style), 0, 1)
      expect(timeline.slots.length, chart.title).toBeGreaterThan(1)
    }
  }, 60_000)

  test('a tune with the same chords twice is shown once, and stays in its own list', () => {
    const ipanema = library.filter((t) => t.chart.title === 'Girl From Ipanema, The')
    expect(ipanema.map((t) => [t.playlist, t.twin ?? false])).toEqual([['Jazz standards', false], ['Brazilian', true]])
    // The same name with other chords is another tune
    expect(library.filter((t) => t.chart.title === 'Oblivion').map((t) => t.twin)).toEqual([undefined, undefined])
    expect(library.filter((t) => t.twin).length).toBeGreaterThan(50)
    expect(library.some((t) => t.chart.sourceStyle === '.')).toBe(false)
  })

  test('a tune the user imported replaces the one in the library', () => {
    const [first, second] = library
    const mine = [{ ...first, id: 'mine', source: 'import' as const, playlist: 'Jazz 1460' }]
    expect(withoutImported([first, second], mine)).toEqual([second])
    expect(withoutImported([first, second], [{ ...first, id: 'own', source: 'own' }])).toEqual([first, second])
  })
})
