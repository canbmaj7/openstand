import { expect, test } from 'vitest'
import { BACKINGS, backingMuted, backingOf } from '../src/music/player'

test('the band leaves out the part of the player, and each choice is told again from the mixer', () => {
  expect(backingMuted('band', 'bass')).toMatchObject({ bass: true, comp: false, drums: false })
  expect(backingMuted('band', 'tenor')).toMatchObject({ bass: false, comp: false, drums: false })
  expect(backingMuted('bass', 'tenor')).toEqual({ bass: false, comp: true, pad: true, second: true, drums: true })
  for (const backing of BACKINGS) expect(backingOf(backingMuted(backing, null), null)).toBe(backing)
})

test('the band without the part of the player is still the band', () => {
  for (const player of ['piano', 'bass', 'drums', 'tenor'] as const) expect(backingOf(backingMuted('band', player), player)).toBe('band')
  expect(backingOf(backingMuted('bass', 'piano'), 'piano')).toBe('bass')
})
