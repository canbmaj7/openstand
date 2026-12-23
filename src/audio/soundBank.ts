import { CHANNELS } from '../engine/arrange'
import { t } from '../i18n'
import { SOUND_FILES } from './soundFiles'

// The fingerprint changes only when the file does, so a cached copy is replaced exactly then
const addressOf = (name: string) => `/soundfonts/${name}.sf3?v=${__SOUNDBANK_VERSIONS__[name]}`

/** Every tune needs the drums, the biggest file: ask for them before the page is even drawn. */
export function preloadDrums(): void {
  const link = document.createElement('link')
  Object.assign(link, { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: addressOf('drums') })
  document.head.append(link)
}

/** Which files hold the instruments a MIDI file asks for. The drums are always there: every tune can count in and click. */
export function soundFilesFor(midi: Uint8Array): string[] {
  const programs = new Set<number>()
  const kits = new Set([0])
  // Our own MIDI: plain program changes at the start of each track, no running status
  let at = 14
  const length = () => {
    let n = 0
    for (;;) {
      const byte = midi[at++]
      n = (n << 7) | (byte & 0x7f)
      if (!(byte & 0x80)) return n
    }
  }
  while (at < midi.length) {
    const end = at + 8 + ((midi[at + 4] << 24) | (midi[at + 5] << 16) | (midi[at + 6] << 8) | midi[at + 7])
    at += 8
    while (at < end) {
      length() // time since the last event
      const status = midi[at++]
      if (status === 0xff) {
        at++
        const size = length()
        at += size
      } else if (status === 0xf0) {
        const size = length()
        at += size
      } else if (status >> 4 === 0xc) {
        const channel = status & 0xf
        const program = midi[at++]
        if (channel === CHANNELS.drums) kits.add(program)
        else if (channel !== CHANNELS.click && channel !== CHANNELS.count) programs.add(program)
      } else at += status >> 4 === 0xd ? 1 : 2
    }
  }
  return SOUND_FILES.filter((f) => f.programs.some((p) => programs.has(p)) || f.kits.some((k) => kits.has(k))).map((f) => f.name)
}

export interface LoadedSounds {
  name: string
  data: ArrayBuffer
}

export async function fetchSounds(
  names: string[],
  { onProgress, signal }: { onProgress?: (ratio: number) => void; signal?: AbortSignal } = {},
): Promise<LoadedSounds[]> {
  const total = new Map<string, number>()
  const loaded = new Map<string, number>()
  const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0)
  return Promise.all(
    names.map(async (name) => {
      const res = await fetch(addressOf(name), { signal })
      if (!res.ok || !res.body) throw new Error(t('audio.soundBankDownloadError', { status: res.status }))
      total.set(name, Number(res.headers.get('content-length')) || 0)
      const chunks: Uint8Array<ArrayBuffer>[] = []
      let size = 0
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        loaded.set(name, (size += value.length))
        // Until every file has answered the whole size isn't known
        if (total.size === names.length && sum(total)) onProgress?.(Math.min(1, sum(loaded) / sum(total)))
      }
      return { name, data: await new Blob(chunks).arrayBuffer() }
    }),
  )
}
