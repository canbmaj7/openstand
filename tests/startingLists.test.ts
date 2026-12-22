import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { FIRST_TUNES, JAM_SESSION, listedIds } from '../src/library/startingLists'
import { readLibrary } from '../src/library/tuneLibrary'
import { playerSetup } from '../src/music/player'

test('every tune on the starting lists is in the library', async () => {
  const tunes = await readLibrary(readFileSync('public/library/tunes.txt', 'utf8'))
  expect(listedIds(tunes, JAM_SESSION).size).toBe(JAM_SESSION.length)
  expect(listedIds(tunes, FIRST_TUNES).size).toBe(FIRST_TUNES.length)
}, 30_000)

test('the band leaves out the part the player takes', () => {
  expect(playerSetup('piano')).toEqual({ instrument: 'C', muted: { bass: false, comp: true, drums: false } })
  expect(playerSetup('tenor')).toEqual({ instrument: 'Bb', muted: { bass: false, comp: false, drums: false } })
})
