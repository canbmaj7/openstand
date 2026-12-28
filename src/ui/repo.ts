import type { Lang, TranslateFn } from '../i18n'

export const REPO = 'https://github.com/canbmaj7/openstand'
export const changelogUrl = (lang: Lang) => `${REPO}/blob/main/CHANGELOG${lang === 'en' ? '' : `.${lang}`}.md`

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
