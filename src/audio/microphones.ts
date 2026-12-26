// Which microphone is recorded. The choice is remembered; without one the system decides.

import { closeMicrophone, openMicrophone } from './takeRecorder'

const KEY = 'openstand:microphone'

export interface Microphone {
  id: string
  label: string
}

/** The microphones by name; browsers name them only once the page may record. */
export async function listMicrophones(): Promise<Microphone[]> {
  const devices = await navigator.mediaDevices.enumerateDevices()
  // Chrome lists the system's own choice a second time under these two names
  return devices
    .filter((d) => d.kind === 'audioinput' && d.label && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
    .map((d) => ({ id: d.deviceId, label: d.label }))
}

function loadMicrophone(): Microphone | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Microphone> | null
    return typeof saved?.id === 'string' && typeof saved.label === 'string' ? { id: saved.id, label: saved.label } : null
  } catch {
    return null
  }
}

/** Remembers a microphone; null goes back to the system's choice. */
export function saveMicrophone(microphone: Microphone | null): void {
  try {
    if (microphone) localStorage.setItem(KEY, JSON.stringify(microphone))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage may be disabled in private browsing
  }
}

/** Opens the remembered microphone, or the system's choice when it isn't there. */
export async function openChosenMicrophone(): Promise<MediaStream> {
  const chosen = loadMicrophone()
  if (!chosen) return openMicrophone()
  const mic = await openMicrophone(chosen.id)
  if (mic.getAudioTracks()[0]?.getSettings().deviceId === chosen.id) return mic
  // Browsers may give a microphone a new id with every visit; its name stays
  const same = (await listMicrophones().catch(() => [])).find((m) => m.label === chosen.label)
  if (!same) return mic
  closeMicrophone(mic)
  return openMicrophone(same.id)
}
