// Reads CHANGELOG.md for the What's new window, so GitHub and the app tell the same.

export interface ChangeGroup {
  kind: string | null // "Added", "Changed", "Fixed"
  items: string[]
}

export interface ChangeDay {
  version: string | null
  date: string | null // 2026-12-27
  groups: ChangeGroup[]
}

export function parseChangelog(text: string): ChangeDay[] {
  const days: ChangeDay[] = []
  const start = (version: string | null, date: string | null) => {
    // A release begins with a day of its own: one heading for both
    const last = days.at(-1)
    if (last?.version && !last.groups.length && !version) last.date = date
    else days.push({ version, date, groups: [] })
  }
  for (const line of text.split('\n')) {
    const day = days.at(-1)
    const date = /\d{4}-\d\d-\d\d/.exec(line)?.[0] ?? null
    if (line.startsWith('#### ')) day?.groups.push({ kind: line.slice(5).trim(), items: [] })
    else if (line.startsWith('### ')) start(null, date)
    else if (line.startsWith('## ')) start(/^## (\d+\.\d+\.\d+)/.exec(line)?.[1] ?? null, date)
    else if (line.startsWith('- ') && day) {
      if (!day.groups.length) day.groups.push({ kind: null, items: [] })
      day.groups.at(-1)!.items.push(line.slice(2).trim())
    } else if (/^\s+\S/.test(line)) {
      const items = day?.groups.at(-1)?.items
      if (items?.length) items[items.length - 1] += ` ${line.trim()}`
    }
  }
  return days.map((d) => ({ ...d, groups: d.groups.filter((g) => g.items.length) })).filter((d) => d.groups.length)
}

/** The first entries of a day, with their groups. */
export function firstChanges(groups: ChangeGroup[], count: number): ChangeGroup[] {
  let left = count
  return groups.flatMap((g) => {
    const items = g.items.slice(0, left)
    left -= items.length
    return items.length ? [{ ...g, items }] : []
  })
}
