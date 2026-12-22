// Which speaker the band plays through, where the browser lets a page choose (Chrome and Edge).

const KEY = 'openstand:audio-output'

export interface AudioOutput {
  id: string // '' is the system's own choice
  label: string
}

type SinkContext = AudioContext & { setSinkId?: (id: string) => Promise<void> }

export const canChooseOutput = (): boolean =>
  typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype && Boolean(navigator.mediaDevices?.enumerateDevices)

/** The outputs by name. Browsers hide the names until the page may use the microphone; `ask` asks for that. */
export async function listOutputs(ask = false): Promise<AudioOutput[]> {
  const read = async () =>
    (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default' && d.label)
  let found = await read()
  if (!found.length && ask) {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
    for (const track of mic.getTracks()) track.stop()
    found = await read()
  }
  return found.map((d) => ({ id: d.deviceId, label: d.label }))
}

export async function applyOutput(ctx: AudioContext, id: string): Promise<boolean> {
  const sink = ctx as SinkContext
  if (!sink.setSinkId) return false
  try {
    await sink.setSinkId(id)
    return true
  } catch {
    return false // unplugged since
  }
}

export function loadOutput(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveOutput(id: string): void {
  try {
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
  } catch {
    // Storage may be disabled in private browsing
  }
}
