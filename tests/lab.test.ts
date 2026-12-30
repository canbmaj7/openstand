import { describe, expect, test } from 'vitest'
import { generateBass } from '../src/engine/bass'
import { PPQ } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { arrange } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { getStyle, STYLES } from '../src/styles'
import { changedParts, copyLayer, labFromStyle, labId, normalizeLab, setBars, soloFromLab, stepsPerBeat, styleFromLab, styleSource, type LabStyle } from '../src/styles/lab'
import type { StyleDefinition } from '../src/styles/types'

// A change to each part that leaves what was drawn where it was
const touched = (lab: LabStyle): LabStyle => ({
  ...lab,
  drums: { ...lab.drums, cowbell: [{ vel: 90 }, ...Array.from({ length: lab.bars * lab.beats * stepsPerBeat(lab) - 1 }, () => null)] },
  bass: { walking: false, steps: lab.bass.steps.map((t, i) => (i === 1 ? 'R' : t)) },
  comp: lab.comp.map((on, i) => (i === 1 ? !on : on)),
})
const notesOf = (midi: Uint8Array, channel: number) => {
  // Note-ons, read loosely: status byte, note, velocity above none
  const out: number[] = []
  for (let i = 0; i < midi.length - 2; i++) if (midi[i] === (0x90 | channel) && midi[i + 1] < 128 && midi[i + 2] > 0 && midi[i + 2] < 128) out.push(midi[i + 1])
  return out
}

const tune = chartFromMeasures({ title: 'Lab', style: 'medium-swing', key: 0, bpm: 120 }, [['D-7'], ['G7'], ['C^7'], ['C^7']])

// Reads the generated file back the way TypeScript would see the object
function evalSource(source: string): StyleDefinition {
  const literal = source.slice(source.indexOf('= ') + 2)
  return new Function(`return (${literal})`)() as StyleDefinition
}

describe('style lab', () => {
  test('a style survives the trip through the grid', () => {
    const bossa = getStyle('bossa-nova')
    const back = styleFromLab(labFromStyle(bossa))
    const hits = (s: StyleDefinition) => s.drums.grooves.middle[0].hits.map((h) => `${h[0]}:${h[1]}:${h[2]}`).sort()
    expect(hits(back)).toEqual(hits(bossa))
    expect(back.bass.mode === 'pattern' && back.bass.patterns['4']?.[0].map((n) => [n.at, n.tone])).toEqual(
      bossa.bass.mode === 'pattern' && bossa.bass.patterns['4']?.[0].map((n) => [n.at, n.tone]),
    )
    expect(back.comp.rhythms['4']?.[0].map((h) => h[0])).toEqual(bossa.comp.rhythms['4']?.[0].map((h) => h[0]))
  })

  test('hits that play only sometimes keep their chance', () => {
    const lab = labFromStyle(getStyle('medium-swing'))
    expect(lab.drums.snare?.find(Boolean)).toMatchObject({ chance: 0.25 })
    const snare = styleFromLab(lab).drums.grooves.middle[0].hits.find((h) => h[1] === 'snare')
    expect(snare?.[3]).toBe(0.25)
  })

  test('every style can be opened in the lab and played', () => {
    for (const style of STYLES) {
      const lab = labFromStyle(style)
      expect(lab.beats, style.id).toBe(style.id === 'jazz-waltz' ? 3 : 4)
      const { midi } = arrange(tune, styleFromLab(lab), 0, 2)
      expect(midi.length, style.id).toBeGreaterThan(100)
    }
  })

  test('the generated file reads back as the same style', () => {
    for (const style of STYLES) {
      const made = JSON.parse(JSON.stringify(styleFromLab(touched(labFromStyle(style))))) as StyleDefinition
      const source = styleSource(made, style.name)
      expect(source).toContain(`export const `)
      expect(evalSource(source), style.id).toEqual(made)
    }
  })

  test('names become ids', () => {
    const lab = { ...labFromStyle(getStyle('samba')), name: 'Çok Güzel  Samba!' }
    expect(labId(lab)).toBe('cok-guzel-samba')
    expect(labId({ ...lab, name: '   ' })).toBe('my-style')
  })

  test('a one-bar groove doubled repeats its first bar', () => {
    const lab = labFromStyle(getStyle('medium-swing'))
    const two = setBars(lab, 2)
    expect(two.drums.ride).toHaveLength(32)
    expect(two.drums.ride?.slice(16)).toEqual(lab.drums.ride)
    expect(setBars(two, 1).drums.ride).toEqual(lab.drums.ride)
  })

  test('a second groove and a fill come in from a style and go back out', () => {
    for (const style of STYLES) {
      const { middle, last } = style.drums.grooves
      const lab = labFromStyle(style)
      const made = styleFromLab(touched(lab))
      if (lab.drumsB) expect(made.drums.grooves.middle, style.id).toHaveLength(2)
      else expect(made.drums.grooves.middle, style.id).toHaveLength(1)
      if (lab.fill) {
        // Positions snap to the grid, so a hit may move slightly; every one is kept
        const hits = (h: { hits: unknown[][] }) => h.hits.map((x) => `${x[1]}:${x[2]}`).sort()
        expect(hits(made.drums.grooves.last![0]), style.id).toEqual(hits(last![0]))
      }
      if (middle.length > 1 && middle[1].bars === middle[0].bars) expect(lab.drumsB, style.id).toBeTruthy()
    }
  })

  test('variation B and the fill can be added, resized and removed', () => {
    const lab = labFromStyle(getStyle('funk'))
    const withB = { ...lab, drumsB: copyLayer(lab.drums, 16), fill: copyLayer(lab.drums, 16) }
    const style = styleFromLab(withB)
    expect(style.drums.grooves.middle).toHaveLength(2)
    expect(style.drums.grooves.last?.[0].bars).toBe(1)
    const two = setBars(withB, 2)
    expect(two.drumsB?.kick).toHaveLength(32)
    expect(two.fill?.kick).toHaveLength(16)
    const plain = styleFromLab({ ...withB, drumsB: null, fill: null, fills: false })
    expect(plain.drums.grooves.middle).toHaveLength(1)
    expect(plain.drums.grooves.last).toBeUndefined()
    expect(plain.drums.grooves.first).toBeUndefined()
    // The top of each chorus gets a crash on one
    const first = styleFromLab({ ...withB, fills: true }).drums.grooves.first?.[0]
    expect(first?.hits).toContainEqual([0, 'crash', 100, 1, 2])
    const { midi } = arrange(tune, style, 0, 2)
    expect(midi.length).toBeGreaterThan(100)
  })

  test('a part with nothing on its grid rests', () => {
    const lab = labFromStyle(getStyle('bossa-nova'))
    const silent = { ...lab, bass: { walking: false, steps: lab.bass.steps.map(() => null) }, bassB: null, comp: lab.comp.map(() => false), compB: null }
    const loud = arrange(tune, styleFromLab(lab), 0, 2).band.length
    const { band } = arrange(tune, styleFromLab(silent), 0, 2)
    expect(loud).toBeGreaterThan(30)
    // Only the last chord, held by both
    expect(new Set(band.map((e) => Math.round(e.tick / 200))).size).toBe(1)
  })

  test('a style nobody changed plays as the one it was opened on', () => {
    for (const style of STYLES) {
      const lab = labFromStyle(style)
      expect(changedParts(lab), style.id).toEqual({ drums: false, bass: false, chords: false, feel: false })
      expect({ ...styleFromLab(lab), id: style.id, name: style.name }, style.id).toEqual(style)
    }
  })

  test('only the part that was changed plays the grid', () => {
    const swing = getStyle('medium-swing')
    const lab = labFromStyle(swing)
    const drums = styleFromLab({ ...lab, drums: { ...lab.drums, kick: touched(lab).drums.cowbell } })
    expect(drums.drums.asDrawn).toBe(true)
    expect(drums.comp).toEqual(swing.comp)
    expect(drums.bass).toEqual(swing.bass)
    const chords = styleFromLab({ ...lab, comp: touched(lab).comp })
    expect(chords.drums).toEqual(swing.drums)
    expect(chords.comp.phrases).toBeUndefined()
  })

  test('the drums are played as drawn from the first chorus on', () => {
    const lab = labFromStyle(getStyle('medium-swing'))
    const row = (at: number[]) => Array.from({ length: 16 }, (_, i) => (at.includes(i) ? { vel: 100 } : null))
    const drawn: LabStyle = { ...lab, drums: { ride: row([0, 4, 8, 12]), clap: row([4]) }, drumsB: null, fill: null, fills: false, ownFills: false }
    for (const bpm of [90, 140]) {
      const { midi } = arrange({ ...tune, bpm }, styleFromLab(drawn), 0, 3, {}, bpm, { countInApart: true })
      const notes = notesOf(midi, 9)
      expect(notes.filter((n) => n === 51).length, `${bpm}`).toBeGreaterThanOrEqual(4 * 4 * 3)
      expect(notes.filter((n) => n === 42 || n === 46), `${bpm}`).toEqual([])
    }
  })

  test('a chord grid is heard in the styles that have figures of their own', () => {
    for (const id of ['afro-cuban', 'bossa-nova', 'medium-swing']) {
      const lab = labFromStyle(getStyle(id))
      const style = styleFromLab({ ...lab, comp: lab.comp.map((_, i) => i === 8), compB: null })
      const { band, timeline } = arrange(tune, style, 0, 2)
      const start = timeline.countIn
      const beats = band.filter((e) => e.channel === 1).map((e) => (e.tick / PPQ - start) % 4)
      // On three of every bar, and the chord that ends the tune
      expect(beats.filter((b) => Math.abs(b - 2) > 0.1).length, id).toBeLessThanOrEqual(7)
      expect(beats.filter((b) => Math.abs(b - 2) <= 0.1).length, id).toBeGreaterThanOrEqual(8 * 3)
    }
  })

  test('two chords in a bar share its rhythm', () => {
    const two = chartFromMeasures({ title: 'Two', style: 'medium-swing', key: 0, bpm: 120 }, [['D-7', 'G7'], ['C^7']])
    const lab = labFromStyle(getStyle('funk'))
    const { band, timeline } = arrange(two, styleFromLab({ ...lab, swing: 0.5, comp: lab.comp.map((_, i) => i === 0 || i === 12), compB: null }), 0, 1)
    const first = band.filter((e) => e.channel === 1).map((e) => e.tick / PPQ - timeline.countIn).filter((b) => b < 3.9)
    expect([...new Set(first.map((b) => Math.round(b)))].sort()).toEqual([0, 3])
  })

  test('a style in triplets has a grid of triplets', () => {
    const blues = getStyle('slow-blues')
    const lab = labFromStyle(blues)
    expect(lab.grid).toBe(3)
    expect(lab.comp).toHaveLength(12)
    const back = styleFromLab(touched(lab)).drums.grooves.middle[0].hits.filter((h) => h[1] !== 'cowbell')
    const at = (hits: StyleDefinition['drums']['grooves']['middle'][0]['hits']) => hits.map((h) => `${h[0].toFixed(1)}:${h[1]}`).sort()
    expect(at(back)).toEqual(at(blues.drums.grooves.middle[0].hits))
    expect(STYLES.filter((s) => labFromStyle(s).grid).map((s) => s.id).sort()).toEqual(['rock-12-8', 'slow-blues'])
  })

  test('one part can be heard alone, and a fill after a bar of the groove', () => {
    const lab = labFromStyle(getStyle('bossa-nova'))
    const channels = (part: 'drums' | 'bass' | 'chords', layer: 'A' | 'B' | 'fill' = 'A') => {
      const { midi, band } = arrange(tune, soloFromLab(lab, part, layer), 0, 2, {}, 120, { countInApart: true })
      const sounding = band.filter((e) => e.tick < 8 * 4 * PPQ)
      return { drums: notesOf(midi, 9).length > 20, bass: sounding.some((e) => e.channel === 0), chords: sounding.some((e) => e.channel === 1) }
    }
    expect(channels('drums')).toEqual({ drums: true, bass: false, chords: false })
    expect(channels('bass')).toMatchObject({ drums: false, bass: true, chords: false })
    expect(channels('chords')).toMatchObject({ drums: false, bass: false, chords: true })
    const fill = soloFromLab({ ...lab, fill: { tomLow: [{ vel: 90 }, ...Array.from({ length: 15 }, () => null)] } }, 'drums', 'fill')
    expect(fill.drums.grooves.middle[0].bars).toBe(2)
    expect(fill.drums.grooves.middle[0].hits).toContainEqual([4, 'tomLow', 90])
  })

  test('a style from a link is checked and repaired', () => {
    for (const style of STYLES) {
      const lab = labFromStyle(style)
      expect(normalizeLab(JSON.parse(JSON.stringify(lab))), style.id).toEqual(lab)
    }
    expect(normalizeLab(null)).toBeNull()
    expect(normalizeLab('nonsense')).toBeNull()
    expect(normalizeLab({ base: 'no-such-style' })).toBeNull()

    const odd = normalizeLab({
      base: 'funk',
      name: 'x'.repeat(500),
      swing: 9,
      beats: 7,
      bars: 5,
      drums: { kick: [{ vel: 900 }, 'junk', null], laser: [{ vel: 90 }], __proto__: [{ vel: 1 }] },
      bass: { steps: ['R', 'X', 3] },
      comp: [true, 'yes'],
    })!
    expect(odd.name).toHaveLength(60)
    expect(odd.swing).toBe(0.75)
    expect([odd.beats, odd.bars]).toEqual([4, 1])
    expect(Object.keys(odd.drums)).toEqual(['kick'])
    expect(odd.drums.kick?.slice(0, 3)).toEqual([{ vel: 127 }, null, null])
    expect(odd.drums.kick).toHaveLength(16)
    expect(odd.bass.steps.slice(0, 3)).toEqual(['R', null, null])
    expect(odd.comp.slice(0, 2)).toEqual([true, false])
    expect([odd.drumsB, odd.fill]).toEqual([null, null])
    const layered = normalizeLab({ base: 'funk', drums: {}, drumsB: { snare: [null, { vel: 90 }] }, fill: { tomLow: 'x', crash: [{ vel: 100 }] } })!
    expect(layered.drumsB?.snare).toHaveLength(16)
    expect(Object.keys(layered.fill!)).toEqual(['crash'])
    expect(layered.fill?.crash).toHaveLength(16)
    expect(() => styleFromLab(odd)).not.toThrow()
  })
})

describe('style links', () => {
  test('a style survives a share link', async () => {
    globalThis.window ??= { location: { href: 'https://openstand.test/' } } as unknown as Window & typeof globalThis
    const { labFromHash, styleShareUrl } = await import('../src/formats/share')
    const lab = { ...labFromStyle(getStyle('samba')), name: 'Samba de Can' }
    const url = await styleShareUrl(lab)
    expect(url.length).toBeLessThan(2500)
    expect(await labFromHash(new URL(url).hash)).toEqual(lab)
    expect(await labFromHash('#style=garbage')).toBeNull()

    // With a tune to hear it on
    const { chartFromHash } = await import('../src/formats/share')
    const withTune = await styleShareUrl(lab, tune)
    expect(await labFromHash(new URL(withTune).hash)).toEqual(lab)
    expect((await chartFromHash(new URL(withTune).hash))?.title).toBe('Lab')
  })
})

describe('bass and chord variations', () => {
  test('a second bass pattern and comping rhythm are played in turn', () => {
    const lab = labFromStyle(getStyle('bossa-nova'))
    const steps = lab.bass.steps.slice()
    steps[14] = '5'
    const comp = lab.comp.map((on, i) => (i === 6 ? !on : on))
    const style = styleFromLab({ ...lab, bassB: steps, compB: comp })
    const patterns = style.bass.mode === 'pattern' ? style.bass.patterns['4'] : []
    expect(patterns).toHaveLength(2)
    expect(style.comp.rhythms['4']).toHaveLength(2)
    expect(arrange(tune, style, 0, 2).midi.length).toBeGreaterThan(100)
    // An empty variation is left out
    const empty = styleFromLab({ ...lab, bassB: steps.map(() => null), compB: comp.map(() => false) })
    expect(empty.bass.mode === 'pattern' && empty.bass.patterns['4']).toHaveLength(1)
    expect(empty.comp.rhythms['4']).toHaveLength(1)
  })

  test('styles with two patterns open with both, and links keep them', () => {
    for (const style of STYLES) {
      const lab = labFromStyle(style)
      const rhythms = style.comp.rhythms[String(lab.beats) as '3' | '4'] ?? []
      expect(!!lab.compB, style.id).toBe(rhythms.length > 1)
      expect(normalizeLab(JSON.parse(JSON.stringify(lab))), style.id).toEqual(lab)
    }
    const odd = normalizeLab({ base: 'funk', drums: {}, bassB: ['R', 'X'], compB: [true, 'yes'] })!
    expect(odd.bassB?.slice(0, 2)).toEqual(['R', null])
    expect(odd.bassB).toHaveLength(16)
    expect(odd.compB?.slice(0, 2)).toEqual([true, false])
  })
})

describe('style lab written bass (#154)', () => {
  const twoChords = chartFromMeasures({ title: 'Two', style: 'bossa-nova', key: 0, bpm: 120 }, [
    ['C^7'],
    ['D-7', 'G7'],
    ['C^7'],
    ['D-7', 'G7'],
  ])

  // Bossa Nova opened in the lab, Line B removed, only Root on beat 1
  function rootOnlyLab() {
    const lab = labFromStyle(getStyle('bossa-nova'))
    const steps = lab.bass.steps.map(() => null as (typeof lab.bass.steps)[number])
    steps[0] = 'R'
    return { ...lab, bass: { walking: false, steps }, bassB: null }
  }

  test('an edited written bass drops the base style hidden shorter patterns', () => {
    const style = styleFromLab(rootOnlyLab())
    expect(style.bass.mode).toBe('pattern')
    if (style.bass.mode !== 'pattern') return
    expect(Object.keys(style.bass.patterns)).toEqual(['4'])
    expect(style.bass.patterns['4']).toEqual([[{ at: 0, dur: 2, tone: 'R' }]])
  })

  test('two-chord bars play only the chord roots, never hidden lead-ins', () => {
    const style = styleFromLab(rootOnlyLab())
    if (style.bass.mode !== 'pattern') throw new Error('pattern bass expected')
    // Pattern choice is random, so arrange a few times
    for (let run = 0; run < 20; run++) {
      const timeline = buildTimeline(twoChords, 0, 2)
      const notes = generateBass(timeline.slots, style.bass, style.swing)
      for (const slot of timeline.slots.filter((s) => s.beats === 2)) {
        // Notes are humanised by a few ticks
        const inSlot = notes.filter((n) => n.tick >= slot.start * PPQ - 30 && n.tick < (slot.start + slot.beats) * PPQ - 30)
        expect(inSlot).toHaveLength(1)
        expect(inSlot[0].note % 12).toBe(slot.chord.bass % 12)
      }
    }
  })

  test('an unedited written bass keeps every pattern of the base style', () => {
    const bossa = getStyle('bossa-nova')
    const back = styleFromLab(labFromStyle(bossa))
    if (back.bass.mode !== 'pattern' || bossa.bass.mode !== 'pattern') throw new Error('pattern bass expected')
    expect(Object.keys(back.bass.patterns).sort()).toEqual(Object.keys(bossa.bass.patterns).sort())
  })
})

describe('style lab bass is what the grid shows', () => {
  test('once a style is changed, a third bass pattern of the base style is not heard', () => {
    const lab = labFromStyle(getStyle('pop-rock'))
    const style = styleFromLab({ ...lab, fills: !lab.fills })
    expect(style.bass.mode === 'pattern' && style.bass.patterns['4']).toHaveLength(2)
  })

  test('a written upper octave is played above the root in every key', () => {
    const lab = labFromStyle(getStyle('pop-rock'))
    const steps = lab.bass.steps.map((_, i) => (i === 0 ? ('R' as const) : i === 4 ? ('8' as const) : null))
    const style = styleFromLab({ ...lab, bass: { walking: false, steps }, bassB: null })
    for (let root = 0; root < 12; root++) {
      const slot = { chord: parseChord(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'][root])!, start: 0, beats: 4, measure: 0, chorus: 0 }
      const [low, high] = generateBass([slot], style.bass, style.swing)
      expect(high.note - low.note, `root ${root}`).toBe(12)
    }
  })
})
