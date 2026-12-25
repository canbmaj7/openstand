import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { throughLostConnections } from '../src/audio/soundBank'

const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
const nav = { onLine: true }
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', page)
  vi.stubGlobal('navigator', nav)
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('waits while the page is put away, and asks again as soon as it is back', async () => {
  page.visibilityState = 'hidden'
  const lost = vi.fn()
  const attempt = vi.fn().mockRejectedValueOnce(new TypeError('Load failed')).mockResolvedValue('sounds')
  const job = throughLostConnections(attempt, lost)
  await vi.advanceTimersByTimeAsync(120_000)
  expect(attempt).toHaveBeenCalledTimes(1)
  page.visibilityState = 'visible'
  page.dispatchEvent(new Event('visibilitychange'))
  expect(await job).toBe('sounds')
  expect(lost).toHaveBeenCalledExactlyOnceWith(1)
})

test('with the page on screen it asks every so often, and an answer from the server is final', async () => {
  const attempt = vi.fn().mockRejectedValueOnce(new TypeError()).mockRejectedValueOnce(new TypeError()).mockRejectedValue(new Error('404'))
  const job = expect(throughLostConnections(attempt, () => {})).rejects.toThrow('404')
  await vi.advanceTimersByTimeAsync(31_000)
  await job
  expect(attempt).toHaveBeenCalledTimes(3)
})

test('a player that was given up stops waiting', async () => {
  const stop = new AbortController()
  const job = expect(throughLostConnections(() => Promise.reject(new TypeError('Load failed')), () => {}, stop.signal)).rejects.toThrow('Load failed')
  await vi.advanceTimersByTimeAsync(10)
  stop.abort()
  await job
})
