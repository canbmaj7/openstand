import { expect, test } from 'vitest'
import { FORMS, newChart } from '../src/music/forms'
import { parseBarInput } from '../src/music/notation'
import { chordsOfKey, chordsOfTune } from '../src/music/quickChords'

test('the chords of every key can be read back, spelled as the key is', () => {
  for (let key = 0; key < 12; key++) {
    for (const minor of [undefined, true] as const) {
      const chords = chordsOfKey({ key, minor })
      expect(new Set(chords.map((c) => c[0])).size, chords.join(' ')).toBe(7) // each letter once
      for (const c of chords) expect(parseBarInput(c, [4, 4]).ok, c).toBe(true)
    }
  }
})

test('the chords of the tune leave out those of the key', () => {
  const blues = newChart({ title: '', style: 'medium-swing', bpm: 120, key: 0, minor: false, time: [4, 4], form: 'blues' })
  const own = chordsOfTune(blues)
  expect(own.slice(0, 2).sort()).toEqual(['C7', 'F7'])
  expect(own).not.toContain('G7')
  expect(chordsOfTune(newChart({ title: '', style: 'medium-swing', bpm: 120, key: 0, minor: false, time: [4, 4], form: FORMS[0].id }))).toEqual([])
})

test('chords can be typed in small letters', () => {
  for (const [typed, symbol] of [['dm7', 'D-7'], ['bb7', 'Bb7'], ['ebmaj7', 'Eb^7']]) {
    expect(parseBarInput(typed, [4, 4])).toMatchObject({ ok: true, chords: [{ symbol }] })
  }
})
