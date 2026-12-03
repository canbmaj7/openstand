import { useCallback, useSyncExternalStore } from 'react'
import { en } from './en'
import { tr } from './tr'

export type Lang = 'en' | 'tr'
export type TranslationKey = keyof typeof en
export type TranslationVars = Record<string, string | number>
export type TranslateFn = (key: TranslationKey, vars?: TranslationVars) => string

export const LANG_KEY = 'openstand:lang'

const dictionaries: Record<Lang, Record<TranslationKey, string>> = { en, tr }

function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'tr'
}

export function loadLang(): Lang {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LANG_KEY)
      if (isLang(saved)) return saved
    }
  } catch {
    // Storage may be disabled in private browsing
  }
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    if (navigator.language.toLowerCase().startsWith('tr')) return 'tr'
  }
  return 'en'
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
  const lang = useSyncExternalStore(subscribe, getLang, () => 'en' as const)
  return useCallback((key: TranslationKey, vars?: TranslationVars) => formatMessage(dictionaries[lang][key], vars), [lang])
}
