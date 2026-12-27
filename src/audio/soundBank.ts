import { CHANNELS } from '../engine/arrange'
import { t } from '../i18n'
import { OPENING, OPENING_DRUM_NOTES, SOUND_FILES } from './soundFiles'

// The fingerprint changes only when the file does, so a cached copy is replaced exactly then
const addressOf = (name: string) => `/soundfonts/${name}.sf3?v=${__SOUNDBANK_VERSIONS__[name]}`

// The instruments a MIDI file asks for, and the drums it hits
function soundsIn(midi: Uint8Array): { programs: Set<number>; kits: Set<number>; drumNotes: Set<number> } {
  const programs = new Set<number>()
  const kits = new Set([0])
  const drumNotes = new Set<number>()
  const percussion = new Set<number>() // channels turned into drums (see gsDrumSysEx)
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
        const part = midi[at + 5] - 0x10
        if (midi[at + 6] === 0x15 && midi[at + 7]) percussion.add(part > 9 ? part : part - 1)
        at += size
      } else if (status >> 4 === 0xc) {
        const channel = status & 0xf
        const program = midi[at++]
        if (channel === CHANNELS.drums) kits.add(program)
        else if (channel !== CHANNELS.click && !(channel === CHANNELS.count && percussion.has(channel))) programs.add(program)
      } else {
        const channel = status & 0xf
        if (status >> 4 === 9 && (channel === CHANNELS.drums || percussion.has(channel))) drumNotes.add(midi[at])
        at += status >> 4 === 0xd ? 1 : 2
      }
    }
  }
  return { programs, kits, drumNotes }
}

/** Which files hold the instruments a MIDI file asks for. The drums are always there: every tune can count in and click. */
export function soundFilesFor(midi: Uint8Array): string[] {
  const { programs, kits } = soundsIn(midi)
  return SOUND_FILES.filter((f) => f.programs.some((p) => programs.has(p)) || f.kits.some((k) => kits.has(k))).map((f) => f.name)
}

/** Of those files, the ones the opening file can stand in for. */
export function coveredByOpening(midi: Uint8Array): string[] {
  const { drumNotes } = soundsIn(midi)
  const drums = [...drumNotes].every((note) => OPENING_DRUM_NOTES.includes(note))
  return soundFilesFor(midi).filter((name) => name === 'piano' || name === 'double-bass' || (name === 'drums' && drums))
}

/** What to download before the first tune can play: the full files if they are on this device, else the opening file in their place. */
export async function openingFiles(midi: Uint8Array): Promise<string[]> {
  const names = soundFilesFor(midi)
  const covered = coveredByOpening(midi)
  const here = async (name: string) => {
    try {
      return !!(await caches.match(addressOf(name)))
    } catch {
      return false // no cache in private browsing or without https
    }
  }
  if (!covered.length || (await Promise.all(covered.map(here))).every(Boolean)) return names
  return [OPENING, ...names.filter((name) => !covered.includes(name))]
}

export interface LoadedSounds {
  name: string
  data: ArrayBuffer
}

// Phones drop connections when they change networks or wake up: try again before giving up
const RETRY_AFTER_MS = [800, 2500]

async function withRetries<T>(attempt: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  for (const wait of RETRY_AFTER_MS) {
    try {
      return await attempt()
    } catch (err) {
      // A lost connection is a TypeError in every browser; an answer from the server, or our own stop, is final
      if (!(err instanceof TypeError) || signal?.aborted) throw err
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
  }
  return attempt()
}

const ASK_AGAIN_MS = 15_000

/** Until the page is on screen with a connection again: a phone cuts the downloads of a page it puts away. */
function connectionBack(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const usable = () => document.visibilityState === 'visible' && navigator.onLine !== false
    let timer = 0
    const done = () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      signal?.removeEventListener('abort', done)
      resolve()
    }
    const check = () => {
      if (usable()) done()
    }
    const later = () => {
      check()
      if (!usable()) timer = window.setTimeout(later, ASK_AGAIN_MS)
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    signal?.addEventListener('abort', done)
    timer = window.setTimeout(later, ASK_AGAIN_MS)
  })
}

/** Keeps at a download through lost connections, however long they last; `onLost` hears of each one. */
export async function throughLostConnections<T>(attempt: () => Promise<T>, onLost: (times: number) => void, signal?: AbortSignal): Promise<T> {
  for (let times = 1; ; times++) {
    try {
      return await attempt()
    } catch (err) {
      if (!(err instanceof TypeError) || signal?.aborted) throw err
      onLost(times)
      await connectionBack(signal)
      if (signal?.aborted) throw err
    }
  }
}

export async function fetchSounds(
  names: string[],
  { onProgress, signal, priority }: { onProgress?: (ratio: number) => void; signal?: AbortSignal; priority?: RequestPriority } = {},
): Promise<LoadedSounds[]> {
  const total = new Map<string, number>()
  const loaded = new Map<string, number>()
  const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0)
  return Promise.all(
    names.map((name) => withRetries(async () => {
      const res = await fetch(addressOf(name), { signal, priority })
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
    }, signal)),
  )
}
