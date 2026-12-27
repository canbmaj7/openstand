import type { ReactNode } from 'react'
import { useT } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { AddToSetlist } from './AddToSetlist'
import { FavoriteButton } from './FavoriteButton'
import { Popover } from './Popover'

interface TopBarProps {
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
  listOpen: boolean
  onToggleList: () => void
  onEnterFullscreen: () => void
}

/** Above the chart on a wide screen: what can be done with the tune that is open. */
export function TopBar({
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
  listOpen,
  onToggleList,
  onEnterFullscreen,
}: TopBarProps) {
  const t = useT()

  return (
    <header className="topbar">
      <button type="button" className="topbar-button topbar-icon" aria-label={t('topbar.list')} title={t('topbar.list')} aria-pressed={listOpen} onClick={onToggleList}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3.5 5h17v14h-17zM9.5 5v14" />
        </svg>
      </button>

      <span className="topbar-spacer" />

      <FavoriteButton on={favorite} onToggle={onToggleFavorite} className="topbar-button topbar-favorite" />
      <button type="button" className="topbar-button" onClick={onEdit} title={t('topbar.editTitle')}>
        {t('topbar.edit')}
      </button>
      <button type="button" className="topbar-button topbar-lab" aria-pressed={labOpen} aria-label={t('topbar.styleLab')} onClick={onToggleLab} title={t('topbar.styleLabTitle')}>
        <span className="topbar-long">{t('topbar.styleLab')}</span>
        <span className="topbar-short topbar-lab-short">{t('topbar.styleLabShort')}</span>
      </button>
      <AddToSetlist tuneId={tuneId} tunes={tunes} setlists={setlists} onAdd={onAddToSetlist} onCreateAndAdd={onCreateAndAddToSetlist} />
      <Popover id="share" className="share" label={t('share.button')}>
        {shareMenu}
      </Popover>

      <button type="button" className="topbar-button topbar-icon topbar-fullscreen" aria-label={t('topbar.fullscreen')} title={t('topbar.fullscreenTitle')} onClick={onEnterFullscreen}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
    </header>
  )
}
