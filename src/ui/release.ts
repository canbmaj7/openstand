import type { Lang } from '../i18n'

/** The day of the newest entry under What's new, as the player writes dates. */
export function releaseDay(lang: Lang): string {
  return __APP_DATE__ && new Date(`${__APP_DATE__}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })
}
