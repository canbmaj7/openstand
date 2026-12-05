import { describe, expect, test } from 'vitest'
import {
  ACCENT_COLORS,
  ACCENT_KEY,
  DEFAULT_ACCENT,
  DEFAULT_THEME,
  loadAccent,
  loadTheme,
  parseAccent,
  parseTheme,
  resolveEffectiveTheme,
  saveAccent,
  saveTheme,
  THEME_KEY,
} from '../src/ui/themeSetting'

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, String(value))
    },
    map,
  }
}

function withStorage<T>(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined, fn: () => T): T {
  const original = globalThis.localStorage
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    writable: true,
    configurable: true,
  })
  try {
    return fn()
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      value: original,
      writable: true,
      configurable: true,
    })
  }
}

describe('themeSetting', () => {
  test('parses valid themes and falls back to system', () => {
    expect(parseTheme('system')).toBe('system')
    expect(parseTheme('paper')).toBe('paper')
    expect(parseTheme('stage')).toBe('stage')
    expect(parseTheme('dark')).toBe(DEFAULT_THEME)
    expect(parseTheme(null)).toBe(DEFAULT_THEME)
  })

  test('loads and saves theme mode safely', () => {
    const storage = memoryStorage()
    expect(withStorage(storage, loadTheme)).toBe('system')
    withStorage(storage, () => saveTheme('stage'))
    expect(storage.map.get(THEME_KEY)).toBe('stage')
    expect(withStorage(storage, loadTheme)).toBe('stage')

    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(withStorage(broken, loadTheme)).toBe('system')
    expect(() => withStorage(broken, () => saveTheme('paper'))).not.toThrow()
  })

  test('parses and persists valid accent colours', () => {
    for (const color of ACCENT_COLORS) {
      expect(parseAccent(color)).toBe(color)
      expect(parseAccent(color.toLowerCase())).toBe(color)
    }
    expect(parseAccent('#123456')).toBe(DEFAULT_ACCENT)
    expect(parseAccent(undefined)).toBe(DEFAULT_ACCENT)

    const storage = memoryStorage()
    expect(withStorage(storage, loadAccent)).toBe(DEFAULT_ACCENT)
    withStorage(storage, () => saveAccent('#7CC4A4'))
    expect(storage.map.get(ACCENT_KEY)).toBe('#7CC4A4')
    expect(withStorage(storage, loadAccent)).toBe('#7CC4A4')
  })

  test('resolves effective theme from system preference', () => {
    expect(resolveEffectiveTheme('system', true)).toBe('stage')
    expect(resolveEffectiveTheme('system', false)).toBe('paper')
    expect(resolveEffectiveTheme('paper', true)).toBe('paper')
    expect(resolveEffectiveTheme('stage', false)).toBe('stage')
  })
})
