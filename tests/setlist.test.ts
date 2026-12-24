import { describe, expect, test } from 'vitest'
import { addTune, addTunes, createSetlist, freeName, insertAt, move, nextTuneId, removeAt, type Setlist } from '../src/music/setlist'

const sample = (tuneIds: string[] = ['a', 'b', 'c']): Setlist => ({
  id: 'set-1',
  name: 'Jazz Night',
  tuneIds,
  updatedAt: 1000,
})

describe('setlist helpers', () => {
  test('createSetlist trims the name and falls back when blank', () => {
    expect(createSetlist('  Gig Set  ', 'id-1', 42)).toEqual({
      id: 'id-1',
      name: 'Gig Set',
      tuneIds: [],
      updatedAt: 42,
    })
    expect(createSetlist('   ', 'id-2', 43).name).toBe('Untitled setlist')
  })

  test('addTune appends a tune id and ignores duplicates', () => {
    const s = sample(['a', 'b'])
    const added = addTune(s, 'c')
    expect(added.tuneIds).toEqual(['a', 'b', 'c'])
    expect(s.tuneIds).toEqual(['a', 'b'])

    const duplicate = addTune(added, 'b')
    expect(duplicate).toBe(added)
  })

  test('removeAt removes an item by index and ignores invalid indices', () => {
    const s = sample(['a', 'b', 'c'])
    expect(removeAt(s, 1).tuneIds).toEqual(['a', 'c'])
    expect(removeAt(s, -1)).toBe(s)
    expect(removeAt(s, 3)).toBe(s)
  })

  test('move reorders tunes and ignores out-of-bounds or no-op moves', () => {
    const s = sample(['a', 'b', 'c'])
    expect(move(s, 0, 2).tuneIds).toEqual(['b', 'c', 'a'])
    expect(move(s, 2, 0).tuneIds).toEqual(['c', 'a', 'b'])
    expect(move(s, 1, 1)).toBe(s)
    expect(move(s, -1, 1)).toBe(s)
    expect(move(s, 0, 5)).toBe(s)
  })

  test('nextTuneId returns the following tune id or null at the end', () => {
    const s = sample(['a', 'b', 'c'])
    expect(nextTuneId(s, 'a')).toBe('b')
    expect(nextTuneId(s, 'b')).toBe('c')
    expect(nextTuneId(s, 'c')).toBeNull()
    expect(nextTuneId(s, 'missing')).toBeNull()
    expect(nextTuneId(sample([]), 'a')).toBeNull()
  })

  test('nextTuneId with repeat goes back to the first tune after the last', () => {
    const s = sample(['a', 'b', 'c'])
    expect(nextTuneId(s, 'b', true)).toBe('c')
    expect(nextTuneId(s, 'c', true)).toBe('a')
    expect(nextTuneId(sample(['a']), 'a', true)).toBe('a')
    expect(nextTuneId(s, 'missing', true)).toBeNull()
  })
})

describe('names and undo', () => {
  test('a name another setlist has gets a number, whatever its capitals', () => {
    const others = [createSetlist('Gig'), createSetlist('gig 2')]
    expect(freeName('GIG', others)).toBe('GIG 3')
    expect(freeName(' New ', others)).toBe('New')
    expect(freeName('x'.repeat(200), []).length).toBe(80)
  })

  test('a removed tune goes back where it was', () => {
    const list = addTunes(createSetlist('Gig'), ['a', 'b', 'c'])
    expect(insertAt(removeAt(list, 1), 'b', 1).tuneIds).toEqual(['a', 'b', 'c'])
    expect(insertAt(list, 'b', 0)).toBe(list)
  })
})
