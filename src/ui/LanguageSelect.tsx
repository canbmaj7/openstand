import { LANGUAGES, useT, type Lang } from '../i18n'
import { LanguageOptions } from './LanguageOptions'

interface LanguageSelectProps {
  lang: Lang
  onLang: (lang: Lang) => void
  /** topbar: a globe button in the top bar; menu: a plain field (the Aa menu on phones) */
  variant?: 'topbar' | 'menu'
}

/** The interface language. Each language is listed by its own name. */
export function LanguageSelect({ lang, onLang, variant = 'topbar' }: LanguageSelectProps) {
  const t = useT()
  const select = (
    <select
      className={variant === 'menu' ? 'select' : undefined}
      aria-label={t('display.language')}
      value={lang}
      onChange={(e) => onLang(e.target.value as Lang)}
    >
      <LanguageOptions />
    </select>
  )
  if (variant === 'menu') return select
  return (
    <label className="topbar-language" title={t('display.language')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        <path d="M1.5 8h13M8 1.5c-2 2-2.8 4.2-2.8 6.5S6 12.5 8 14.5M8 1.5c2 2 2.8 4.2 2.8 6.5S10 12.5 8 14.5" />
      </svg>
      {/* Genişlik seçili dilin adı kadar; liste görünmez olarak üstünde / As wide as the chosen name, with the list unseen over it */}
      <span className="topbar-language-name" aria-hidden="true">
        {LANGUAGES.find((l) => l.code === lang)?.name}
      </span>
      {select}
    </label>
  )
}
