import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useT } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { AddToSetlistPanel } from './AddToSetlist'
import { keyLabel, type KeyAction } from './ownKeys'

export interface TuneActions {
  favorites: string[]
  known: string[]
  setlists: Setlist[]
  onFavorite: (tuneIds: string[], on: boolean) => void
  onKnown: (tuneIds: string[], on: boolean) => void
  onAddToSetlist: (setlistId: string, tuneIds: string[]) => void
  onCreateAndAddToSetlist: (name: string, tuneIds: string[]) => void
  onEdit: (tune: Tune) => void
  onDuplicate: (tune: Tune) => void
  onCopyLink: (tune: Tune) => void
  reportLink: (tune: Tune) => string | undefined
  onDelete: (tunes: Tune[]) => void
}

interface TuneMenuProps extends TuneActions {
  picked: Tune[] // one tune, or several that were selected together
  tunes: Tune[]
  at: { x: number; y: number }
  toSetlist?: boolean // begins with the setlists
  onOpen?: (tuneId: string) => void // not for the tune on the stand
  onSelect?: (tuneId: string) => void // begins to select several
  onReset?: { label: string; run: () => void }
  onClose: () => void
}

const EDGE = 8

/** What can be done with a tune: the button at its row or above its chart, a right click, or the menu key. */
export function TuneMenu({ picked, tunes, at, toSetlist = false, onOpen, onSelect, onReset, onClose, ...actions }: TuneMenuProps) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [adding, setAdding] = useState(toSetlist)
  const ids = picked.map((tune) => tune.id)
  const only = picked.length === 1 ? picked[0] : null
  const favorite = ids.every((id) => actions.favorites.includes(id))
  const known = ids.every((id) => actions.known.includes(id))
  const own = picked.filter((tune) => tune.source !== 'example')
  const report = only && actions.reportLink(only)
  const [place, setPlace] = useState(at)

  // Kept inside the window, whatever the menu's height turns out to be
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect()
    if (!box) return
    setPlace({
      x: Math.max(EDGE, Math.min(at.x, window.innerWidth - box.width - EDGE)),
      y: Math.max(EDGE, Math.min(at.y, window.innerHeight - box.height - EDGE)),
    })
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
  }, [at, adding])

  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    const cameFrom = document.activeElement
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) closeRef.current()
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      closeRef.current()
      if (cameFrom instanceof HTMLElement) cameFrom.focus()
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('wheel', outside, { passive: true })
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('wheel', outside)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])

  const walk = (e: KeyboardEvent<HTMLElement>) => {
    if (adding || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
    e.preventDefault()
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const next = items.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)
    items[(next + items.length) % items.length].focus()
  }
  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  // The keys act on the tune on the stand, so only its own menu tells them
  const item = (label: ReactNode, onClick: () => void, key?: KeyAction, className = 'tune-menu-item') => (
    <button type="button" role="menuitem" className={className} onClick={onClick}>
      {label}
      {key && !onOpen && <kbd aria-hidden="true">{keyLabel(key, t)}</kbd>}
    </button>
  )

  return (
    <div
      ref={ref}
      className="tune-menu"
      role={adding ? 'dialog' : 'menu'}
      aria-label={adding ? t('setlist.addLabel') : only ? only.chart.title : t('library.chosen', { count: picked.length })}
      style={{ left: place.x, top: place.y }}
      onKeyDown={walk}
      onContextMenu={(e) => e.preventDefault()}
    >
      {adding ? (
        <AddToSetlistPanel
          tuneIds={ids}
          tunes={tunes}
          setlists={actions.setlists}
          onAdd={actions.onAddToSetlist}
          onCreateAndAdd={actions.onCreateAndAddToSetlist}
          onClose={onClose}
        />
      ) : (
        <>
          {only && onOpen && item(t('tuneMenu.open'), run(() => onOpen(only.id)))}
          {item(t(favorite ? 'tuneMenu.unfavorite' : 'tuneMenu.favorite'), run(() => actions.onFavorite(ids, !favorite)), 'favorite')}
          {item(t(known ? 'tuneMenu.unknown' : 'tuneMenu.known'), run(() => actions.onKnown(ids, !known)))}
          {item(t('tuneMenu.addToSetlist'), () => setAdding(true))}
          {only && (
            <>
              {item(t('tuneMenu.edit'), run(() => actions.onEdit(only)), 'edit')}
              {item(t('tuneMenu.duplicate'), run(() => actions.onDuplicate(only)))}
              {item(t('share.copyOpenStand'), run(() => actions.onCopyLink(only)))}
              {onSelect && item(t('tuneMenu.select'), run(() => onSelect(only.id)))}
              {onReset && item(onReset.label, run(onReset.run))}
              {report && (
                <a role="menuitem" className="tune-menu-item" href={report} target="_blank" rel="noreferrer" onClick={onClose}>
                  {t('tuneMenu.report')}
                </a>
              )}
            </>
          )}
          {own.length > 0 &&
            item(own.length === picked.length ? t('tuneMenu.delete') : t('tuneMenu.deleteOwn', { count: own.length }), run(() => actions.onDelete(own)), undefined, 'tune-menu-item tune-menu-delete')}
        </>
      )}
    </div>
  )
}

export function Dots() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  )
}

/** The menu of the tune on the stand, behind a button. */
export function TuneMenuButton({ className, ...menu }: { className: string } & Omit<TuneMenuProps, 'at' | 'onClose' | 'onOpen' | 'onSelect' | 'toSetlist'>) {
  const t = useT()
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={t('tuneMenu.aria')}
        title={t('tuneMenu.aria')}
        aria-haspopup="menu"
        aria-expanded={at !== null}
        onPointerDown={(e) => at && e.stopPropagation()}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setAt(at ? null : { x: box.left, y: box.bottom + 4 })
        }}
      >
        <Dots />
      </button>
      {at && <TuneMenu {...menu} at={at} onClose={() => setAt(null)} />}
    </>
  )
}
