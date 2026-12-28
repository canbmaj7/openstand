// What was being written when the editor was left without saving. Kept in this browser until it is saved or thrown away.

import type { Chart } from '../music/chart'

const KEY = 'openstand:drafts'
const MOST = 8

export interface SavedDraft {
  id: string
  from: string | null // the tune it changes; null for a new one
  chart: Chart
  at: number
}

/** The latest first. */
export function loadDrafts(): SavedDraft[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    if (!Array.isArray(saved)) return []
    return saved.filter((d): d is SavedDraft => typeof d?.id === 'string' && typeof d.at === 'number' && Array.isArray(d.chart?.bars) && d.chart.bars.length > 0)
  } catch {
    return []
  }
}

function store(drafts: SavedDraft[]): void {
  try {
    if (drafts.length) localStorage.setItem(KEY, JSON.stringify(drafts.slice(0, MOST)))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage may be full, or disabled in private browsing
  }
}

export function keepDraft(draft: SavedDraft): void {
  store([draft, ...loadDrafts().filter((d) => d.id !== draft.id)])
}

export function dropDraft(id: string): void {
  store(loadDrafts().filter((d) => d.id !== id))
}
