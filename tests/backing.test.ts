import { expect, test } from 'vitest'
import { BACKINGS, backingMuted, backingOf } from '../src/music/player'

test('the band leaves out the part of the player, and each choice is told again from the mixer', () => {
  expect(backingMuted('band', 'bass')).toMatchObject({ bass: true, comp: false, drums: false })
  expect(backingMuted('band', 'tenor')).toMatchObject({ bass: false, comp: false, drums: false })
  expect(backingMuted('bass', 'tenor')).toEqual({ bass: false, comp: true, pad: true, second: true, drums: true })
  for (const backing of BACKINGS) expect(backingOf(backingMuted(backing, null))).toBe(backing)
})
