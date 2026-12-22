import { expect, test } from 'vitest'
import { chordTones, parseChord } from '../src/music/chords'
import { pianoVoicings, voicingNames } from '../src/music/pianoVoicings'

const chord = (s: string) => parseChord(s)!
const named = (symbol: string, kind: 'rootless' | 'hands') =>
  pianoVoicings(chord(symbol), kind).map(({ left, right }) =>
    [left, right].filter((h) => h.length).map((h) => voicingNames(chord(symbol), symbol.match(/^[A-G][b#]?/)![0], h).join(' ')).join(' | '),
  )

test('the voicings a pianist knows', () => {
  expect(named('D-7', 'rootless')).toEqual(['C E F A', 'F A C E'])
  expect(named('G7', 'rootless')).toEqual(['F A B E', 'B E F A']) // the lower one first
  expect(named('C^7', 'hands')).toEqual(['C B | E G D'])
  expect(named('G7', 'hands')).toEqual(['G F | B E A'])
  expect(named('C7/E', 'hands')).toEqual(['E | E A Bb D'])
})

test('notes are named by their place in the chord', () => {
  expect(named('C7#9', 'hands')).toEqual(['C Bb | E G D#'])
  expect(named('C-7', 'hands')).toEqual(['C Bb | Eb G D'])
  expect(named('F7#11', 'hands')).toEqual(['F Eb | A B G'])
  expect(named('Bh7', 'hands')).toEqual(['B A | D F B'])
})

test('a triad has only its close position', () => {
  for (const s of ['C', 'C-', 'C5', 'C2', 'C+']) expect(pianoVoicings(chord(s), 'hands'), s).toEqual([])
})

test('every voicing has the chord in it and lies in the middle of the keyboard, hands apart', () => {
  for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
    for (const quality of ['^7', '^9', '6', '-7', '-9', '-11', '-6', 'h7', 'o7', '7', '13', '7b9', '7#9', '7#11', '7alt', '7sus', '9sus', '-^7', '^7#5'])
      for (const bass of ['', '/E', '/Bb']) {
        const c = chord(root + quality + bass)
        for (const kind of ['rootless', 'hands'] as const) {
          const all = pianoVoicings(c, kind)
          expect(all.length, root + quality).toBe(kind === 'rootless' ? 2 : 1)
          for (const { left, right } of all) {
            const notes = [...left, ...right]
            const pcs = new Set(notes.map((n) => (n - c.root + 120) % 12))
            const third = chordTones(c)[1]
            expect(pcs.has(third), `${root + quality + bass} ${kind}`).toBe(true)
            expect(new Set(notes).size).toBe(notes.length)
            expect(Math.min(...notes)).toBeGreaterThanOrEqual(36)
            expect(Math.max(...notes)).toBeLessThan(84)
            if (right.length) {
              if (!bass) expect((left[1] - left[0]), root + quality).toBe(chordTones(c)[3])
              expect(Math.max(...left)).toBeLessThan(Math.min(...right))
              expect(Math.max(...left) - Math.min(...left)).toBeLessThanOrEqual(12)
            }
          }
        }
      }
})
