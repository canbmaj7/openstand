// Minimal ZIP reader for compressed MusicXML (.mxl): lists the entries from the central directory
// and inflates one with the platform's DecompressionStream. Stored and deflated entries only.

export interface ZipEntry {
  name: string
  method: number
  compressedSize: number
  offset: number // of the local file header
}

const u16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8)
const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0

export function zipEntries(bytes: Uint8Array): ZipEntry[] {
  // End of central directory record: 22 bytes plus an optional comment of up to 64 KiB
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (u32(bytes, i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Not a ZIP file.')
  const count = u16(bytes, eocd + 10)
  let at = u32(bytes, eocd + 16)
  const decoder = new TextDecoder()
  const entries: ZipEntry[] = []
  for (let n = 0; n < count; n++) {
    if (u32(bytes, at) !== 0x02014b50) throw new Error('Damaged ZIP file.')
    const nameLen = u16(bytes, at + 28)
    const extraLen = u16(bytes, at + 30)
    const commentLen = u16(bytes, at + 32)
    entries.push({
      method: u16(bytes, at + 10),
      compressedSize: u32(bytes, at + 20),
      offset: u32(bytes, at + 42),
      name: decoder.decode(bytes.subarray(at + 46, at + 46 + nameLen)),
    })
    at += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

export async function readZipEntry(bytes: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const at = entry.offset
  if (u32(bytes, at) !== 0x04034b50) throw new Error('Damaged ZIP file.')
  const start = at + 30 + u16(bytes, at + 26) + u16(bytes, at + 28)
  const data = bytes.subarray(start, start + entry.compressedSize)
  if (entry.method === 0) return data
  if (entry.method !== 8) throw new Error(`Unsupported ZIP compression (method ${entry.method}).`)
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** The MusicXML score inside a compressed .mxl file, as text. */
export async function mxlToXml(bytes: Uint8Array): Promise<string> {
  const entries = zipEntries(bytes)
  const decoder = new TextDecoder()
  const container = entries.find((e) => e.name === 'META-INF/container.xml')
  let path: string | undefined
  if (container) {
    const xml = decoder.decode(await readZipEntry(bytes, container))
    path = /<rootfile[^<>]*full-path\s*=\s*"([^"]+)"/.exec(xml)?.[1]
  }
  const score =
    entries.find((e) => e.name === path) ?? entries.find((e) => !e.name.startsWith('META-INF/') && /\.(musicxml|xml)$/i.test(e.name))
  if (!score) throw new Error('No MusicXML score found in this .mxl file.')
  return decoder.decode(await readZipEntry(bytes, score))
}
