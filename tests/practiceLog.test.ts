import { describe, expect, test } from 'vitest'
import { addPractice, dayKey, daysAgo, lastWeek, parsePracticeLog, daysPlayed } from '../src/library/practiceLog'

const at = (day: number, hour = 20) => new Date(2026, 11, day, hour).getTime()
const stretch = { seconds: 60, choruses: 2, bpm: 140, key: 5 }

describe('practice log', () => {
  test('adds up time and choruses, and keeps the last tempo and the keys', () => {
    let log = addPractice({}, 'a', stretch, at(20))
    log = addPractice(log, 'a', { seconds: 30, choruses: 1, bpm: 160, key: 10 }, at(20, 21))
    log = addPractice(log, 'a', { seconds: 30, choruses: 0, bpm: 150, key: 5 }, at(21))
    expect(log.a).toEqual({
      seconds: 120,
      choruses: 3,
      last: at(21),
      bpm: 150,
      keys: [10, 5],
      days: { '2026-12-20': { seconds: 90, choruses: 3 }, '2026-12-21': { seconds: 30, choruses: 0 } },
    })
  })

  test('the week is today and the six days before; older days go, totals stay', () => {
    let log = addPractice({}, 'a', stretch, at(14))
    log = addPractice(log, 'b', stretch, at(15))
    expect(lastWeek(log, at(21, 1))).toEqual({ seconds: 60, choruses: 2, tunes: 1 })
    log = addPractice(log, 'a', stretch, at(21))
    expect(Object.keys(log.a.days)).toEqual(['2026-12-21'])
    expect(log.a.seconds).toBe(120)
  })

  test('days are calendar days', () => {
    expect(dayKey(at(5, 0))).toBe('2026-12-05')
    expect(daysAgo(at(20, 23), at(21, 1))).toBe(1)
    expect(daysAgo(at(21, 1), at(21, 23))).toBe(0)
  })

  test('damaged storage is read as far as it makes sense', () => {
    const good = addPractice({}, 'a', stretch, at(20))
    expect(parsePracticeLog(JSON.stringify(good))).toEqual(good)
    expect(parsePracticeLog(JSON.stringify({ ...good, b: { seconds: 'x' }, c: null }))).toEqual(good)
    for (const raw of [null, '', '[]', '3', 'null', '{oops']) expect(parsePracticeLog(raw)).toEqual({})
  })
})

test('the days played are counted across tunes', () => {
  const at = (day: number) => new Date(2026, 11, day, 12).getTime()
  const stretch = { seconds: 60, choruses: 1, bpm: 120, key: 0 }
  let log = addPractice({}, 'a', stretch, at(20))
  log = addPractice(log, 'b', stretch, at(20))
  log = addPractice(log, 'b', stretch, at(21))
  expect(daysPlayed(log)).toBe(2)
  expect(daysPlayed(addPractice(log, 'a', stretch, at(22)))).toBe(3)
})
