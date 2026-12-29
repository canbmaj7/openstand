import { expect, test } from 'vitest'
import { reachable } from '../src/reach'

test('any answer means the site is there, also an error', async () => {
  expect(await reachable(async () => new Response(null, { status: 503 }))).toBe(true)
})

test('a blocked site is not there, whether it refuses or never answers', async () => {
  expect(await reachable(async () => Promise.reject(new TypeError('Failed to fetch')))).toBe(false)
  const silent = (_: unknown, init?: RequestInit) => new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))
  expect(await reachable(silent as typeof fetch, 10)).toBe(false)
})
