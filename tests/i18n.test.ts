import { describe, expect, test } from 'vitest'
import { DEFAULT_LANG, isLang, LANG_KEY, LANGUAGES, loadLang, saveLang, setLang, t } from '../src/i18n'
import { en } from '../src/i18n/en'
import { browserLang } from '../src/library/firstVisit'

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
  test('English is the default and first; every language has a unique code and its own name', async () => {
    expect(DEFAULT_LANG).toBe('en')
    expect(LANGUAGES[0].code).toBe('en')
    expect(await LANGUAGES[0].load()).toBe(en)
    expect(new Set(LANGUAGES.map((l) => l.code)).size).toBe(LANGUAGES.length)
    expect(LANGUAGES.map((l) => l.name)).toContain('Türkçe')
    expect(isLang('tr')).toBe(true)
    expect(isLang('xx')).toBe(false)
  })

  for (const lang of LANGUAGES.slice(1)) {
    test(`${lang.name} has exactly the keys of English, none empty, same placeholders`, async () => {
      const strings = await lang.load()
      expect(Object.keys(strings).sort()).toEqual(Object.keys(en).sort())
      for (const key of Object.keys(en) as (keyof typeof en)[]) {
        expect(placeholders(strings[key]), `placeholder mismatch for key "${key}"`).toEqual(placeholders(en[key]))
        expect(strings[key].trim().length, `empty translation for key "${key}"`).toBeGreaterThan(0)
      }
    })
  }
})

test('the language of the browser is the first one the app speaks', () => {
  expect(browserLang(['tr-TR', 'en'])).toBe('tr')
  expect(browserLang(['xx', 'de-AT', 'en'])).toBe('de')
  expect(browserLang(['zh-HK'])).toBe('zh-TW')
  expect(browserLang(['zh-Hant-TW'])).toBe('zh-TW')
  expect(browserLang(['zh'])).toBe('zh-CN')
  expect(browserLang(['zh-SG'])).toBe('zh-CN')
  expect(browserLang(['tl-PH'])).toBe('fil')
  expect(browserLang(['pt-BR', 'en'])).toBe('pt-BR')
  expect(browserLang(['pt-PT'])).toBe('pt-BR')
  expect(browserLang(['no'])).toBe('nb')
  expect(browserLang(['nn-NO', 'en'])).toBe('nb')
  expect(browserLang(['xx'])).toBeNull()
})

describe('loadLang and store', () => {
  test('uses stored language when valid', () => {
    const storage = memoryStorage({ [LANG_KEY]: 'tr' })
    expect(withEnv(storage, 'en-US', loadLang)).toBe('tr')

    storage.setItem(LANG_KEY, 'en')
    expect(withEnv(storage, 'tr-TR', loadLang)).toBe('en')
  })

  test('opens in English unless a language was chosen, whatever the browser language', () => {
    expect(withEnv(memoryStorage(), 'tr-TR', loadLang)).toBe('en')
    expect(withEnv(memoryStorage(), 'de', loadLang)).toBe('en')
    expect(withEnv(memoryStorage(), undefined, loadLang)).toBe('en')
  })

  test('an unknown stored value falls back to English', () => {
    expect(withEnv(memoryStorage({ [LANG_KEY]: 'xx' }), 'tr-TR', loadLang)).toBe('en')
    expect(withEnv(memoryStorage({ [LANG_KEY]: '' }), 'tr-TR', loadLang)).toBe('en')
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
    expect(withEnv(throwingStorage, 'tr-TR', loadLang)).toBe('en')
    expect(() => withEnv(throwingStorage, 'en', () => saveLang('tr'))).not.toThrow()
  })

  test('setLang updates translated strings and documentElement.lang', async () => {
    const originalDocument = globalThis.document
    const mockDoc = { documentElement: { lang: 'en' } }
    Object.defineProperty(globalThis, 'document', {
      value: mockDoc,
      writable: true,
      configurable: true,
    })
    try {
      await setLang('tr')
      expect(mockDoc.documentElement.lang).toBe('tr')
      expect(t('transport.play')).toBe('Çal')
      expect(t('import.added.other', { count: 3, playlists: 'Listem' })).toBe('Listem listesine 3 parça eklendi.')

      await setLang('en')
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
