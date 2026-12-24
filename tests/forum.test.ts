import { afterEach, expect, test, vi } from 'vitest'
import { chartLinks, GET } from '../api/forum'
import { findThreads } from '../src/library/forum'
import { plain } from '../src/music/sortTunes'

const post = (body: string) => `<article class="message message--post">${body}</article>`
const page = (url: string, html: string, status = 200) => Object.defineProperty(new Response(html, { status }), 'url', { value: url })
const ask = (query: string) => GET(new Request(`https://example.test/api/forum${query}`))

afterEach(() => vi.unstubAllGlobals())

test('the links of a post are read as they were written, the newer format first', () => {
  const html = post('<a href="irealb://It&#039;s=A&amp;B">x</a><a href="irealbook://It">x</a>') + post('<a href="irealbook://Old">x</a>') + post('no chart')
  expect(chartLinks(html)).toEqual(["irealb://It's=A&B", 'irealbook://Old'])
})

test('a thread is read to its last page, and a chart posted twice comes once', async () => {
  const base = 'https://forums.irealpro.com/threads/a-tune.77/'
  const seen: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    seen.push(url)
    return url.endsWith('/threads/77/')
      ? page(base, `${post('<a href="irealb://One">x</a>')}<a href="/threads/a-tune.77/page-2">2</a>`)
      : page(url, post('<a href="irealb://One">x</a><a href="irealb://Two">x</a>'))
  })
  const res = await ask('?thread=77')
  expect(await res.json()).toEqual({ links: ['irealb://One', 'irealb://Two'] })
  expect(seen).toEqual(['https://forums.irealpro.com/threads/77/', `${base}page-2`])
  expect(res.headers.get('cache-control')).toContain('s-maxage')
})

test('only a thread number is taken, and an answer from elsewhere or a broken forum is not kept', async () => {
  const fetched = vi.fn(async () => page('https://elsewhere.test/', post('<a href="irealb://X">x</a>')))
  vi.stubGlobal('fetch', fetched)
  for (const bad of ['', '?thread=', '?thread=../x', '?thread=1@evil.test', '?thread=12345678']) expect((await ask(bad)).status).toBe(400)
  expect(fetched).not.toHaveBeenCalled()
  const res = await ask('?thread=5')
  expect(res.status).toBe(502)
  expect(res.headers.get('cache-control')).toBe('no-store')
})

test('threads are found by the words of their title, requests last', () => {
  const all = ['Blue Train - John Coltrane (Request)', 'The Blue Train', 'Blue Train - John Coltrane', 'Blues for Alice', 'Água de Beber'].map((title, id) => ({ id, title, text: plain(title) }))
  expect(findThreads(all, 'blue train', 9).map((x) => x.id)).toEqual([2, 1, 0])
  expect(findThreads(all, 'coltrane blue', 9).map((x) => x.id)).toEqual([2, 0])
  expect(findThreads(all, 'agua', 9).map((x) => x.id)).toEqual([4])
  expect(findThreads(all, 'bl', 9)).toEqual([])
})
