import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { parseHideChords, type HideChords } from '../music/hideChords'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { AddToSetlist } from './AddToSetlist'
import { FavoriteButton } from './FavoriteButton'
import { Popover } from './Popover'
import { keyLabel } from './ownKeys'
import { MenuToggle } from './MenuToggle'
import type { LibraryMenuState } from './useLibraryMenu'

interface TopBarProps {
  onEdit: () => void
  favorite: boolean
  onToggleFavorite: () => void
  tuneId: string
  tunes: Tune[]
  setlists: Setlist[]
  onAddToSetlist: (setlistId: string, tuneIds: string[]) => void
  onCreateAndAddToSetlist: (name: string, tuneIds: string[]) => void
  tuneMenu: ReactNode
  shareMenu: (close: () => void) => ReactNode
  menuState: LibraryMenuState
  listOpen: boolean
  onToggleList: () => void
  onCloseTune: () => void
  onEnterFullscreen: () => void
  hideChords: HideChords
  onHideChords: (mode: HideChords) => void
  chordsHelper: ReactNode
  panelOpen: boolean
  onTogglePanel: () => void
}

/** Whether the words beside the pictures must go for everything to fit. */
function useTight() {
  const ref = useRef<HTMLElement>(null)
  const needed = useRef<number[]>([]) // for each step, the width at which the one before fits again
  const [step, setStep] = useState(0) // 1: pictures without words, 2: closer together as well
  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const measure = () => {
      if (step > 0 && bar.clientWidth >= needed.current[step]) return setStep(step - 1)
      const over = (bar.lastElementChild?.getBoundingClientRect().right ?? 0) + 8 - bar.getBoundingClientRect().right
      if (over <= 0 || step === 2) return
      needed.current[step + 1] = Math.ceil(bar.clientWidth + over)
      setStep(step + 1)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(bar)
    return () => watch.disconnect()
  })
  return { ref, className: ['topbar', step > 0 && 'topbar-tight', step > 1 && 'topbar-close-set'].filter(Boolean).join(' ') }
}

/** Above the chart on a wide screen: what can be done with the tune that is open. */
export function TopBar({
  onEdit,
  favorite,
  onToggleFavorite,
  tuneId,
  tunes,
  setlists,
  onAddToSetlist,
  onCreateAndAddToSetlist,
  tuneMenu,
  shareMenu,
  menuState,
  listOpen,
  onToggleList,
  onCloseTune,
  onEnterFullscreen,
  hideChords,
  onHideChords,
  chordsHelper,
  panelOpen,
  onTogglePanel,
}: TopBarProps) {
  const t = useT()
  const { ref, className } = useTight()

  return (
    <header ref={ref} className={className}>
      {/* With the list open it is above the list */}
      {!listOpen && <MenuToggle className="topbar-button topbar-icon" open={menuState.open} onToggle={menuState.toggle} />}
      <button type="button" className="topbar-button topbar-icon" aria-label={t('topbar.list')} title={t('topbar.list')} aria-pressed={listOpen} onClick={onToggleList}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16M4 11h9M4 16h7M19.5 10.5V17a2 2 0 1 1-1.5-1.9M19.5 10.5l-3 1" />
        </svg>
      </button>
      <button type="button" className="topbar-button topbar-icon topbar-close" aria-label={t('topbar.closeTune')} title={t('topbar.closeTitle')} onClick={onCloseTune}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>

      <span className="topbar-spacer" />

      <label className={hideChords === 'off' ? 'topbar-button topbar-hide' : 'topbar-button topbar-hide topbar-hide-on'} title={`${t(`practice.hideChords.${hideChords}`)}. ${t('practice.hideChords.hint')}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12c2.5-4.5 5.5-6.5 9-6.5s6.5 2 9 6.5c-2.5 4.5-5.5 6.5-9 6.5S5.5 16.5 3 12zM12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5M5 19.5 19 4.5" />
        </svg>
        {/* The same words whether it is on or off: longer ones would push those beside them away */}
        <span className="topbar-hide-label">{t('practice.hideChords')}</span>
        <select aria-label={t('practice.hideChords')} value={hideChords} onChange={(e) => onHideChords(parseHideChords(e.target.value))}>
          <option value="off">{t('practice.hideChords.off')}</option>
          <option value="gradual">{t('practice.hideChords.gradual')}</option>
          <option value="all">{t('practice.hideChords.all')}</option>
        </select>
      </label>
      {chordsHelper}
      <span className="topbar-line" aria-hidden="true" />

      <FavoriteButton on={favorite} onToggle={onToggleFavorite} className="topbar-button topbar-favorite" />
      <button type="button" className="topbar-button" onClick={onEdit} title={t('topbar.editTitle')}>
        {t('topbar.edit')}
      </button>
      <AddToSetlist tuneIds={[tuneId]} tunes={tunes} setlists={setlists} onAdd={onAddToSetlist} onCreateAndAdd={onCreateAndAddToSetlist} />
      <Popover id="share" className="share" label={t('share.button')}>
        {shareMenu}
      </Popover>
      {tuneMenu}

      <button type="button" className="topbar-button topbar-icon topbar-fullscreen" aria-label={t('topbar.fullscreen')} title={t('topbar.fullscreenTitle', { key: keyLabel('fullscreen', t) })} onClick={onEnterFullscreen}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
      <button type="button" className="topbar-button topbar-icon" aria-label={t('panel.toggle')} title={t('panel.toggle')} aria-pressed={panelOpen} onClick={onTogglePanel}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4v5M6 13v7M12 4v9M12 17v3M18 4v3M18 11v9M4 11h4M10 15h4M16 9h4" />
        </svg>
      </button>
    </header>
  )
}
