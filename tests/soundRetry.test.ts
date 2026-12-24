import { afterEach, expect, test, vi } from 'vitest'
import { fetchSounds } from '../src/audio/soundBank'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const broken = () => new Response(new ReadableStream({ start: (c) => { c.enqueue(new Uint8Array([9])); c.error(new TypeError('Load failed')) } }))

test('a dropped connection is tried again, also halfway through a file', async () => {
  vi.useFakeTimers()
  const answers = [() => Promise.reject(new TypeError('Load failed')), async () => broken(), async () => new Response(new Uint8Array([1, 2, 3]))]
  const fetch = vi.fn(() => answers.shift()!())
  vi.stubGlobal('fetch', fetch)
  const job = fetchSounds(['piano'])
  await vi.runAllTimersAsync()
  const [file] = await job
  expect([...new Uint8Array(file.data)]).toEqual([1, 2, 3])
  expect(fetch).toHaveBeenCalledTimes(3)
})

test('it gives up after three tries, and at once when the server says no', async () => {
  vi.useFakeTimers()
  const lost = vi.fn(() => Promise.reject(new TypeError('Load failed')))
  vi.stubGlobal('fetch', lost)
  const failing = expect(fetchSounds(['piano'])).rejects.toThrow('Load failed')
  await vi.runAllTimersAsync()
  await failing
  expect(lost).toHaveBeenCalledTimes(3)
  const missing = vi.fn(async () => new Response('', { status: 404 }))
  vi.stubGlobal('fetch', missing)
  await expect(fetchSounds(['piano'])).rejects.toThrow('404')
  expect(missing).toHaveBeenCalledTimes(1)
})
