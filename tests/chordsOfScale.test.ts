import { describe, expect, test } from 'vitest'
import { chordToneData } from '../src/music/chords'
import { chordsOfScale } from '../src/music/chordsOfScale'
import { SCALES } from '../src/music/scales'

const names = (root: number, id: string) => chordsOfScale(root, id).map(({ name, chords }) => chords.map((c) => name + c.suffix))

describe('chords from a scale', () => {
  test('a major scale gives its seven seventh chords first', () => {
    expect(names(0, 'ionian').map((chords) => chords[0])).toEqual(['C^7', 'D-7', 'E-7', 'F^7', 'G7', 'A-7', 'Bh7'])
  })

  test('altered holds the altered dominant and the chords of its melodic minor', () => {
    const all = names(7, 'altered').flat()
    expect(all).toContain('G7#5')
    expect(all).toContain('Ab-^7')
  })

  test('no chord has a note the scale lacks, in any scale on any root', () => {
    for (const id of Object.keys(SCALES)) {
      for (let root = 0; root < 12; root++) {
        const inside = SCALES[id].intervals.map((i) => (root + i) % 12)
        const degrees = chordsOfScale(root, id)
        expect(degrees).toHaveLength(inside.length)
        for (const chord of degrees.flatMap((d) => d.chords)) for (const key of chordToneData(chord, root).chordKeys) expect(inside).toContain(key % 12)
      }
    }
  })
})
