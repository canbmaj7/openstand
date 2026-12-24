// GET /api/forum?thread=<number>: the chart links posted in a thread of the iReal Pro forum. A browser
// cannot read the forum itself, so this does, when someone picks a thread. It reads nothing else.

const FORUM = 'https://forums.irealpro.com'
const MOST_PAGES = 5

export const config = { maxDuration: 30 }

const SIGNS: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const unescape = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex?: string, dec?: string, name?: string) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (SIGNS[name ?? ''] ?? all),
  )

/** The chart links on a page of a thread. A post that has a chart in both formats counts with the newer one. */
export function chartLinks(html: string): string[] {
  return html.split('<article class="message ').flatMap((post) => {
    const links = [...post.matchAll(/href="(irealb(?:ook)?:\/\/[^"]+)"/g)].map((m) => unescape(m[1]))
    const newer = links.filter((link) => link.startsWith('irealb:'))
    return newer.length ? newer : links
  })
}

const answer = (body: object, status: number, cache = 'no-store') => Response.json(body, { status, headers: { 'Cache-Control': cache } })

async function read(url: string): Promise<Response> {
  const page = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; chart-reader/1.0)' }, signal: AbortSignal.timeout(12_000) })
  if (new URL(page.url).origin !== FORUM) throw new Error('Sent somewhere else')
  return page
}

export async function GET(request: Request): Promise<Response> {
  const thread = new URL(request.url).searchParams.get('thread') ?? ''
  if (!/^[1-9]\d{0,6}$/.test(thread)) return answer({ error: 'thread' }, 400)
  try {
    const first = await read(`${FORUM}/threads/${thread}/`)
    // Kept for a while too, so that asking again and again does not reach the forum
    if (first.status === 404 || first.status === 403) return answer({ error: 'gone' }, 404, 'public, s-maxage=86400')
    if (!first.ok) return answer({ error: 'forum' }, 502)
    const html = await first.text()
    const pages = Math.min(MOST_PAGES, Math.max(1, ...[...html.matchAll(new RegExp(`\\.${thread}/page-(\\d+)"`, 'g'))].map((m) => Number(m[1]))))
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, async (_, i) => {
        const page = await read(`${first.url}page-${i + 2}`)
        if (!page.ok) throw new Error(`Page ${i + 2}`)
        return page.text()
      }),
    )
    const links = [...new Set([html, ...rest].flatMap(chartLinks))]
    return answer({ links }, 200, 'public, max-age=3600, s-maxage=604800, stale-while-revalidate=2592000')
  } catch {
    return answer({ error: 'forum' }, 502)
  }
}
