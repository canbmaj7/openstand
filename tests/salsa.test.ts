import { describe, expect, test } from 'vitest'
import { generateBass } from '../src/engine/bass'
import { generateComp } from '../src/engine/comp'
import { generateDrums } from '../src/engine/drums'
import { PPQ } from '../src/engine/events'
import { montunoVoices, nextLead } from '../src/engine/montuno'
import { buildTimeline } from '../src/engine/timeline'
import { mapStyle } from '../src/formats/ireal'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { getStyle } from '../src/styles'
import { DRUM_NOTES } from '../src/styles/drums'

const IDS = ['salsa-2-3', 'salsa-3-2', 'mambo', 'guaguanco', 'guajira', 'songo', 'timba']
const chart = chartFromMeasures({ title: 'S', style: 'salsa-2-3', key: 0, bpm: 185 }, [['C-7'], ['F7'], ['Bb^7'], ['G7'], ['C-7', 'F7'], ['D-7'], ['G7'], ['C-7']])
const { bars, slots, clicks, countIn } = buildTimeline(chart, 0, 2)
const near = (tick: number, beat: number) => Math.abs(tick / PPQ - beat) < 0.08

describe('salsa', () => {
  test('the clave never turns round, also where the bells take over from the sticks', () => {
    for (const id of [...IDS, 'son-montuno-2-3']) {
      const { drums, firstChorus } = getStyle(id)
      const claves = generateDrums(bars, drums, 0.5, clicks, drums, 'latin', firstChorus?.drums).filter((e) => e.note === DRUM_NOTES.claves)
      const strokes = bars.filter((b) => b.measure >= 0).map((b) => claves.filter((e) => e.tick / PPQ >= b.start - 0.1 && e.tick / PPQ < b.start + 3.9).length)
      const first = ['salsa-3-2', 'guaguanco'].includes(id) ? 3 : 2
      expect(strokes, id).toEqual(strokes.map((_, i) => (i % 2 ? 5 - first : first)))
    }
  })

  test('the bass has the root of the coming chord on four', () => {
    for (const id of [...IDS.filter((i) => i !== 'mambo'), 'son-montuno-2-3', 'son-montuno-3-2', 'afro-cuban', 'cha-cha']) {
      const style = getStyle(id)
      const line = generateBass(slots, style.bass, 0.5)
      slots.forEach((slot, i) => {
        const next = slots[i + 1]
        if (slot.measure < 0 || slot.beats !== 4 || !next) return
        const four = line.find((e) => near(e.tick, slot.start + 3))
        expect(four && four.note % 12, `${id} ${i}`).toBe(next.chord.bass)
      })
    }
  })

  test('the montuno has octaves outside and other notes of the chord inside, and pushes the next chord', () => {
    const comp = generateComp(slots, getStyle('salsa-2-3').comp, 0.5, countIn, undefined, 'latin')
    const second = slots.filter((s) => s.measure >= 0)[1]
    const at = (beat: number) => comp.filter((e) => near(e.tick, second.start + beat)).map((e) => e.note).sort((a, b) => a - b)
    const push = at(-0.5)
    expect(push).toHaveLength(2)
    expect(push[1] - push[0]).toBe(12)
    expect([5, 9, 0, 3]).toContain(push[0] % 12)
    expect(at(0).length).toBeGreaterThan(0) // the beat after the push is played too
    for (const n of at(0)) expect(n > push[0] && n < push[1]).toBe(true)
  })

  test('the lead moves by step and stays in its octave', () => {
    let lead = nextLead(parseChord('C-7')!)
    for (const symbol of ['F7', 'Bb^7', 'Eb^7', 'Ah7', 'D7b9', 'G-6', 'E13', 'C', 'F#o7']) {
      const chord = parseChord(symbol)!
      const next = nextLead(chord, lead)
      expect(Math.abs(next - lead), symbol).toBeLessThanOrEqual(3)
      expect(montunoVoices(chord, next).inner.length, symbol).toBeGreaterThan(0)
      lead = next
    }
  })

  test('the sticks and the bell are the ones in the books', () => {
    const played = (id: string, drum: 'sidestick' | 'cowbell', first: boolean) => {
      const { drums, firstChorus } = getStyle(id)
      const groove = (first ? firstChorus!.drums! : drums).grooves.middle[0]
      return groove.hits.filter(([, d]) => d === drum).map(([at]) => at).sort((a, b) => a - b)
    }
    expect(played('salsa-2-3', 'sidestick', true)).toEqual([0, 1, 2, 2.5, 3.5, 4, 5, 5.5, 6.5, 7.5])
    expect(played('salsa-3-2', 'sidestick', true)).toEqual([0, 1, 1.5, 2.5, 3.5, 4, 5, 6, 6.5, 7.5])
    expect(played('salsa-3-2', 'cowbell', false)).toEqual([0, 1, 1.5, 2, 3, 3.5, 4, 5, 6, 7, 7.5])
  })

  test('names lead to them', () => {
    const names: Record<string, string> = { Salsa: 'salsa-2-3', 'Latin-Salsa': 'salsa-2-3', 'Salsa 3-2': 'salsa-3-2', Mambo: 'mambo', Rumba: 'guaguanco', 'Danzón': 'danzon', Danzon: 'danzon', 'Salsa-Cuba: Bolero': 'bolero', Afro: 'afro-cuban' }
    for (const [name, id] of Object.entries(names)) expect(mapStyle(name), name).toBe(id)
    for (const id of [...IDS, 'danzon']) expect(mapStyle(getStyle(id).name), id).toBe(id)
  })
})
