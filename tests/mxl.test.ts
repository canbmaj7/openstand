import { describe, expect, test } from 'vitest'
import { chartToMusicXml } from '../src/formats/musicxml'
import { parseMusicXml } from '../src/formats/musicxmlRead'
import { mxlToXml, zipEntries } from '../src/formats/zip'
import { EXAMPLES } from '../src/music/songs'

async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

// A ZIP archive built by hand (CRC left at 0; the reader does not check it)
async function makeZip(files: { name: string; text: string; deflated: boolean }[]): Promise<Uint8Array> {
  const enc = new TextEncoder()
  const local: number[] = []
  const central: number[] = []
  const le = (n: number, bytes: number) => Array.from({ length: bytes }, (_, i) => (n >>> (8 * i)) & 0xff)
  for (const f of files) {
    const raw = enc.encode(f.text)
    const data = f.deflated ? await deflate(raw) : raw
    const name = Array.from(enc.encode(f.name))
    const method = f.deflated ? 8 : 0
    const offset = local.length
    local.push(...le(0x04034b50, 4), ...le(20, 2), ...le(0, 2), ...le(method, 2), ...le(0, 4), ...le(0, 4))
    local.push(...le(data.length, 4), ...le(raw.length, 4), ...le(name.length, 2), ...le(0, 2), ...name, ...data)
    central.push(...le(0x02014b50, 4), ...le(20, 2), ...le(20, 2), ...le(0, 2), ...le(method, 2), ...le(0, 4), ...le(0, 4))
    central.push(...le(data.length, 4), ...le(raw.length, 4), ...le(name.length, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2))
    central.push(...le(0, 4), ...le(offset, 4), ...name)
  }
  const end = [...le(0x06054b50, 4), ...le(0, 4), ...le(files.length, 2), ...le(files.length, 2), ...le(central.length, 4), ...le(local.length, 4), ...le(0, 2)]
  return new Uint8Array([...local, ...central, ...end])
}

describe('.mxl (compressed MusicXML)', () => {
  test('finds the score named in META-INF/container.xml and inflates it', async () => {
    const chart = EXAMPLES[0].chart
    const xml = chartToMusicXml(chart)
    const zip = await makeZip([
      { name: 'mimetype', text: 'application/vnd.recordare.musicxml', deflated: false },
      {
        name: 'META-INF/container.xml',
        text: '<container><rootfiles><rootfile full-path="score/song.musicxml"/></rootfiles></container>',
        deflated: true,
      },
      { name: 'other.xml', text: '<not-it/>', deflated: false },
      { name: 'score/song.musicxml', text: xml, deflated: true },
    ])
    expect(zipEntries(zip).map((e) => e.name)).toEqual(['mimetype', 'META-INF/container.xml', 'other.xml', 'score/song.musicxml'])
    const out = await mxlToXml(zip)
    expect(out).toBe(xml)
    expect(parseMusicXml(out).title).toBe(chart.title)
  })

  test('without a container it takes the first score file; bad input fails clearly', async () => {
    const zip = await makeZip([{ name: 'a.musicxml', text: '<score-partwise/>', deflated: false }])
    expect(await mxlToXml(zip)).toBe('<score-partwise/>')
    await expect(mxlToXml(new Uint8Array([1, 2, 3]))).rejects.toThrow(/ZIP/)
    await expect(mxlToXml(await makeZip([{ name: 'readme.txt', text: 'hi', deflated: false }]))).rejects.toThrow(/No MusicXML/)
  })
})
