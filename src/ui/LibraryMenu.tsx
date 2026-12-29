import { useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import type { Setlist } from '../music/setlist'
import { ALL, EDITED, FAVORITES, IMPORTED, KNOWN, OWN, SMART_VIEWS, TRASH, viewLabel, VIEWED, type ViewGroups } from './libraryViews'
import { Logo } from './Logo'
import './libraryMenu.css'

export const TUNE_DRAG = 'application/x-openstand-tune'
const SETLIST_DRAG = 'application/x-openstand-setlist'

const ICONS: Record<string, ReactNode> = {
  [ALL]: <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />,
  [FAVORITES]: <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />,
  [KNOWN]: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.300l2.800 2.800L16 9.500" />,
  [VIEWED]: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2" />,
  [IMPORTED]: <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M4 19.5h16" />,
  [EDITED]: <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" />,
  [OWN]: <path d="M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.5c.8-4 4-6 8-6s7.2 2 8 6" />,
  [TRASH]: <path d="M4 6.500h16M9 6.500V4h6v2.500M6.5 6.5 7.5 20h9l1-13.500M10 10.500v6M14 10.500v6" />,
  practice: <path d="M4 20V11M9.5 20V4M15 20v-7M20.5 20V8" />,
  setlist: <path d="M4 6h11M4 11h11M4 16h7M19 9v9m0 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" />,
  list: <path d="M4 6h16M4 12h16M4 18h10" />,
  plus: <path d="M12 5v14M5 12h14" />,
}

function Icon({ name }: { name: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] ?? ICONS.list}
    </svg>
  )
}

interface ItemProps {
  icon: string
  label: string
  count?: number
  current: boolean
  onClick: () => void
  onDropTunes?: (ids: string[]) => void
  setlistId?: string // a setlist can be moved: dragged, or carried with Alt and an arrow key
  onDropSetlist?: (id: string) => void
  onCarry?: (dir: 1 | -1) => void
}

function Item({ icon, label, count, current, onClick, onDropTunes, setlistId, onDropSetlist, onCarry }: ItemProps) {
  const [over, setOver] = useState(false)
  return (
    <li>
      <button
        type="button"
        className={over ? 'menu-item menu-item-over' : 'menu-item'}
        aria-current={current ? 'page' : undefined}
        title={label}
        onClick={onClick}
        draggable={setlistId !== undefined || undefined}
        onDragStart={setlistId !== undefined ? (e) => e.dataTransfer.setData(SETLIST_DRAG, setlistId) : undefined}
        onKeyDown={
          onCarry
            ? (e) => {
                if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
                e.preventDefault()
                onCarry(e.key === 'ArrowUp' ? -1 : 1)
              }
            : undefined
        }
        onDragOver={
          onDropTunes
            ? (e) => {
                if (!e.dataTransfer.types.includes(TUNE_DRAG) && !(onDropSetlist && e.dataTransfer.types.includes(SETLIST_DRAG))) return
                e.preventDefault()
                setOver(true)
              }
            : undefined
        }
        onDragLeave={onDropTunes ? () => setOver(false) : undefined}
        onDrop={
          onDropTunes
            ? (e) => {
                e.preventDefault()
                setOver(false)
                const ids = e.dataTransfer.getData(TUNE_DRAG)
                const list = e.dataTransfer.getData(SETLIST_DRAG)
                if (ids) onDropTunes(ids.split('\n'))
                else if (list) onDropSetlist?.(list)
              }
            : undefined
        }
      >
        <Icon name={icon} />
        <span className="menu-label">{label}</span>
        {count !== undefined && <span className="menu-count">{count.toLocaleString(document.documentElement.lang || undefined)}</span>}
      </button>
    </li>
  )
}

interface LibraryMenuProps {
  groups: ViewGroups
  counted: boolean // false while the tunes are still being loaded
  favoriteCount: number
  knownCount: number
  trashCount: number
  view: string | null // null: a setlist or the practice log is open
  practiceOpen: boolean
  openSetlistId: string | null
  setlists: Setlist[]
  onView: (view: string) => void
  onPractice: () => void
  onSetlist: (id: string) => void
  onNewSetlist: (name: string) => void
  onAddToSetlist: (setlistId: string, tuneIds: string[]) => void
  onFavorite: (tuneIds: string[], on: boolean) => void
  onKnown: (tuneIds: string[], on: boolean) => void
  onMoveSetlist: (id: string, toId: string) => void
  onHome: () => void
}

/** The library's contents down the left side: every list is one click away. */
export function LibraryMenu(props: LibraryMenuProps) {
  const t = useT()
  const { groups, view, setlists } = props
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const countOf = (v: string) => (props.counted ? groups.counts.get(v) : undefined)
  const counts: Record<string, number | undefined> = { [FAVORITES]: props.favoriteCount || undefined, [KNOWN]: props.knownCount || undefined }
  const markOn: Record<string, LibraryMenuProps['onKnown']> = { [FAVORITES]: props.onFavorite, [KNOWN]: props.onKnown }

  return (
    <div className="library-menu">
      <a
        className="wordmark"
        href="/"
        aria-label={t('topbar.homeAria')}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return // in a new tab
          e.preventDefault()
          props.onHome()
        }}
      >
        <Logo />
        <span className="wordmark-name">OpenStand</span>
      </a>
      <div className="menu-scroll">
        <section>
          <h3 className="menu-heading">{t('library.tabsAria')}</h3>
          <ul>
            <Item icon={ALL} label={t('library.allPlaylists')} count={countOf(ALL)} current={view === ALL} onClick={() => props.onView(ALL)} />
            {SMART_VIEWS.map((v) => (
              <Item key={v} icon={v} label={viewLabel(v, t)} count={counts[v]} current={view === v} onClick={() => props.onView(v)} onDropTunes={markOn[v] && ((ids) => markOn[v](ids, true))} />
            ))}
            <Item icon="practice" label={t('library.practiceLog')} current={props.practiceOpen} onClick={props.onPractice} />
            {<Item icon={TRASH} label={t('library.trash')} count={props.trashCount || undefined} current={view === TRASH} onClick={() => props.onView(TRASH)} />}
          </ul>
        </section>

        <section>
          <h3 className="menu-heading">{t('setlist.heading')}</h3>
          <ul>
            {setlists.map((s, i) => (
              <Item
                key={s.id}
                icon="setlist"
                label={s.name}
                count={s.tuneIds.length}
                current={props.openSetlistId === s.id}
                onClick={() => props.onSetlist(s.id)}
                onDropTunes={(ids) => props.onAddToSetlist(s.id, ids)}
                setlistId={s.id}
                onDropSetlist={(id) => props.onMoveSetlist(id, s.id)}
                onCarry={(dir) => setlists[i + dir] && props.onMoveSetlist(s.id, setlists[i + dir].id)}
              />
            ))}
            {groups.playlists.map((v) => (
              <Item key={v} icon="list" label={viewLabel(v, t)} count={countOf(v)} current={view === v} onClick={() => props.onView(v)} />
            ))}
            {!creating && (
              <li>
                <button type="button" className="menu-item menu-item-quiet" onClick={() => setCreating(true)}>
                  <Icon name="plus" />
                  <span className="menu-label">{t('setlist.new')}</span>
                </button>
              </li>
            )}
          </ul>
          {creating && (
            <form
              className="menu-form"
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return
                props.onNewSetlist(name)
                setName('')
                setCreating(false)
              }}
            >
              <input
                type="text"
                aria-label={t('setlist.nameAria')}
                placeholder={t('setlist.namePlaceholder')}
                value={name}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') return
                  setCreating(false)
                  setName('')
                }}
              />
              <button type="submit" className="chip chip-primary" disabled={!name.trim()}>
                {t('setlist.create')}
              </button>
            </form>
          )}
        </section>

        {groups.start.length > 0 && (
          <section>
            <h3 className="menu-heading">{t('library.group.start')}</h3>
            <ul>
              {groups.start.map((v) => (
                <Item key={v} icon="list" label={viewLabel(v, t)} count={countOf(v)} current={view === v} onClick={() => props.onView(v)} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
