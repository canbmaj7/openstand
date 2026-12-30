// A new player is asked a few things once: what they play, and how the app should look and speak.

import { LANGUAGES, type Lang } from '../i18n'
import { loadPlayer } from '../music/player'
import { loadPracticeLog } from './practiceLog'
import { loadRecents } from './recents'

const KEY = 'openstand:welcomed'

/** True until the questions were answered or closed. Someone who has opened tunes here before is not new. */
export function isFirstVisit(): boolean {
  try {
    if (localStorage.getItem(KEY)) return false
    localStorage.setItem(KEY, '') // storage works, so the answers will be kept
  } catch {
    return false
  }
  return !loadPlayer() && !loadRecents().length && !Object.keys(loadPracticeLog()).length
}

export function saveWelcomed(): void {
  try {
    localStorage.setItem(KEY, 'yes')
  } catch {
    // Storage may be disabled in private browsing
  }
}

/** The first language of the browser that the app speaks. */
export function browserLang(languages: readonly string[]): Lang | null {
  for (const asked of languages) {
    const [name, ...rest] = asked.toLowerCase().split('-')
    // Chinese is written in two ways: Taiwan, Hong Kong and Macau have the traditional one
    // Norwegian comes as no, nb or nn; the app has Bokmål. Tagalog (tl) is Filipino.
    // Portuguese is here as it is spoken in Brazil
    const code = name === 'no' || name === 'nn' ? 'nb' : name === 'tl' ? 'fil' : name === 'pt' ? 'pt-BR' : name === 'zh' ? (rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part)) && !rest.includes('hans') ? 'zh-TW' : 'zh-CN') : name
    const found = LANGUAGES.find((l) => l.code === code)
    if (found) return found.code
  }
  return null
}
