import { expect, test } from 'vitest'
import { makeSession, parseSession } from '../src/formats/session'
import { NO_PRACTICE } from '../src/music/practice'

test('a session keeps how the tune is played, and leaves out what is personal', () => {
  const session = makeSession(
    { style: 'ballad', bpm: 72, transpose: -2, choruses: 4, barLength: 'normal' },
    { ...NO_PRACTICE, loop: [4, 7], ramp: 4, rampBack: true, trade: 4, countIn: 2 },
  )
  expect(session.practice).not.toHaveProperty('countIn')
  expect(parseSession(JSON.parse(JSON.stringify(session)), 32)).toEqual(session)
  expect(makeSession({ style: 'my:abc', bpm: 90 }, NO_PRACTICE)).not.toHaveProperty('style')
})

test('nonsense in a link is ignored', () => {
  expect(parseSession(null, 8)).toBeNull()
  expect(parseSession({ bpm: 9000, transpose: 'x', practice: { loop: [4, 99], keyStep: 6, ramp: -21, trade: 5, melody: 'x' } }, 8)).toEqual({ practice: {} })
})
