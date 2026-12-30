import { LANGUAGES, type Lang, type TranslateFn } from '../i18n'

export const REPO = 'https://github.com/canbmaj7/openstand'
export const SPONSOR = 'https://github.com/sponsors/canbmaj7'
export const changelogUrl = (lang: Lang) => `${REPO}/blob/main/CHANGELOG${lang === 'tr' ? '.tr' : ''}.md`

/** The browser and system in a few words, as a player would name them. */
export function browserName(agent: string): string {
  const browser = (
    [
      ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
      ['Opera', /OPR\/(\d+)/],
      ['Samsung Internet', /SamsungBrowser\/(\d+)/],
      ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
      ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
      ['Safari', /Version\/(\d+).*Safari/],
    ] as const
  ).flatMap(([name, at]) => (at.exec(agent) ? [`${name} ${at.exec(agent)![1]}`] : []))[0]
  const system = (
    [
      ['iPhone', /iPhone/],
      ['iPad', /iPad/],
      ['Android', /Android/],
      ['Windows', /Windows/],
      ['Mac', /Mac OS X/],
      ['ChromeOS', /CrOS/],
      ['Linux', /Linux/],
    ] as const
  ).find(([, at]) => at.test(agent))?.[0]
  return [browser, system].filter(Boolean).join(', ')
}

/** A new issue on GitHub with the questions and what we would ask back already in it. The player reads it and sends it. */
export function feedbackUrl(t: TranslateFn, tuneTitle: string | null): string {
  const url = new URL(`${REPO}/issues/new`)
  const about = [
    `OpenStand ${__APP_VERSION__}`,
    browserName(navigator.userAgent),
    `${window.innerWidth}×${window.innerHeight}`,
    tuneTitle && t('feedback.tune', { title: tuneTitle }),
  ].filter(Boolean)
  url.searchParams.set('title', t('feedback.title'))
  url.searchParams.set('body', `${t('feedback.doing')}\n\n\n${t('feedback.happened')}\n\n\n---\n${about.join(' | ')}\n`)
  return url.href
}

/** A new issue for a better wording. English goes along, as whoever answers may not speak the language. */
export function translationUrl(lang: Lang): string {
  const url = new URL(`${REPO}/issues/new`)
  url.searchParams.set('title', `Translation: ${LANGUAGES.find((l) => l.code === lang)!.name}`)
  url.searchParams.set(
    'body',
    `Text in the app now:\n\n\nBetter:\n\n\n---\nOpenStand ${__APP_VERSION__} | ${lang}\nTo change many texts at once, edit the file: ${REPO}/edit/main/src/i18n/${lang}.ts\n`,
  )
  return url.href
}
