import { plain } from '../music/sortTunes'

// Threads of the iReal Pro forum by title (scripts/build-forum-titles.mjs), for tunes the library does
// not have. The charts stay on the forum until someone asks for one.

export interface ForumThread {
  id: number
  title: string
}

interface Titled extends ForumThread {
  text: string
}

let titles: Promise<Titled[]> | null = null

export function loadForumTitles(): Promise<Titled[]> {
  titles ??= fetch('/library/forum.json')
    .then((res) => {
      if (!res.ok) throw new Error(`${res.status}`)
      return res.json() as Promise<[number, string][]>
    })
    .then((list) => list.map(([id, title]) => ({ id, title, text: plain(title) })))
    .catch((err: unknown) => {
      titles = null // tried again with the next search
      throw err
    })
  return titles
}

/** Threads with every word of the query in their title: those that begin with it first, requests last. */
export function findThreads(all: Titled[], query: string, most: number): ForumThread[] {
  const q = plain(query)
  if (q.length < 3) return []
  const words = q.split(' ')
  const rank = ({ text }: Titled) => (text === q || text.startsWith(`${q} `) ? 0 : 1) + (/\brequest\b/.test(text) ? 2 : 0)
  return all
    .filter(({ text }) => words.every((word) => ` ${text}`.includes(` ${word}`)))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
    .slice(0, most)
}

/** The chart links posted in a thread, ready for the importer; empty when nobody posted one. */
export async function threadCharts(id: number): Promise<string> {
  const res = await fetch(`/api/forum?thread=${id}`)
  if (!res.ok) throw new Error(`${res.status}`)
  const { links } = (await res.json()) as { links: string[] }
  return links.join('\n')
}

export const threadUrl = (id: number) => `https://forums.irealpro.com/threads/${id}/`
