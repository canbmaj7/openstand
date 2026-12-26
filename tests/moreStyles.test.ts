import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generateComp } from '../src/engine/comp'
import { generateDrums } from '../src/engine/drums'
import { PPQ } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { textToChart } from '../src/formats/chartText'
import { mapStyle } from '../src/formats/ireal'
import { closeCompTones, colourTones, parseChord } from '../src/music/chords'
import { emptyChart } from '../src/music/edit'
import { getStyle, STYLES } from '../src/styles'
import { DRUM_NOTES } from '../src/styles/drums'
import { withSounds } from '../src/styles/sounds'

const NEW = [
  'slow-swing', 'medium-up-swing', 'trad-jazz', 'new-orleans-swing', 'ballad-even', 'ballad-double-time', 'even-16ths', 'latin-jazz', 'latin-swing',
  'electric-bossa', 'bossa-swing', 'son-montuno-2-3', 'son-montuno-3-2', 'rock', 'slow-rock', 'rnb', 'house',
  'guitar-trio', 'cool-cats', 'soul-jazz', 'even-8ths-open', 'long-notes', 'ballad-melodic', 'glam-funk', 'virtual-funk',
  'salsa-2-3', 'salsa-3-2', 'mambo', 'guaguanco', 'guajira', 'danzon', 'songo', 'timba',
  'chicago-shuffle', 'texas-shuffle', 'flat-tire', 'jump-blues', 'rhumba-blues',
]
const read = (text: string) => textToChart(text, emptyChart()).chart
const form = read('[A] C^7 | A-7 | D-7 | G7 |\n[B] F-7 | Bb7 | Eb^7 | . |\n[A] D-7 | G7 | C6 | . |]')

describe('the newer styles', () => {
  test('each keeps its tempo in range and its patterns inside the bar', () => {
    for (const id of NEW) {
      const style = getStyle(id)
      expect(style.id).toBe(id)
      expect(style.tempo.default, id).toBeGreaterThanOrEqual(style.tempo.min)
      expect(style.tempo.default, id).toBeLessThanOrEqual(style.tempo.max)
      if (style.bass.mode === 'pattern') {
        for (const [beats, patterns] of Object.entries(style.bass.patterns)) {
          for (const pattern of patterns) for (const n of pattern) expect(n.at, `${id} bass ${beats}`).toBeLessThan(Number(beats))
        }
      }
      for (const [beats, rhythms] of Object.entries(style.comp.rhythms)) {
        for (const rhythm of rhythms) for (const [at, dur] of rhythm) expect(at + dur, `${id} comp ${beats}`).toBeLessThanOrEqual(Number(beats) + 0.5)
      }
      for (const { bars, hits } of Object.values(style.drums.grooves).flat()) {
        for (const [at] of hits) expect(at, `${id} drums`).toBeLessThan(bars * 4)
      }
      expect(arrange(form, style, 0, 2).midi.length).toBeGreaterThan(1000)
    }
  })

  test('the clave keeps its direction through the whole tune', () => {
    const { bars, clicks } = buildTimeline(form, 0, 2)
    for (const [id, first] of [['son-montuno-2-3', 2], ['son-montuno-3-2', 3]] as const) {
      const style = getStyle(id)
      const claves = generateDrums(bars, style.drums, 0.5, clicks).filter((e) => e.note === DRUM_NOTES.claves)
      const strokes = bars.filter((b) => b.measure >= 0).map((b) => claves.filter((e) => e.tick / PPQ >= b.start - 0.1 && e.tick / PPQ < b.start + 3.9).length)
      expect(strokes, id).toEqual(strokes.map((_, i) => (i % 2 ? 5 - first : first)))
    }
  })

  test('Latin / Swing plays Latin on A and walks on the bridge and behind the solos', () => {
    const style = getStyle('latin-swing')
    const { bars } = buildTimeline(form, 0, 3)
    const notes = trackNotes(arrange(form, style, 0, 3).midi)
    for (const bar of bars.filter((b) => b.measure >= 0)) {
      const inBar = (channel: number) => notes.filter((n) => n.channel === channel && n.beat >= bar.start - 0.06 && n.beat < bar.start + bar.beats - 0.06)
      const swings = bar.chorus === 1 || (bar.measure >= 4 && bar.measure < 8)
      const bell = inBar(9).filter((n) => n.note === DRUM_NOTES.rideBell).length
      expect(bell > 0, `bar ${bar.measure}`).toBe(!swings)
      // Four to the bar, and now and then a quiet kick into the next one
      if (swings) expect(inBar(0).filter((n) => Math.abs(n.beat - Math.round(n.beat)) < 0.06), `bar ${bar.measure}`).toHaveLength(4)
      expect(inBar(0).length).toBeGreaterThan(0)
    }
  })

  test('chosen sounds reach both feels', () => {
    const style = withSounds(getStyle('bossa-swing'), { bass: 33, comp: null, drums: 40 })
    expect(style.contrast?.bass.program).toBe(33)
    expect(style.contrast?.drums.kit).toBe(40)
  })

  test('a style name with nothing closer finds them', () => {
    const names: Record<string, string> = {
      Dixieland: 'trad-jazz', 'Medium Up Swing': 'medium-up-swing', 'Slow Swing': 'slow-swing', 'New Orleans Swing': 'new-orleans-swing', 'Latin-Swing': 'latin-swing',
      'Latin/Swing': 'latin-swing', 'Bossa/Swing': 'bossa-swing', 'Even 16ths': 'even-16ths', 'Ballad Even': 'ballad-even', 'Son Montuno 3-2': 'son-montuno-3-2',
      'Slow Rock': 'slow-rock', 'Rock Ballad': 'slow-rock', Rock: 'rock', "R'n'B": 'rnb', House: 'house', 'Slow Bossa': 'bossa-nova',
    }
    for (const [name, id] of Object.entries(names)) expect(mapStyle(name), name).toBe(id)
    // Every style's own name leads back to it or to a style that plays much the same
    for (const id of NEW.filter((n) => n !== 'ballad-double-time')) expect(mapStyle(getStyle(id).name), id).toBe(id)
    expect(STYLES.map((s) => s.name)).toHaveLength(new Set(STYLES.map((s) => s.name)).size)
  })
})

test('close chords have the colour that is written', () => {
  const pcs = (symbol: string) => closeCompTones(parseChord(symbol)!)
  expect(pcs('C7')).toEqual([0, 4, 7, 10])
  expect(pcs('C9')).toEqual([2, 4, 7, 10])
  expect(pcs('C13')).toEqual([0, 4, 9, 10])
  expect(pcs('C^13')).toEqual([0, 4, 9, 11])
  expect(pcs('C-11')).toEqual([0, 3, 5, 10])
  expect(pcs('C7b9')).toEqual([1, 4, 7, 10])
  expect(pcs('C7#11')).toEqual([0, 4, 6, 10])
  expect(colourTones(parseChord('C6')!)).toEqual([])
  expect(colourTones(parseChord('C7b9')!)).toEqual([13])
  const { slots } = buildTimeline(read('C^13 |]'), 0, 1)
  const comp = generateComp(slots, getStyle('slow-rock').comp, 0.5, 8)
  expect(comp.some((e) => e.note % 12 === 9)).toBe(true)
})

// Note-ons of a MIDI file, with their beat
function trackNotes(midi: Uint8Array): { channel: number; note: number; beat: number }[] {
  const out: { channel: number; note: number; beat: number }[] = []
  let at = 14
  while (at < midi.length) {
    const end = at + 8 + ((midi[at + 4] << 24) | (midi[at + 5] << 16) | (midi[at + 6] << 8) | midi[at + 7])
    let i = at + 8
    let tick = 0
    const varLen = () => {
      let v = 0
      for (;;) {
        const b = midi[i++]
        v = (v << 7) | (b & 0x7f)
        if (b < 0x80) return v
      }
    }
    while (i < end) {
      tick += varLen()
      const status = midi[i++]
      if (status === 0xff) {
        i++
        const length = varLen()
        i += length
      } else {
        const kind = status & 0xf0
        if (kind === 0x90 && midi[i + 1] > 0) out.push({ channel: status & 0x0f, note: midi[i], beat: tick / PPQ })
        i += kind === 0xc0 || kind === 0xd0 ? 1 : 2
      }
    }
    at = end
  }
  return out
}
