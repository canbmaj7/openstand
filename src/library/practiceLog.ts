// What was practised: time, full choruses, tempo and keys for each tune. Kept in this browser only.

export interface PracticeTotals {
  seconds: number
  choruses: number
}

export interface PracticeEntry extends PracticeTotals {
  last: number // when it was last played
  bpm: number
  keys: number[] // concert keys played in, the latest last
  days: Record<string, PracticeTotals> // the last week, by local date (2026-12-22)
}

export type PracticeLog = Record<string, PracticeEntry> // by tune id

/** A stretch of playing to add to the log. */
export interface PracticeStretch extends PracticeTotals {
  bpm: number
  key: number
}

const STORE_KEY = 'openstand:practice-log'
const WEEK = 7

export function dayKey(time: number): string {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Whole calendar days between two moments: 0 today, 1 yesterday. */
export function daysAgo(time: number, now: number): number {
  const midnight = (t: number) => {
    const d = new Date(t)
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  }
  return Math.max(0, Math.round((midnight(now) - midnight(time)) / 86_400_000))
}

function lastDays(now: number): Set<string> {
  const d = new Date(now)
  // Noon, so that a clock change never skips a day
  return new Set(Array.from({ length: WEEK }, (_, i) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i, 12).getTime())))
}

const isAmount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const isTotals = (v: unknown): v is PracticeTotals =>
  typeof v === 'object' && v !== null && isAmount((v as PracticeTotals).seconds) && isAmount((v as PracticeTotals).choruses)

/** Reads a stored log; entries that make no sense are left out. */
export function parsePracticeLog(raw: string | null): PracticeLog {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data as PracticeLog).filter(
        ([, e]) =>
          isTotals(e) &&
          isAmount(e.last) &&
          isAmount(e.bpm) &&
          Array.isArray(e.keys) &&
          e.keys.every((k) => Number.isInteger(k) && k >= 0 && k < 12) &&
          typeof e.days === 'object' &&
          e.days !== null &&
          Object.values(e.days).every(isTotals),
      ),
    )
  } catch {
    return {}
  }
}

export function loadPracticeLog(): PracticeLog {
  try {
    return parsePracticeLog(localStorage.getItem(STORE_KEY))
  } catch {
    return {}
  }
}

export function savePracticeLog(log: PracticeLog): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(log))
  } catch {
    // Storage may be disabled in private browsing
  }
}

export function addPractice(log: PracticeLog, tuneId: string, stretch: PracticeStretch, now: number): PracticeLog {
  const old = log[tuneId]
  const add = (t?: PracticeTotals): PracticeTotals => ({
    seconds: (t?.seconds ?? 0) + stretch.seconds,
    choruses: (t?.choruses ?? 0) + stretch.choruses,
  })
  const week = lastDays(now)
  const days = Object.fromEntries(Object.entries(old?.days ?? {}).filter(([day]) => week.has(day)))
  days[dayKey(now)] = add(days[dayKey(now)])
  return {
    ...log,
    [tuneId]: { ...add(old), last: now, bpm: stretch.bpm, keys: [...(old?.keys ?? []).filter((k) => k !== stretch.key), stretch.key], days },
  }
}

/** Adds a log from a backup. A tune in both keeps the entry with more practice, so restoring twice counts nothing twice. */
export function mergePracticeLog(log: PracticeLog, restored: PracticeLog, ids: ReadonlyMap<string, string>): PracticeLog {
  const out = { ...log }
  for (const [oldId, entry] of Object.entries(restored)) {
    const id = ids.get(oldId) ?? oldId
    if (!out[id] || out[id].seconds < entry.seconds) out[id] = entry
  }
  return out
}

/** How long was played on each of the last seven days, today last. */
export function secondsByDay(log: PracticeLog, now: number): { time: number; seconds: number }[] {
  const d = new Date(now)
  return Array.from({ length: WEEK }, (_, i) => {
    const time = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (WEEK - 1 - i), 12).getTime()
    return { time, seconds: Object.values(log).reduce((sum, entry) => sum + (entry.days[dayKey(time)]?.seconds ?? 0), 0) }
  })
}

/** Time, choruses and number of tunes over the last seven days, today included. */
export function lastWeek(log: PracticeLog, now: number): PracticeTotals & { tunes: number } {
  const week = lastDays(now)
  const out = { seconds: 0, choruses: 0, tunes: 0 }
  for (const entry of Object.values(log)) {
    const played = Object.entries(entry.days).filter(([day]) => week.has(day))
    if (played.length) out.tunes += 1
    for (const [, t] of played) {
      out.seconds += t.seconds
      out.choruses += t.choruses
    }
  }
  return out
}

/** On how many different days the band has played, as far as the log remembers. */
export function daysPlayed(log: PracticeLog): number {
  return new Set(Object.values(log).flatMap((entry) => Object.keys(entry.days))).size
}

/** Someone who came back: the band has played on two different days. */
export function cameBack(log: PracticeLog): boolean {
  return daysPlayed(log) >= 2
}
