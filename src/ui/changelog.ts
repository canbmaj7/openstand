// Reads CHANGELOG.md, and CHANGELOG.<language>.md beside it, for the What's new window: GitHub and the app tell the same.

import type { Lang } from '../i18n'

export interface ChangeGroup {
  kind: string | null // "Added", "Changed", "Fixed", as the file has it
  items: string[]
}

export interface Release {
  version: string
  date: string // 2026-12-28
  lang: Lang
  groups: ChangeGroup[]
}

export function parseChangelog(text: string, lang: Lang = 'en'): Release[] {
  const releases: Release[] = []
  for (const line of text.split('\n')) {
    const release = releases.at(-1)
    const heading = /^## (\d+\.\d+\.\d+) — (\d{4}-\d\d-\d\d)$/.exec(line)
    if (heading) releases.push({ version: heading[1], date: heading[2], lang, groups: [] })
    else if (line.startsWith('### ')) release?.groups.push({ kind: line.slice(4).trim(), items: [] })
    else if (line.startsWith('- ') && release) {
      if (!release.groups.length) release.groups.push({ kind: null, items: [] })
      release.groups.at(-1)!.items.push(line.slice(2).trim())
    } else if (/^\s+\S/.test(line)) {
      const items = release?.groups.at(-1)?.items
      if (items?.length) items[items.length - 1] += ` ${line.trim()}`
    }
  }
  return releases
}

/** Each version in the player's language; one that is not translated yet stays in English. */
export function inLanguage(english: Release[], translated: Release[]): Release[] {
  return english.map((release) => translated.find((r) => r.version === release.version) ?? release)
}

const files = import.meta.glob<string>('../../CHANGELOG*.md', { query: '?raw', import: 'default' })

export async function loadChangelog(lang: Lang): Promise<Release[]> {
  const translation = files[`../../CHANGELOG.${lang}.md`]
  const [english, translated] = await Promise.all([files['../../CHANGELOG.md'](), translation?.().catch(() => '') ?? ''])
  return inLanguage(parseChangelog(english), parseChangelog(translated, lang))
}

/** The first entries of a version, with their groups. */
export function firstChanges(groups: ChangeGroup[], count: number): ChangeGroup[] {
  let left = count
  return groups.flatMap((g) => {
    const items = g.items.slice(0, left)
    left -= items.length
    return items.length ? [{ ...g, items }] : []
  })
}
