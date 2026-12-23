// Builds the tune library the app downloads after it opens: chord charts only (no melodies, no lyrics),
// one irealb:// playlist per line. Run with
// `node scripts/build-library.mjs <saved page or text with links> [more playlists, already in this file's format]`.
// Playlists that are switched off are kept in library-off/.
// Everything in it lives in this one file, so a tune can be taken out by adding its title to REMOVED.

import { readFileSync, writeFileSync } from 'node:fs'

const TARGET = 'public/library/tunes.txt'
const REMOVED = new Set(['New Song 1'])
// Playlist names in the app, by the first word of the source's
const NAMES = { Jazz: 'Jazz standards', Brazilian: 'Brazilian', Latin: 'Latin', Blues: 'Blues', Pop: 'Pop', Country: 'Country' }

const [source, more] = process.argv.slice(2)
if (!source) throw new Error('Usage: node scripts/build-library.mjs <file with irealb:// links>')

const links = readFileSync(source, 'utf8').match(/irealb:\/\/[^\s"'<>]+/g) ?? []
let count = 0
const lines = links.map((link) => {
  const songs = decodeURIComponent(link.slice('irealb://'.length)).split('===')
  const source = songs.pop().trim()
  const name = NAMES[source.split(' ')[0]] ?? source
  const kept = songs.filter((song) => !REMOVED.has(song.split('=')[0]))
  count += kept.length
  return [...kept, name].join('===')
})
for (const line of more ? readFileSync(more, 'utf8').split('\n').filter(Boolean) : []) {
  const songs = line.split('===')
  const name = songs.pop()
  const kept = songs.filter((song) => !REMOVED.has(song.split('=')[0]))
  count += kept.length
  lines.push([...kept, name].join('==='))
}
if (lines.some((l) => l.includes('\n'))) throw new Error('A playlist contains a line break')
writeFileSync(TARGET, lines.join('\n') + '\n')
console.log(`${TARGET}: ${lines.length} playlists, ${count} tunes`)
