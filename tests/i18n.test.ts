import { describe, expect, test } from 'vitest'
import { LANG_KEY, loadLang, saveLang, setLang, t } from '../src/i18n'
import { en } from '../src/i18n/en'
import { tr } from '../src/i18n/tr'

function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort()
}

function withEnv<T>(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined,
  language: string | undefined,
  fn: () => T,
): T {
  const originalStorage = globalThis.localStorage
  const originalNavigator = globalThis.navigator
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    writable: true,
    configurable: true,
  })
  Object.defineProperty(globalThis, 'navigator', {
    value: language !== undefined ? { language } : undefined,
    writable: true,
    configurable: true,
  })
  try {
    return fn()
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalStorage,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      writable: true,
      configurable: true,
    })
  }
}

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

describe('i18n dictionaries', () => {
  test('tr has exactly the keys of en', () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort())
  })

  test('every placeholder in en appears in tr and vice versa', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(tr[key]), `placeholder mismatch for key "${key}"`).toEqual(placeholders(en[key]))
      expect(tr[key].trim().length, `empty translation for key "${key}"`).toBeGreaterThan(0)
    }
  })
})

describe('loadLang and store', () => {
  test('uses stored language when valid', () => {
    const storage = memoryStorage({ [LANG_KEY]: 'tr' })
    expect(withEnv(storage, 'en-US', loadLang)).toBe('tr')

    storage.setItem(LANG_KEY, 'en')
    expect(withEnv(storage, 'tr-TR', loadLang)).toBe('en')
  })

  test('falls back to navigator.language when nothing is stored', () => {
    expect(withEnv(memoryStorage(), 'tr-TR', loadLang)).toBe('tr')
    expect(withEnv(memoryStorage(), 'tr', loadLang)).toBe('tr')
    expect(withEnv(memoryStorage(), 'de', loadLang)).toBe('en')
    expect(withEnv(memoryStorage(), 'en-US', loadLang)).toBe('en')
  })

  test('falls back to navigator.language when stored value is invalid', () => {
    expect(withEnv(memoryStorage({ [LANG_KEY]: 'fr' }), 'tr-TR', loadLang)).toBe('tr')
    expect(withEnv(memoryStorage({ [LANG_KEY]: 'invalid' }), 'de', loadLang)).toBe('en')
  })

  test('handles localStorage throwing without crashing', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(withEnv(throwingStorage, 'tr-TR', loadLang)).toBe('tr')
    expect(withEnv(throwingStorage, 'de', loadLang)).toBe('en')
    expect(() => withEnv(throwingStorage, 'en', () => saveLang('tr'))).not.toThrow()
  })

  test('setLang updates translated strings and documentElement.lang', () => {
    const originalDocument = globalThis.document
    const mockDoc = { documentElement: { lang: 'en' } }
    Object.defineProperty(globalThis, 'document', {
      value: mockDoc,
      writable: true,
      configurable: true,
    })
    try {
      setLang('tr')
      expect(mockDoc.documentElement.lang).toBe('tr')
      expect(t('transport.play')).toBe('Çal')
      expect(t('import.added.other', { count: 3, playlists: 'Listem' })).toBe('Listem listesine 3 parça eklendi.')

      setLang('en')
      expect(mockDoc.documentElement.lang).toBe('en')
      expect(t('transport.play')).toBe('Play')
      expect(t('import.added.other', { count: 3, playlists: 'My List' })).toBe('Added 3 tunes to My List.')
    } finally {
      Object.defineProperty(globalThis, 'document', {
        value: originalDocument,
        writable: true,
        configurable: true,
      })
    }
  })
})
