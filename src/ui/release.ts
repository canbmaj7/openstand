import type { Lang } from '../i18n'

/** A day such as 2026-12-28, as the player writes dates. */
export function writtenDay(day: string, lang: Lang): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })
}
