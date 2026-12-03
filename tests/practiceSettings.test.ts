import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  loadSubstitutions,
  parseSubstitutions,
  saveSubstitutions,
  SUBSTITUTIONS_KEY,
} from '../src/music/practice'

describe('practice setting persistence', () => {
  const originalStorage = globalThis.localStorage
  let store: Map<string, string>

  beforeEach(() => {
    store = new Map()
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, String(value)),
      },
      writable: true,
      configurable: true,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalStorage,
      writable: true,
      configurable: true,
    })
  })

  test.each([
    ['alternate', 'alternate'],
    ['random', 'random'],
    ['off', 'off'],
    ['invalid', 'off'],
    [null, 'off'],
  ] as const)('parses %s as %s', (stored, expected) => {
    expect(parseSubstitutions(stored)).toBe(expected)
  })

  test('saves and loads the substitution preference', () => {
    saveSubstitutions('alternate')
    expect(store.get(SUBSTITUTIONS_KEY)).toBe('alternate')
    expect(loadSubstitutions()).toBe('alternate')

    saveSubstitutions('random')
    expect(loadSubstitutions()).toBe('random')
  })

  test('falls back to off when storage is unavailable', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: () => {
          throw new Error('storage disabled')
        },
        setItem: () => {
          throw new Error('storage disabled')
        },
      },
      writable: true,
      configurable: true,
    })

    expect(loadSubstitutions()).toBe('off')
    expect(() => saveSubstitutions('alternate')).not.toThrow()
  })
})
