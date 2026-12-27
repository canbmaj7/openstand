import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { BASS_CHANNEL, generateBass } from '../src/engine/bass'
import { DRUM_CHANNEL, generateDrums } from '../src/engine/drums'
import { PPQ } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { mapStyle } from '../src/formats/ireal'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'
import { DRUM_NOTES } from '../src/styles/drums'

const chart = chartFromMeasures({ title: 'Brazil Check', style: 'partido-alto', key: 0, bpm: 108 }, [
  ['C^7'],
  ['A7'],
  ['D-7'],
  ['G7'],
])

const hasMidiProgram = (midi: Uint8Array, channel: number, program: number) =>
  midi.some((b, i) => b === (0xc0 | channel) && midi[i + 1] === program)

// Where a style's first groove plays these drums
const at = (id: string, ...drums: string[]) =>
  getStyle(id).drums.grooves.middle[0].hits.filter(([, d]) => drums.includes(d)).map(([b]) => b).sort((a, b) => a - b)

describe('partido-alto, baiao, and choro styles', () => {
  test('registers all three styles with expected metadata and comp programs', () => {
    const expected: Array<[string, string, number]> = [
      ['partido-alto', 'Partido Alto', 24],
      ['baiao', 'Baião', 21],
      ['choro', 'Choro', 25],
    ]
    for (const [id, name, program] of expected) {
      const style = getStyle(id)
      expect(style.id).toBe(id)
      expect(style.name).toBe(name)
      expect(style.family).toBe('latin')
      expect(style.swing).toBe(0.5)
      expect(style.comp.program).toBe(program)
      expect(hasMidiProgram(arrange(chart, style, 0, 1).midi, 1, program), id).toBe(true)
    }
  })

  test('plays the chord root on beat 1 of the first chord in the bass of baião and choro', () => {
    const timeline = buildTimeline(chart, 0, 1)
    const firstSlot = timeline.slots.find((s) => s.measure >= 0)!
    expect(firstSlot).toBeDefined()

    for (const id of ['baiao', 'choro']) {
      const style = getStyle(id)
      const bass = generateBass(timeline.slots, style.bass, style.swing)
      expect(bass.every((e) => e.channel === BASS_CHANNEL), id).toBe(true)
      const beat1 = bass.find((e) => Math.abs(e.tick / PPQ - firstSlot.start) < 0.08)
      expect(beat1, `${id} beat 1`).toBeDefined()
      expect(beat1!.note % 12, id).toBe(firstSlot.chord.root)
    }
  })

  test('partido alto shares one phrase and leaves out beat one', () => {
    const style = getStyle('partido-alto')
    const phrase = [0.25, 1, 1.5, 2, 2.5, 3.25, 3.75]
    expect(style.comp.rhythms['4']!.map((bar) => bar.map(([at]) => at))).toEqual([phrase])
    expect(at('partido-alto', 'kick', 'sidestick').filter((b) => b < 4)).toEqual(phrase)
    expect(style.bass.mode === 'pattern' && style.bass.patterns['4']!.map((bar) => bar.map((n) => n.at))).toEqual([phrase, phrase])
  })

  test('the percussion is the one in the transcriptions', () => {
    expect(at('samba', 'sidestick')).toEqual([0, 0.5, 1, 1.25, 1.75, 2.25, 2.75, 3.25, 3.5, 4, 4.5, 5, 5.25, 5.75, 6.25, 6.75, 7.25, 7.5])
    expect(at('baiao', 'kick')).toEqual([0, 0.75, 2, 2.75, 4, 4.75, 6, 6.75])
    expect(at('xote', 'kick')).toEqual([0, 2, 3])
    expect(at('xaxado', 'kick')).toEqual([0, 0.75, 1.5, 2, 2.75, 3.5])
    expect(at('maracatu', 'kick')).toEqual([0, 1.25, 2.25, 3.25])
    expect(at('maracatu', 'agogoHigh', 'agogoLow')).toEqual([0, 0.5, 1, 1.5, 2, 2.25, 2.75, 3, 3.5])
    expect(at('ijexa', 'agogoHigh')).toEqual([0, 0.25, 2, 2.5])
    expect(at('ijexa', 'agogoLow')).toEqual([0.75, 1.25, 1.5, 3, 3.5])
    const loud = getStyle('frevo').drums.grooves.middle[0].hits.filter(([, d, vel]) => d === 'snare' && vel > 80)
    expect(loud.map(([b]) => b)).toEqual([0, 0.75, 1.5, 2.25, 3])
  })

  test('baiao drums play open and muted triangle 16th notes across middle bars', () => {
    const style = getStyle('baiao')
    const timeline = buildTimeline(chart, 0, 2)
    const drums = generateDrums(timeline.bars, style.drums, style.swing, timeline.clicks)
    expect(drums.every((e) => e.channel === DRUM_CHANNEL)).toBe(true)
    const grooveHits = drums.filter((e) => e.tick >= timeline.countIn * PPQ - 20)

    const middleBars = timeline.bars.filter((b) => b.measure >= 0 && !b.isLast)
    for (const bar of middleBars) {
      for (let i = 0; i < 16; i++) {
        const beat = bar.start + i * 0.25
        const expectedNote = i % 4 === 1 || i % 4 === 2 ? DRUM_NOTES.triangleOpen : DRUM_NOTES.triangleMute
        const hit = grooveHits.find((e) => e.note === expectedNote && Math.abs(e.tick / PPQ - beat) < 0.08)
        expect(hit, `baiao triangle at bar ${bar.start} step ${i}`).toBeDefined()
      }
    }
  })

  test('choro drums play tambourine 16th notes across middle bars', () => {
    const style = getStyle('choro')
    const timeline = buildTimeline(chart, 0, 2)
    const drums = generateDrums(timeline.bars, style.drums, style.swing, timeline.clicks)
    const grooveHits = drums.filter((e) => e.tick >= timeline.countIn * PPQ - 20)

    const middleBars = timeline.bars.filter((b) => b.measure >= 0 && !b.isLast)
    for (const bar of middleBars) {
      for (let i = 0; i < 16; i++) {
        const beat = bar.start + i * 0.25
        const hit = grooveHits.find((e) => e.note === DRUM_NOTES.tambourine && Math.abs(e.tick / PPQ - beat) < 0.08)
        expect(hit, `choro tambourine at bar ${bar.start} step ${i}`).toBeDefined()
      }
    }
  })

  test('choro leans on the second sixteenth of every beat, over a thumb on the beat', () => {
    const { drums, comp, bass } = getStyle('choro')
    const accents = drums.grooves.middle[0].hits.filter(([, d, vel]) => d === 'tambourine' && vel > 60)
    expect(accents.map(([b]) => b)).toEqual([0.25, 1.25, 2.25, 3.25])
    expect(at('choro', 'congaLow')).toEqual([0, 1, 2, 3])
    for (const bar of comp.rhythms['4']!) expect(bar.filter(([, , vel]) => vel! > 60).map(([b]) => b)).toEqual([0.25, 1.25, 2.25, 3.25])
    for (const bar of bass.mode === 'pattern' ? bass.patterns['4']! : []) expect(bar.slice(0, 2).map((n) => n.at)).toEqual([0, 0.75])
  })

  test('maps iReal Pro style names for Partido Alto, Baião, and Choro without breaking Samba or Bossa Nova', () => {
    expect(mapStyle('Latin-Brazil: Partido Alto')).toBe('partido-alto')
    expect(mapStyle('Baiao')).toBe('baiao')
    expect(mapStyle('Baião')).toBe('baiao')
    expect(mapStyle('Choro')).toBe('choro')
    for (const id of ['xote', 'xaxado', 'maracatu', 'frevo', 'ijexa']) expect(mapStyle(getStyle(id).name)).toBe(id)
    expect(mapStyle('Afoxé')).toBe('ijexa')
    expect(mapStyle('Samba')).toBe('samba')
    expect(mapStyle('Samba Funk')).toBe('samba')
    expect(mapStyle('Bossa Nova')).toBe('bossa-nova')
  })
})
