import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { toTicks } from '../src/engine/events'
import { writeMidi } from '../src/engine/midiWriter'
import { chartFromMeasures } from '../src/music/chart'
import { setBarTime, updateBar } from '../src/music/edit'
import { getStyle } from '../src/styles'

interface Meta {
  tick: number
  type: number
  data: number[]
}

// Meta events of the first track (the tempo track)
function tempoTrackMeta(midi: Uint8Array): Meta[] {
  const view = new DataView(midi.buffer, midi.byteOffset, midi.byteLength)
  let pos = 8 + view.getUint32(4)
  const end = pos + 8 + view.getUint32(pos + 4)
  pos += 8
  const varLen = () => {
    let v = 0
    for (;;) {
      const b = midi[pos++]
      v = (v << 7) | (b & 0x7f)
      if (!(b & 0x80)) return v
    }
  }
  const out: Meta[] = []
  let tick = 0
  while (pos < end) {
    tick += varLen()
    const status = midi[pos++]
    if (status !== 0xff) throw new Error(`unexpected status ${status}`)
    const type = midi[pos++]
    const len = varLen()
    out.push({ tick, type, data: Array.from(midi.subarray(pos, pos + len)) })
    pos += len
  }
  return out
}

const decode = (data: number[]) => new TextDecoder().decode(new Uint8Array(data))

describe('MIDI conductor track', () => {
  test('writes the chart meter, its changes, rehearsal marks and lyrics on every pass', () => {
    let chart = chartFromMeasures({ title: 'Waltz', style: 'jazz-waltz', key: 0, bpm: 120, time: [3, 4] }, [['C'], ['F'], ['G7'], ['C']])
    chart = setBarTime(chart, 2, [4, 4], false)
    chart = updateBar(updateBar(chart, 0, { section: 'A', lyrics: 'Hello  there' }), 2, { lyrics: 'ünïcode' })
    const { midi, timeline } = arrange(chart, getStyle('jazz-waltz'), 0, 2)
    const meta = tempoTrackMeta(midi)

    const times = meta.filter((m) => m.type === 0x58)
    expect(times[0]).toMatchObject({ tick: 0, data: [3, 2, 24, 8] })
    const bar2 = timeline.bars.filter((b) => b.measure === 2).map((b) => toTicks(b.start))
    const bar0 = timeline.bars.filter((b) => b.measure === 0).map((b) => toTicks(b.start))
    // 4/4 from bar 3, back to 3/4 when the second chorus starts
    expect(times.map((m) => m.tick)).toEqual([0, bar2[0], bar0[1], bar2[1]])
    expect(times[1].data.slice(0, 2)).toEqual([4, 2])
    expect(times[2].data.slice(0, 2)).toEqual([3, 2])

    const lyrics = meta.filter((m) => m.type === 0x05)
    expect(lyrics.map((m) => [m.tick, decode(m.data)])).toEqual([
      [bar0[0], 'Hello there'],
      [bar2[0], 'ünïcode'],
      [bar0[1], 'Hello there'],
      [bar2[1], 'ünïcode'],
    ])
    expect(meta.filter((m) => m.type === 0x06).map((m) => [m.tick, decode(m.data)])).toEqual([
      [bar0[0], 'A'],
      [bar0[1], 'A'],
    ])
  })

  test('6/8 clicks on the dotted quarter; plain calls keep 4/4', () => {
    const chart = chartFromMeasures({ title: 'Six', style: 'pop-rock', key: 0, bpm: 90, time: [6, 8] }, [['C'], ['G']])
    const six = tempoTrackMeta(arrange(chart, getStyle('pop-rock'), 0, 1).midi).filter((m) => m.type === 0x58)
    expect(six[0].data).toEqual([6, 3, 36, 8])

    const plain = tempoTrackMeta(writeMidi(100, [])).filter((m) => m.type === 0x58)
    expect(plain).toEqual([{ tick: 0, type: 0x58, data: [4, 2, 24, 8] }])
  })
})
