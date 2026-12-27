// A new player is asked a few things once: what they play, and how the app should look and speak.

import { isLang, type Lang } from '../i18n'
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
  return languages.map((l) => l.toLowerCase().split('-')[0]).find(isLang) ?? null
}
