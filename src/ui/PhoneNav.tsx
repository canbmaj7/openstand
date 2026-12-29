import { useT } from '../i18n'
import type { LibraryTab } from './Library'

interface PhoneNavProps {
  playing: boolean // gives its room to the chart on a phone on its side
  libraryOpen: boolean
  libraryTab: LibraryTab
  settingsOpen: boolean
  onSelectLibrary: () => void
  onSelectStand: () => void
  onSelectSetlists: () => void
  onOpenSettings: () => void
}

export function PhoneNav({
  playing,
  libraryOpen,
  libraryTab,
  settingsOpen,
  onSelectLibrary,
  onSelectStand,
  onSelectSetlists,
  onOpenSettings,
}: PhoneNavProps) {
  const t = useT()
  const active = settingsOpen
    ? 'settings'
    : !libraryOpen
      ? 'stand'
      : libraryTab === 'setlists'
        ? 'setlists'
        : 'library'

  return (
    <nav className={playing ? 'phone-nav phone-nav-playing' : 'phone-nav'} aria-label={t('phone.navAria')}>
      <button
        type="button"
        className={active === 'library' ? 'phone-nav-btn phone-nav-active' : 'phone-nav-btn'}
        aria-current={active === 'library' ? 'page' : undefined}
        onClick={onSelectLibrary}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 4h4v16H5zM11 4h4v16h-4zM17 5l3 .8-3.6 14.4-3-.8z" />
        </svg>
        <span>{t('phone.nav.library')}</span>
      </button>

      <button
        type="button"
        className={active === 'stand' ? 'phone-nav-btn phone-nav-active' : 'phone-nav-btn'}
        aria-current={active === 'stand' ? 'page' : undefined}
        onClick={onSelectStand}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 4h12l-1.2 7H7.2zM5 11h14M12 11v8M12 19l-4 2M12 19l4 2" />
        </svg>
        <span>{t('phone.nav.stand')}</span>
      </button>

      <button
        type="button"
        className={active === 'setlists' ? 'phone-nav-btn phone-nav-active' : 'phone-nav-btn'}
        aria-current={active === 'setlists' ? 'page' : undefined}
        onClick={onSelectSetlists}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </svg>
        <span>{t('library.tab.setlists')}</span>
      </button>

      <button
        type="button"
        className={active === 'settings' ? 'phone-nav-btn phone-nav-active' : 'phone-nav-btn'}
        aria-current={active === 'settings' ? 'page' : undefined}
        onClick={onOpenSettings}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="2.6" />
          <circle cx="12" cy="12" r="6.8" />
          <path strokeWidth="2.6" d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21M5.6 5.6l1.2 1.2M17.2 17.2l1.2 1.2M18.4 5.6l-1.2 1.2M6.8 17.2l-1.2 1.2" />
        </svg>
        <span>{t('topbar.settings')}</span>
      </button>
    </nav>
  )
}
