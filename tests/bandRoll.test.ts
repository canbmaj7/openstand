import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { getStyle, STYLES } from '../src/styles'
import { bandRoll, degreeIn, isBlack, lastBy, nameIn, rollKeys } from '../src/ui/bandRoll'

const chart = (style: string) => chartFromMeasures({ title: 'T', style, key: 0, bpm: 130, time: [4, 4] }, [['D-7'], ['G7'], ['C^7'], ['C^7', 'A7']])

test('the roll has every bar from the first, and every note of the chords', () => {
  for (const style of STYLES) {
    const { band, timeline } = arrange(chart(style.id), getStyle(style.id), 0, 2)
    const roll = bandRoll(band, timeline)
    expect(roll.bars[0]).toMatchObject({ at: 0, measure: 0, chorus: 0 })
    expect(roll.bars.filter((b) => b.measure >= 0)).toHaveLength(8)
    expect(roll.bars[3].chords).toHaveLength(2)
    const notes = roll.strokes.flatMap((s) => s.notes)
    expect(notes, style.id).toHaveLength(band.filter((e) => e.channel === 1).length)
    for (const s of roll.strokes) expect(s.chord, style.id).not.toBeNull()
    for (const { note } of notes) expect(note >= roll.range[0] && note <= roll.range[1]).toBe(true)
  }
})

test('a chord played just before its bar is named after the bar it leads to', () => {
  const { timeline } = arrange(chart('medium-swing'), getStyle('medium-swing'), 0, 1)
  const at = (beat: number, notes: number[]) => notes.map((note) => ({ tick: (timeline.countIn + beat) * 480, channel: 1, note, velocity: 80, duration: 200 }))
  // F B E, the G7 that comes on the next beat; then F A C E, still D minor
  expect(bandRoll(at(3.5, [53, 59, 64]), timeline).strokes[0].chord?.root).toBe(7)
  expect(bandRoll(at(2, [53, 57, 60, 64]), timeline).strokes[0].chord?.root).toBe(2)
})

test('notes are named by their place in the chord', () => {
  const chord = (symbol: string) => parseChord(symbol)!
  expect([56, 62, 53].map((n) => nameIn(chord('E7'), 'E', n))).toEqual(['G♯', 'D', 'F'])
  expect([63, 70, 73].map((n) => degreeIn(chord('C7'), n))).toEqual(['♯9', '♭7', '♭9'])
  expect([63, 70, 74].map((n) => degreeIn(chord('C-7'), n))).toEqual(['♭3', '♭7', '9'])
  expect(degreeIn(chord('C6'), 69)).toBe('6')
  expect(degreeIn(chord('C13'), 69)).toBe('13')
})

test('the keyboard starts and ends on white keys, the black ones between them', () => {
  const keys = rollKeys(49, 70)
  expect([keys[0].note, keys.at(-1)!.note]).toEqual([48, 71])
  expect(isBlack(keys[0].note) || isBlack(keys.at(-1)!.note)).toBe(false)
  const white = keys.filter((k) => !k.black)
  expect(white.reduce((sum, k) => sum + k.width, 0)).toBeCloseTo(1)
  const cSharp = keys.find((k) => k.note === 49)!
  expect(cSharp.left).toBeGreaterThan(keys[0].left)
  expect(cSharp.left + cSharp.width).toBeLessThan(keys[2].left + keys[2].width)
})

test('the last one started is found', () => {
  const list = [{ at: 0 }, { at: 1.5 }, { at: 4 }]
  expect([-1, 0, 1.4, 1.5, 9].map((b) => lastBy(list, b))).toEqual([-1, 0, 0, 1, 2])
})
