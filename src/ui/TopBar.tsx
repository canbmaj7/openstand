import type { ReactNode } from 'react'
import { useT, type Lang } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { RecentSearches } from './RecentSearches'
import { FavoriteButton } from './FavoriteButton'
import { AddToSetlist } from './AddToSetlist'
import { LanguageSelect } from './LanguageSelect'
import { Popover } from './Popover'

interface TopBarProps {
  wide: boolean
  editing: boolean
  labOpen: boolean
  onToggleLab: () => void
  onEdit: () => void
  favorite: boolean
  onToggleFavorite: () => void
  tuneId: string
  tunes: Tune[]
  setlists: Setlist[]
  onAddToSetlist: (setlistId: string, tuneId: string) => void
  onCreateAndAddToSetlist: (name: string, tuneId: string) => void
  shareMenu: (close: () => void) => ReactNode
  libraryOpen: boolean
  onToggleLibrary: () => void
  onEnterFullscreen: () => void
  onOpenSettings: () => void
  lang: Lang
  onLang: (lang: Lang) => void
  searchQuery: string
  onSearchQuery: (q: string) => void
}

export function TopBar({
  wide,
  editing,
  labOpen,
  onToggleLab,
  onEdit,
  favorite,
  onToggleFavorite,
  tuneId,
  tunes,
  setlists,
  onAddToSetlist,
  onCreateAndAddToSetlist,
  shareMenu,
  libraryOpen,
  onToggleLibrary,
  onEnterFullscreen,
  onOpenSettings,
  lang,
  onLang,
  searchQuery,
  onSearchQuery,
}: TopBarProps) {
  const t = useT()

  return (
    <header className="topbar">
      <a className="wordmark" href="/" aria-label={t('topbar.homeAria')}>
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 6h16l-1.6 9H9.6z" />
            <path d="M7 15h18" />
            <path d="M16 15v10M16 25l-5 2.5M16 25l5 2.5" />
          </g>
          <path d="M10.5 9.2h11" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <span className="wordmark-name">OpenStand</span>
      </a>

      {wide && (
        <label className="topbar-search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            placeholder={t('library.searchPlaceholder')}
            aria-label={t('library.searchAria')}
            value={searchQuery}
            onChange={(e) => onSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              const first = e.key === 'ArrowDown' || (e.key === 'Enter' && searchQuery.trim() && !e.nativeEvent.isComposing) ? document.querySelector<HTMLElement>('.library-list .tune') : null
              if (!first) return
              e.preventDefault()
              first.focus()
              if (e.key === 'Enter') first.click()
            }}
          />
          {!searchQuery && <RecentSearches onPick={onSearchQuery} />}
        </label>
      )}

      <span className="topbar-spacer" />

      {!editing && (
        <>
          <FavoriteButton on={favorite} onToggle={onToggleFavorite} className="topbar-button topbar-favorite" />
          <button type="button" className="topbar-button" onClick={onEdit} title={t('topbar.editTitle')}>
            {t('topbar.edit')}
          </button>
          <button
            type="button"
            className="topbar-button topbar-lab"
            aria-pressed={labOpen}
            onClick={onToggleLab}
            title={t('topbar.styleLabTitle')}
          >
            <span className="topbar-long">{t('topbar.styleLab')}</span>
            <span className="topbar-short">{t('topbar.styleLabShort')}</span>
          </button>
          <AddToSetlist
            tuneId={tuneId}
            tunes={tunes}
            setlists={setlists}
            onAdd={onAddToSetlist}
            onCreateAndAdd={onCreateAndAddToSetlist}
          />
          <Popover id="share" className="share" label={t('share.button')}>
            {shareMenu}
          </Popover>
        </>
      )}

      <button type="button" className="tunes-toggle" aria-expanded={libraryOpen} onClick={onToggleLibrary}>
        {t('topbar.tunes')}
      </button>

      <span aria-hidden="true" className="topbar-divider" />

      <a
        className="topbar-link topbar-whatsnew"
        href="https://github.com/canbmaj7/openstand/blob/main/CHANGELOG.md"
        target="_blank"
        rel="noreferrer"
      >
        {t('topbar.whatsNew')}
      </a>

      <LanguageSelect lang={lang} onLang={onLang} />

      <button
        type="button"
        className="topbar-button topbar-icon topbar-fullscreen"
        aria-label={t('topbar.fullscreen')}
        title={t('topbar.fullscreenTitle')}
        disabled={editing}
        onClick={onEnterFullscreen}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>

      <button
        type="button"
        className="topbar-button topbar-icon topbar-settings"
        aria-label={t('topbar.settings')}
        title={t('topbar.settingsTitle')}
        onClick={onOpenSettings}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />
        </svg>
      </button>

      <a
        className="topbar-link topbar-icon topbar-github"
        href="https://github.com/canbmaj7/openstand"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub"
        title="GitHub"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="currentColor"
            stroke="none"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
          />
        </svg>
      </a>
    </header>
  )
}
