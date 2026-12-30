import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT, type Lang } from '../i18n'
import { LanguageOptions } from './LanguageOptions'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { FavoriteButton } from './FavoriteButton'
import { feedbackUrl, SPONSOR } from './repo'
import { AddToSetlistPanel } from './AddToSetlist'

interface PhoneTopBarProps {
  title: string
  subtitle: string
  editing: boolean
  labOpen: boolean
  onBackToLibrary: () => void
  onEdit: () => void
  favorite: boolean
  onToggleFavorite: () => void
  known: boolean
  onToggleKnown: () => void
  onDuplicate: () => void
  onToggleLab: () => void
  onEnterFullscreen: () => void
  onOpenSettings: () => void
  onWhatsNew: () => void
  tuneId: string
  tunes: Tune[]
  setlists: Setlist[]
  onAddToSetlist: (setlistId: string, tuneIds: string[]) => void
  onCreateAndAddToSetlist: (name: string, tuneIds: string[]) => void
  shareMenu: (close: () => void) => ReactNode
  lang: Lang
  onLang: (lang: Lang) => void
}

type MenuSubview = 'main' | 'share' | 'setlist'

export function PhoneTopBar({
  title,
  subtitle,
  editing,
  labOpen,
  onBackToLibrary,
  onEdit,
  favorite,
  onToggleFavorite,
  known,
  onToggleKnown,
  onDuplicate,
  onToggleLab,
  onEnterFullscreen,
  onOpenSettings,
  onWhatsNew,
  tuneId,
  tunes,
  setlists,
  onAddToSetlist,
  onCreateAndAddToSetlist,
  shareMenu,
  lang,
  onLang,
}: PhoneTopBarProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [subview, setSubview] = useState<MenuSubview>('main')
  const menuWrapRef = useRef<HTMLDivElement>(null)

  const close = () => {
    setOpen(false)
    setSubview('main')
  }

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!menuWrapRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className={editing ? 'topbar phone-topbar phone-topbar-editing' : 'topbar phone-topbar'}>
      <button
        type="button"
        className="phone-topbar-btn"
        aria-label={t('phone.backToLibrary')}
        disabled={editing}
        onClick={onBackToLibrary}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>

      <div className="phone-topbar-title">
        <div className="phone-topbar-name">{title}</div>
        {subtitle && <div className="phone-topbar-sub">{subtitle}</div>}
      </div>

      {!editing && <FavoriteButton on={favorite} onToggle={onToggleFavorite} className="phone-topbar-btn" />}

      <div ref={menuWrapRef} className="phone-menu-wrap">
        <button
          type="button"
          className="phone-topbar-btn"
          aria-label={t('phone.menuAria')}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => {
            if (open) close()
            else {
              setSubview('main')
              setOpen(true)
            }
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.7" />
            <circle cx="12" cy="12" r="1.7" />
            <circle cx="19" cy="12" r="1.7" />
          </svg>
        </button>

        {open && (
          <div className="phone-menu" role="dialog" aria-label={t('phone.menuAria')}>
            {subview === 'main' && (
              <div className="phone-menu-list">
                {!editing && (
                  <>
                    <button type="button" className="phone-menu-item" onClick={() => { close(); onEdit() }}>
                      <span>{t('topbar.edit')}</span>
                    </button>
                    <button type="button" className="phone-menu-item" onClick={() => setSubview('share')}>
                      <span>{t('share.button')}</span>
                      <span className="phone-menu-chev" aria-hidden="true">›</span>
                    </button>
                    <button type="button" className="phone-menu-item" onClick={() => setSubview('setlist')}>
                      <span>{t('setlist.addLabel')}</span>
                      <span className="phone-menu-chev" aria-hidden="true">›</span>
                    </button>
                    <button type="button" className="phone-menu-item" onClick={() => { close(); onToggleKnown() }}>
                      <span>{t(known ? 'tuneMenu.unknown' : 'tuneMenu.known')}</span>
                    </button>
                    <button type="button" className="phone-menu-item" onClick={() => { close(); onDuplicate() }}>
                      <span>{t('tuneMenu.duplicate')}</span>
                    </button>
                    <button
                      type="button"
                      className="phone-menu-item"
                      aria-pressed={labOpen}
                      onClick={() => { close(); onToggleLab() }}
                    >
                      <span>{t('topbar.styleLab')}</span>
                    </button>
                    <button type="button" className="phone-menu-item" onClick={() => { close(); onEnterFullscreen() }}>
                      <span>{t('topbar.fullscreen')}</span>
                    </button>
                    <div className="phone-menu-divider" />
                  </>
                )}

                <button type="button" className="phone-menu-item" onClick={() => { close(); onOpenSettings() }}>
                  <span>{t('topbar.settings')}</span>
                </button>
                <button type="button" className="phone-menu-item" onClick={() => { close(); onWhatsNew() }}>
                  <span>{t('topbar.whatsNew')}</span>
                </button>
                <a className="phone-menu-item" href={feedbackUrl(t, title)} target="_blank" rel="noreferrer" onClick={close}>
                  <span>{t('status.write')}</span>
                </a>
                <a
                  className="phone-menu-item"
                  href="https://github.com/canbmaj7/openstand"
                  target="_blank"
                  rel="noreferrer"
                  onClick={close}
                >
                  <span>GitHub</span>
                </a>
                <a className="phone-menu-item" href={SPONSOR} target="_blank" rel="noreferrer" onClick={close}>
                  <span>{t('settings.support')}</span>
                </a>
                <label className="phone-menu-item phone-menu-lang">
                  <span>{t('display.language')}</span>
                  <select
                    className="phone-menu-select"
                    aria-label={t('display.language')}
                    value={lang}
                    onChange={(e) => onLang(e.target.value as Lang)}
                  >
                    <LanguageOptions />
                  </select>
                </label>
              </div>
            )}

            {subview === 'share' && (
              <div>
                <div className="phone-menu-subhead">
                  <button type="button" className="phone-menu-back" onClick={() => setSubview('main')}>
                    ‹ {t('phone.menuBack')}
                  </button>
                  <span className="phone-menu-subtitle">{t('share.button')}</span>
                </div>
                {shareMenu(close)}
              </div>
            )}

            {subview === 'setlist' && (
              <div>
                <div className="phone-menu-subhead">
                  <button type="button" className="phone-menu-back" onClick={() => setSubview('main')}>
                    ‹ {t('phone.menuBack')}
                  </button>
                  <span className="phone-menu-subtitle">{t('setlist.addLabel')}</span>
                </div>
                <AddToSetlistPanel
                  tuneIds={[tuneId]}
                  tunes={tunes}
                  setlists={setlists}
                  onAdd={onAddToSetlist}
                  onCreateAndAdd={onCreateAndAddToSetlist}
                  onClose={close}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
