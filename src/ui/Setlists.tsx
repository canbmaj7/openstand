import { useMemo, useState } from 'react'
import { useT } from '../i18n'
import type { Setlist, SetlistSort } from '../music/setlist'
import type { Tune } from '../music/songs'
import { SetlistDetail } from './SetlistDetail'
import './setlists.css'

export interface SetlistsProps {
  setlists: Setlist[]
  tunes: Tune[]
  selectedId: string
  openSetlistId: string | null
  activeSetlistId: string | null
  playThrough: boolean
  shuffle: boolean
  repeat: boolean
  styleOverrides: Record<string, string>
  styleNames: Record<string, string>
  onOpenSetlist: (id: string | null) => void
  onCreate: (name: string) => Setlist
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string, name: string) => void
  onSort: (id: string, by: SetlistSort) => void
  onSelectTune: (setlistId: string, tune: Tune) => void
  onMoveTune: (setlistId: string, from: number, to: number) => void
  onRemoveTune: (setlistId: string, index: number) => void
  onRestoreTune: (setlistId: string, tuneId: string, index: number) => void
  onTogglePlayThrough: () => void
  onToggleShuffle: () => void
  onToggleRepeat: () => void
  onAddTune: (setlistId: string, tuneId: string) => void
  onAddTunes: (setlistId: string, tuneIds: string[]) => void
  onMoveSetlist: (id: string, toId: string) => void
  onPrint: (title: string, tunes: Tune[]) => void
  inMenu?: boolean // the setlists are listed in the library menu, so there is no list to go back to
}

export function Setlists(props: SetlistsProps) {
  const t = useT()
  const { setlists, tunes, openSetlistId, activeSetlistId } = props
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  const tuneMap = useMemo(() => new Map(tunes.map((tune) => [tune.id, tune])), [tunes])
  const openSetlist = setlists.find((s) => s.id === openSetlistId) ?? null

  if (openSetlist) {
    const items = openSetlist.tuneIds
      .map((id, rawIndex) => ({ tune: tuneMap.get(id), rawIndex }))
      .filter((entry): entry is { tune: Tune; rawIndex: number } => Boolean(entry.tune))

    return (
      <SetlistDetail
        setlist={openSetlist}
        others={setlists.filter((s) => s.id !== openSetlist.id && s.tuneIds.length > 0)}
        items={items}
        selectedId={props.selectedId}
        activeSetlistId={activeSetlistId}
        playThrough={props.playThrough}
        shuffle={props.shuffle}
        repeat={props.repeat}
        styleOverrides={props.styleOverrides}
        styleNames={props.styleNames}
        onBack={props.inMenu ? undefined : () => props.onOpenSetlist(null)}
        onRename={props.onRename}
        onDelete={props.onDelete}
        onDuplicate={props.onDuplicate}
        onSort={props.onSort}
        onSelectTune={props.onSelectTune}
        onMoveTune={props.onMoveTune}
        onRemoveTune={props.onRemoveTune}
        onRestoreTune={props.onRestoreTune}
        onTogglePlayThrough={props.onTogglePlayThrough}
        onToggleShuffle={props.onToggleShuffle}
        onToggleRepeat={props.onToggleRepeat}
        onAddTune={props.onAddTune}
        onAddTunes={props.onAddTunes}
        tunes={tunes}
        onPrint={props.onPrint}
      />
    )
  }

  return (
    <>
      <div className="library-head">
        <h2 className="label">
          {t('setlist.heading')} <span className="library-count">{setlists.length}</span>
        </h2>
        <span className="library-actions">
          <button type="button" className="library-import" onClick={() => setCreating(true)}>
            {t('setlist.new')}
          </button>
        </span>
      </div>

      {creating && (
        <form
          className="setlist-inline-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newName.trim()) return
            props.onCreate(newName)
            setNewName('')
            setCreating(false)
          }}
        >
          <input
            type="text"
            className="library-search"
            aria-label={t('setlist.nameAria')}
            placeholder={t('setlist.namePlaceholder')}
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setCreating(false)
                setNewName('')
              }
            }}
          />
          <div className="setlist-inline-actions">
            <button type="submit" className="chip chip-primary" disabled={!newName.trim()}>
              {t('setlist.create')}
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setCreating(false)
                setNewName('')
              }}
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      <ul className="library-list">
        {setlists.map((setlist, i) => {
          const count = setlist.tuneIds.filter((id) => tuneMap.has(id)).length
          return (
            <li key={setlist.id} className="setlist-row">
              <button
                type="button"
                className="tune setlist-tune"
                aria-current={setlist.id === activeSetlistId ? 'true' : undefined}
                onClick={() => props.onOpenSetlist(setlist.id)}
              >
                <span className="tune-title">{setlist.name}</span>
                <span className="tune-meta">
                  {t(count === 1 ? 'setlist.tuneCount.one' : 'setlist.tuneCount.other', { count })}
                </span>
              </button>
              {setlists.length > 1 && (
                <span className="setlist-row-actions">
                  {([-1, 1] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      className="setlist-move"
                      aria-label={`${t(dir < 0 ? 'setlist.moveUpAria' : 'setlist.moveDownAria')}: ${setlist.name}`}
                      disabled={!setlists[i + dir]}
                      onClick={() => props.onMoveSetlist(setlist.id, setlists[i + dir].id)}
                    >
                      {dir < 0 ? '↑' : '↓'}
                    </button>
                  ))}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {setlists.length === 0 && !creating && <p className="library-more">{t('setlist.empty')}</p>}
    </>
  )
}
