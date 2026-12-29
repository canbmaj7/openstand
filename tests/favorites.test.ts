import { describe, expect, test } from 'vitest'
import { makeBackup, parseBackup } from '../src/formats/backup'
import { mark, parseFavorites, toggleFavorite } from '../src/library/favorites'
import { mergePracticeLog, type PracticeEntry } from '../src/library/practiceLog'

const entry = (seconds: number): PracticeEntry => ({ seconds, choruses: 2, last: 1, bpm: 120, keys: [0], days: {} })

describe('favorites', () => {
  test('toggle, the newest first, and survive a broken store', () => {
    expect(toggleFavorite(['a'], 'b')).toEqual(['b', 'a'])
    expect(toggleFavorite(['b', 'a'], 'b')).toEqual(['a'])
    expect(mark(['b', 'a'], ['a', 'c'], true)).toEqual(['c', 'b', 'a'])
    expect(mark(['b', 'a'], ['a', 'c'], false)).toEqual(['b'])
    expect(parseFavorites('["a",1,"a"]')).toEqual(['a'])
    expect(parseFavorites('{')).toEqual([])
  })

  test('are in backups with the practice log; older backups have neither', () => {
    const at = '2026-12-22T00:00:00.000Z'
    const parsed = parseBackup(makeBackup([], [], [], at, { favorites: ['a'], known: ['b'], practiceLog: { a: entry(60) } }))
    expect(parsed.favorites).toEqual(['a'])
    expect(parsed.known).toEqual(['b'])
    expect(parsed.practiceLog).toEqual({ a: entry(60) })
    expect(parseBackup(makeBackup([], [], [], at)).favorites).toBeUndefined()
  })

  test('restoring a log follows changed ids and never counts twice', () => {
    const ids = new Map([['old', 'new']])
    const once = mergePracticeLog({ b: entry(90) }, { old: entry(60), b: entry(30) }, ids)
    expect(once).toEqual({ new: entry(60), b: entry(90) })
    expect(mergePracticeLog(once, { old: entry(60) }, ids)).toEqual(once)
  })
})
