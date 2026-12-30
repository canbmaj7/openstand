import { useCallback, useSyncExternalStore } from 'react'
import { en } from './en'

export type TranslationKey = keyof typeof en
type Strings = Record<TranslationKey, string>

/**
 * The interface languages, in the order the language menu lists them. English is the default, the source
 * text, and always here; the others are downloaded when they are used. To add a language: copy tr.ts to
 * <code>.ts, translate it, and add it here. `byPeople` is for a language whose every text was written or read
 * by someone who speaks it; the others are listed as machine translations.
 */
export const LANGUAGES = [
  { code: 'en', name: 'English', byPeople: true, load: () => Promise.resolve(en) },
  { code: 'id', name: 'Bahasa Indonesia', load: () => import('./id').then((m) => m.id) },
  { code: 'ms', name: 'Bahasa Melayu', load: () => import('./ms').then((m) => m.ms) },
  { code: 'ca', name: 'Català', load: () => import('./ca').then((m) => m.ca) },
  { code: 'cs', name: 'Čeština', load: () => import('./cs').then((m) => m.cs) },
  { code: 'da', name: 'Dansk', load: () => import('./da').then((m) => m.da) },
  { code: 'de', name: 'Deutsch', load: () => import('./de').then((m) => m.de) },
  { code: 'es', name: 'Español', load: () => import('./es').then((m) => m.es) },
  { code: 'fil', name: 'Filipino', load: () => import('./fil').then((m) => m.fil) },
  { code: 'fr', name: 'Français', load: () => import('./fr').then((m) => m.fr) },
  { code: 'hr', name: 'Hrvatski', load: () => import('./hr').then((m) => m.hr) },
  { code: 'it', name: 'Italiano', load: () => import('./it').then((m) => m.it) },
  { code: 'hu', name: 'Magyar', load: () => import('./hu').then((m) => m.hu) },
  { code: 'nl', name: 'Nederlands', load: () => import('./nl').then((m) => m.nl) },
  { code: 'nb', name: 'Norsk bokmål', load: () => import('./nb').then((m) => m.nb) },
  { code: 'pl', name: 'Polski', load: () => import('./pl').then((m) => m.pl) },
  { code: 'pt-BR', name: 'Português (Brasil)', byPeople: true, load: () => import('./pt-BR').then((m) => m.ptBR) },
  { code: 'ro', name: 'Română', load: () => import('./ro').then((m) => m.ro) },
  { code: 'sk', name: 'Slovenčina', load: () => import('./sk').then((m) => m.sk) },
  { code: 'sl', name: 'Slovenščina', load: () => import('./sl').then((m) => m.sl) },
  { code: 'fi', name: 'Suomi', load: () => import('./fi').then((m) => m.fi) },
  { code: 'sv', name: 'Svenska', load: () => import('./sv').then((m) => m.sv) },
  { code: 'vi', name: 'Tiếng Việt', load: () => import('./vi').then((m) => m.vi) },
  { code: 'tr', name: 'Türkçe', byPeople: true, load: () => import('./tr').then((m) => m.tr) },
  { code: 'el', name: 'Ελληνικά', load: () => import('./el').then((m) => m.el) },
  { code: 'bg', name: 'Български', load: () => import('./bg').then((m) => m.bg) },
  { code: 'ru', name: 'Русский', load: () => import('./ru').then((m) => m.ru) },
  { code: 'sr', name: 'Српски', load: () => import('./sr').then((m) => m.sr) },
  { code: 'uk', name: 'Українська', load: () => import('./uk').then((m) => m.uk) },
  { code: 'hi', name: 'हिन्दी', load: () => import('./hi').then((m) => m.hi) },
  { code: 'bn', name: 'বাংলা', load: () => import('./bn').then((m) => m.bn) },
  { code: 'th', name: 'ไทย', load: () => import('./th').then((m) => m.th) },
  { code: 'ja', name: '日本語', load: () => import('./ja').then((m) => m.ja) },
  { code: 'ko', name: '한국어', load: () => import('./ko').then((m) => m.ko) },
  { code: 'zh-CN', name: '简体中文', load: () => import('./zh-CN').then((m) => m.zhCN) },
  { code: 'zh-TW', name: '繁體中文', load: () => import('./zh-TW').then((m) => m.zhTW) },
] as const satisfies readonly { code: string; name: string; byPeople?: true; load: () => Promise<Strings> }[]

export type Lang = (typeof LANGUAGES)[number]['code']
export const DEFAULT_LANG: Lang = 'en'
export const isByPeople = (lang: Lang): boolean => LANGUAGES.some((l) => l.code === lang && 'byPeople' in l)
export type TranslationVars = Record<string, string | number>
export type TranslateFn = (key: TranslationKey, vars?: TranslationVars) => string

export const LANG_KEY = 'openstand:lang'

const dictionaries: Partial<Record<Lang, Strings>> = { en }

/** Fetches the texts of a language, once. */
export async function loadStrings(lang: Lang): Promise<void> {
  dictionaries[lang] ??= await LANGUAGES.find((l) => l.code === lang)!.load()
}

export function isLang(value: unknown): value is Lang {
  return LANGUAGES.some((l) => l.code === value)
}

export function hasChosenLang(): boolean {
  try {
    return isLang(localStorage.getItem(LANG_KEY))
  } catch {
    return false
  }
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

let currentLang: Lang = DEFAULT_LANG
let wanted: Lang = DEFAULT_LANG

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getLang(): Lang {
  return currentLang
}

function show(lang: Lang): void {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  if (currentLang === lang) return
  currentLang = lang
  for (const listener of listeners) listener()
}

/** Switches the interface, as soon as the language is here. Offline and not fetched yet, it stays as it is. */
export async function setLang(lang: Lang): Promise<void> {
  wanted = lang
  try {
    // Without a wait when it is here, so nothing is drawn in the old language first
    if (!dictionaries[lang]) await loadStrings(lang)
  } catch {
    return
  }
  if (wanted === lang) show(lang)
}

function formatMessage(template: string, vars?: TranslationVars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

export function t(key: TranslationKey, vars?: TranslationVars): string {
  return formatMessage(dictionaries[currentLang]![key], vars)
}

export function useT(): TranslateFn {
  const lang = useSyncExternalStore(subscribe, getLang, () => DEFAULT_LANG)
  return useCallback((key: TranslationKey, vars?: TranslationVars) => formatMessage(dictionaries[lang]![key], vars), [lang])
}
