import { useT, type Lang } from '../i18n'
import { LanguageSelect } from './LanguageSelect'
import { Notice } from './Notice'
import { OfflineNote } from './OfflineNote'
import { REPO, SPONSOR, feedbackUrl } from './repo'
import './statusBar.css'


interface StatusBarProps {
  onNoticeUndo?: () => void
  notice: string | null // shown here when there is no play panel to show it
  lang: Lang
  onLang?: (lang: Lang) => void // given on a first visit, before the player has found the settings
  tuneTitle: string | null // the tune that is open, told when the player writes to us
  onWhatsNew: () => void
  onShortcuts: () => void
  onSettings: () => void
}

/** Along the bottom of a wide screen: the version, and what is seldom needed. */
export function StatusBar({ notice, onNoticeUndo, lang, onLang, tuneTitle, onWhatsNew, onShortcuts, onSettings }: StatusBarProps) {
  const t = useT()
  return (
    <footer className="status-bar" aria-label={t('status.aria')}>
      <span className="status-version">{t('settings.version', { version: __APP_VERSION__ })}</span>
      <OfflineNote className="status-offline" />
      <span className="status-notice" role="status">
        <Notice notice={notice} noticeIsNews onNoticeUndo={onNoticeUndo} />
      </span>
      {onLang && <LanguageSelect lang={lang} onLang={onLang} />}
      <a className="status-item" href={feedbackUrl(t, tuneTitle)} title={t('status.writeTitle')} target="_blank" rel="noreferrer">
        {t('status.write')}
      </a>
      <button type="button" className="status-item" onClick={onWhatsNew}>
        {t('topbar.whatsNew')}
      </button>
      <button type="button" className="status-item" title={t('status.shortcutsTitle')} onClick={onShortcuts}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6.500h18v11H3zM6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M8 14h8" />
        </svg>
        {t('settings.shortcuts')}
      </button>
      <button type="button" className="status-item" title={t('topbar.settingsTitle')} onClick={onSettings}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />
        </svg>
        {t('topbar.settings')}
      </button>
      <a className="status-item status-support" href={SPONSOR} title={t('settings.supportHint')} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20s-7.5-4.6-7.5-10.2A4 4 0 0 1 12 7.6a4 4 0 0 1 7.500 2.200C19.5 15.4 12 20 12 20Z" />
        </svg>
        {t('settings.supportButton')}
      </a>
      <a className="status-item status-github" href={REPO} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>
      </a>
    </footer>
  )
}
