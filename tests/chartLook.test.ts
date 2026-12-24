import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generateDrums } from '../src/engine/drums'
import { buildTimeline } from '../src/engine/timeline'
import { textToChart } from '../src/formats/chartText'
import { parseChord } from '../src/music/chords'
import { plainChordParts } from '../src/music/chordText'
import { emptyChart } from '../src/music/edit'
import { INSTRUMENTS, viewOffset } from '../src/music/instrument'
import { getStyle } from '../src/styles'
import { DRUM_NOTES } from '../src/styles/drums'
import { DEFAULT_LOOK, parseLook } from '../src/ui/chartLook'

test('chord symbols in letters', () => {
  const written = (symbol: string) => {
    const p = plainChordParts(parseChord(symbol)!, 0, 'letters', false, true)
    return p.root + p.accidental + p.quality + p.extensions
  }
  const expected: Record<string, string> = {
    'C-7': 'Cm7', 'C-': 'Cm', 'C^7': 'Cmaj7', 'C^9': 'Cmaj9', C7: 'C7', Ch7: 'Cm7♭5', Co7: 'Cdim7', 'C+': 'Caug', 'C-^7': 'Cm(maj7)', C7b9: 'C7♭9', 'Bb-11': 'B♭m11', 'C^7#11': 'Cmaj7♯11',
  }
  for (const [symbol, text] of Object.entries(expected)) expect(written(symbol), symbol).toBe(text)
})

test('a saved look is read back, and anything else falls back', () => {
  const look = { symbols: 'letters', accidentals: 'flats', sections: 'filled', playMark: false, repeatSign: true, diagrams: 'ukulele' } as const
  expect(parseLook(JSON.stringify(look))).toEqual(look)
  for (const raw of [null, '', 'null', '[]', '{"symbols":3}', '{']) expect(parseLook(raw)).toEqual(DEFAULT_LOOK)
})

test('F and G parts are written above concert pitch', () => {
  expect(INSTRUMENTS.map((i) => [i.id, viewOffset(i.id)])).toEqual([['C', 0], ['Bb', 2], ['Eb', 9], ['F', 7], ['G', 5]])
})

test('the count-in is played with the chosen sound', () => {
  const chart = textToChart('C7 | F7 |]', emptyChart()).chart
  const style = getStyle('medium-swing')
  const { bars, clicks } = buildTimeline(chart, 0, 1)
  const count = generateDrums(bars, style.drums, 0.66, clicks, style.drums, 'jazz', undefined, 'claves').filter((e) => e.note === DRUM_NOTES.claves)
  expect(count).toHaveLength(clicks.length)
  expect(arrange(chart, style, 0, 1, {}, 120, { countInSound: 'cowbell' }).midi).toContain(DRUM_NOTES.cowbell)
})
