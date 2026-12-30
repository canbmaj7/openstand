import { useCallback, useSyncExternalStore } from 'react'
import { en } from './en'
import { tr } from './tr'
import { ptBR } from './pt-BR'

export type TranslationKey = keyof typeof en

/**
 * The interface languages, in the order the language menu lists them. English is the default and
 * the source text. To add a language: copy tr.ts to <code>.ts, translate it, and add it here.
 */
export const LANGUAGES = [
  { code: 'en', name: 'English', strings: en },
  { code: 'tr', name: 'Türkçe', strings: tr },
  { code: 'pt-BR', name: 'Português (Brasil)', strings: ptBR },
] as const satisfies readonly { code: string; name: string; strings: Record<TranslationKey, string> }[]

export type Lang = (typeof LANGUAGES)[number]['code']
export const DEFAULT_LANG: Lang = 'en'
export type TranslationVars = Record<string, string | number>
export type TranslateFn = (key: TranslationKey, vars?: TranslationVars) => string

export const LANG_KEY = 'openstand:lang'

const dictionaries = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.strings])) as Record<Lang, Record<TranslationKey, string>>

export function isLang(value: unknown): value is Lang {
  return LANGUAGES.some((l) => l.code === value)
}

/** The language chosen in the language menu; English until someone picks another one. */
export function loadLang(): Lang {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LANG_KEY)
      if (isLang(saved)) return saved
    }
  } catch {
    // Storage may be disabled in private browsing
  }
  return DEFAULT_LANG
}

export function saveLang(lang: Lang): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, lang)
  } catch {
    // Storage may be disabled in private browsing
  }
}

let currentLang: Lang = loadLang()
if (typeof document !== 'undefined') {
  document.documentElement.lang = currentLang
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getLang(): Lang {
  return currentLang
}

export function setLang(lang: Lang): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang
  }
  if (currentLang === lang) return
  currentLang = lang
  for (const listener of listeners) listener()
}

function formatMessage(template: string, vars?: TranslationVars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

export function t(key: TranslationKey, vars?: TranslationVars): string {
  return formatMessage(dictionaries[currentLang][key], vars)
}

export function useT(): TranslateFn {
  const lang = useSyncExternalStore(subscribe, getLang, () => DEFAULT_LANG)
  return useCallback((key: TranslationKey, vars?: TranslationVars) => formatMessage(dictionaries[lang][key], vars), [lang])
}
