import { useMemo, useState } from 'react'
import { useT } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { Popover } from './Popover'

interface AddToSetlistProps {
  tuneIds: string[]
  tunes: Tune[]
  setlists: Setlist[]
  onAdd: (setlistId: string, tuneIds: string[]) => void
  onCreateAndAdd: (name: string, tuneIds: string[]) => void
}

interface AddToSetlistPanelProps extends AddToSetlistProps {
  onClose: () => void
}

export function AddToSetlistPanel({
  tuneIds,
  tunes,
  setlists,
  onAdd,
  onCreateAndAdd,
  onClose,
}: AddToSetlistPanelProps) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const known = useMemo(() => new Set(tunes.map((t) => t.id)), [tunes])

  return (
    <div className="share-panel">
      {setlists.map((setlist) => {
        const has = tuneIds.every((id) => setlist.tuneIds.includes(id))
        const count = setlist.tuneIds.filter((id) => known.has(id)).length
        return (
          <button
            key={setlist.id}
            type="button"
            className="share-option"
            onClick={() => {
              onAdd(setlist.id, tuneIds)
              onClose()
            }}
          >
            <span className="share-name">{setlist.name}</span>
            <span className="share-desc">
              {has
                ? t('setlist.alreadyIn')
                : t(count === 1 ? 'setlist.tuneCount.one' : 'setlist.tuneCount.other', { count })}
            </span>
          </button>
        )
      })}

      {creating ? (
        <form
          className="setlist-popover-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            onCreateAndAdd(name, tuneIds)
            setName('')
            setCreating(false)
            onClose()
          }}
        >
          <input
            type="text"
            className="library-search"
            aria-label={t('setlist.newNameAria')}
            placeholder={t('setlist.namePlaceholder')}
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setCreating(false)
                setName('')
              }
            }}
          />
          <div className="setlist-inline-actions">
            <button type="submit" className="chip chip-primary" disabled={!name.trim()}>
              {t('setlist.createAndAdd')}
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setCreating(false)
                setName('')
              }}
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="share-option" onClick={() => setCreating(true)}>
          <span className="share-name">{t('setlist.newEllipsis')}</span>
        </button>
      )}
    </div>
  )
}

export function AddToSetlist({ tuneIds, tunes, setlists, onAdd, onCreateAndAdd }: AddToSetlistProps) {
  const t = useT()
  const [resetTick, setResetTick] = useState(0)

  return (
    <Popover
      id="add-to-setlist"
      className="share add-to-setlist"
      ariaLabel={t('setlist.addAria')}
      title={t('setlist.addTitle')}
      label={
        <>
          <span className="topbar-long">{t('setlist.addLabel')}</span>
          <span className="topbar-short">{t('setlist.addShort')}</span>
        </>
      }
      onOpenChange={(open) => {
        if (!open) setResetTick((n) => n + 1)
      }}
    >
      {(close) => (
        <AddToSetlistPanel
          key={resetTick}
          tuneIds={tuneIds}
          tunes={tunes}
          setlists={setlists}
          onAdd={onAdd}
          onCreateAndAdd={onCreateAndAdd}
          onClose={close}
        />
      )}
    </Popover>
  )
}
