// Collects the titles of the song threads on the iReal Pro forum, so a search that finds nothing in the
// library can point at a thread. Only titles and thread numbers are kept. The forum's robots.txt allows
// building a search index and reading threads; it closes its own /search/, which is not used.
//
//   node scripts/build-forum-titles.mjs <file.json>      every song forum, a page a second (~10 minutes)
//   node scripts/build-forum-titles.mjs <file.json> 2    only two pages of each, to try it
import { writeFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'

const HOST = 'https://forums.irealpro.com'
const SONG_FORUMS = ['jazz.6', 'brazilian-latin.17', 'pop-rock-blues-indie.7', 'country-folk-bluegrass.12', 'holiday-film-worship-classical-world-other.13']
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; title-index/1.0)' }

const [file, few] = process.argv.slice(2)
if (!file) throw new Error('Say which file to write')

const SIGNS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const plain = (html) =>
  html
    .split(/<[^>]*>?/) // the text between the tags
    .join('')
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : (SIGNS[name] ?? all)))
    .replace(/\s+/g, ' ')
    .trim()

async function read(path) {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(HOST + path, { headers: HEADERS, signal: AbortSignal.timeout(45_000) })
      if (res.ok) return await res.text()
      throw new Error(`${res.status}`)
    } catch (err) {
      // A hole in the list would go unnoticed, so give up rather than leave a page out
      if (tries === 4) throw new Error(`${path}: ${err.message}`)
      await wait(5000 * tries)
    }
  }
}

const threads = new Map()
for (const forum of SONG_FORUMS) {
  let pages = 1
  for (let page = 1; page <= pages; page++) {
    const html = await read(`/forums/${forum}/${page > 1 ? `page-${page}` : ''}`)
    if (page === 1) {
      const linked = [...html.matchAll(/\/page-(\d+)"/g)].filter((m) => html.slice(m.index - forum.length, m.index) === forum).map((m) => +m[1])
      pages = Math.min(Math.max(1, ...linked), few ? +few : Infinity)
    }
    const before = threads.size
    for (const [, heading] of html.matchAll(/<div class="structItem-title">([\s\S]*?)<\/div>/g)) {
      // The last link is the title; one before it may be a label
      const [, id, title] = /.*href="\/threads\/(?:[^"/]*\.)?(\d+)\/[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(heading) ?? []
      if (id && plain(title)) threads.set(+id, plain(title))
    }
    if (page === 1 && threads.size === before) throw new Error(`No threads in ${forum}: has the page changed?`)
    if (page % 25 === 0 || page === pages) console.log(`${forum} ${page}/${pages}, ${threads.size} threads`)
    await wait(1000)
  }
}

await writeFile(file, JSON.stringify([...threads].sort((a, b) => a[0] - b[0])))
console.log(`${threads.size} threads written`)
