import type { TakeMix } from '../audio/takeMix'
import { db } from './db'

/** A recording of the player with the band. Kept in this browser only. */
export interface Take {
  id: string
  tuneId: string
  title: string
  createdAt: number
  seconds: number
  bpm: number
  blob: Blob
  parts?: { player: Blob; band: Blob } // apart, when the band was mixed in
  mix?: TakeMix
}

export async function loadTakes(tuneId: string): Promise<Take[]> {
  try {
    return (await db.takes.where('tuneId').equals(tuneId).sortBy('createdAt')).reverse()
  } catch {
    return []
  }
}

export async function saveTake(take: Take): Promise<void> {
  await db.takes.put(take)
}

export async function removeTake(id: string): Promise<void> {
  await db.takes.delete(id)
}
