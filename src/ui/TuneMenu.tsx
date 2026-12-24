import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useT } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { AddToSetlistPanel } from './AddToSetlist'

export interface TuneActions {
  favorites: string[]
  setlists: Setlist[]
  onToggleFavorite: (tuneId: string) => void
  onAddToSetlist: (setlistId: string, tuneId: string) => void
  onCreateAndAddToSetlist: (name: string, tuneId: string) => void
  onCopyLink: (tune: Tune) => void
  onDelete: (tune: Tune) => void
}

interface TuneMenuProps extends TuneActions {
  tune: Tune
  tunes: Tune[]
  at: { x: number; y: number }
  onOpen: (tuneId: string) => void
  onClose: () => void
}

const EDGE = 8

/** What can be done with a tune in the list without opening it: a right click, or the menu key. */
export function TuneMenu({ tune, tunes, at, onOpen, onClose, ...actions }: TuneMenuProps) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [adding, setAdding] = useState(false)
  const [place, setPlace] = useState(at)

  // Kept inside the window, whatever the menu's height turns out to be
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect()
    if (!box) return
    setPlace({
      x: Math.max(EDGE, Math.min(at.x, window.innerWidth - box.width - EDGE)),
      y: Math.max(EDGE, Math.min(at.y, window.innerHeight - box.height - EDGE)),
    })
    ref.current?.querySelector<HTMLElement>('button')?.focus()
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
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button')]
    const next = items.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)
    items[(next + items.length) % items.length].focus()
  }
  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  const item = (label: string, onClick: () => void, className = 'tune-menu-item') => (
    <button type="button" role="menuitem" className={className} onClick={onClick}>
      {label}
    </button>
  )

  return (
    <div
      ref={ref}
      className="tune-menu"
      role={adding ? 'dialog' : 'menu'}
      aria-label={adding ? t('setlist.addLabel') : tune.chart.title}
      style={{ left: place.x, top: place.y }}
      onKeyDown={walk}
      onContextMenu={(e) => e.preventDefault()}
    >
      {adding ? (
        <AddToSetlistPanel
          tuneId={tune.id}
          tunes={tunes}
          setlists={actions.setlists}
          onAdd={actions.onAddToSetlist}
          onCreateAndAdd={actions.onCreateAndAddToSetlist}
          onClose={onClose}
        />
      ) : (
        <>
          {item(t('tuneMenu.open'), run(() => onOpen(tune.id)))}
          {item(t(actions.favorites.includes(tune.id) ? 'tuneMenu.unfavorite' : 'tuneMenu.favorite'), run(() => actions.onToggleFavorite(tune.id)))}
          {item(t('tuneMenu.addToSetlist'), () => setAdding(true))}
          {item(t('share.copyOpenStand'), run(() => actions.onCopyLink(tune)))}
          {tune.source !== 'example' && item(t('tuneMenu.delete'), run(() => actions.onDelete(tune)), 'tune-menu-item tune-menu-delete')}
        </>
      )}
    </div>
  )
}
