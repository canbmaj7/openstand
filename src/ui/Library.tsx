import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { useT, type TranslationKey } from '../i18n'
import type { TrashedTune } from '../library/db'
import type { PracticeLog } from '../library/practiceLog'
import { addSearch } from '../library/recentSearches'
import { keyName } from '../music/chords'
import { findProgression, parseProgression } from '../music/findChords'
import type { Tune } from '../music/songs'
import { parseTuneSort, sortTunes, matchRank, tuneMatchesQuery, tuneNearlyMatches, type TuneSort } from '../music/sortTunes'
import { getStyle } from '../styles'
import { LibraryMenu, TUNE_DRAG } from './LibraryMenu'
import { FindDialog } from './FindDialog'
import { SideEdge } from './SideEdge'
import { LIST_WIDTH, usualListWidth } from './sideWidth'
import { ALL, emptyMessage, groupViews, isDated, SMART_VIEWS, TRASH, tunesIn, viewLabel } from './libraryViews'
import { ForumResults } from './ForumResults'
import { RecentSearches } from './RecentSearches'
import { PracticeList } from './PracticeList'
import { Setlists, type SetlistsProps } from './Setlists'
import { Dots, TuneMenu, type TuneActions } from './TuneMenu'
import { TrashList } from './TrashList'
import { MenuToggle } from './MenuToggle'
import type { LibraryMenuState } from './useLibraryMenu'
import { ColumnEdge } from './ColumnEdge'
import { columnGrid, LEAST, loadWidths, saveWidths, visibleColumns, widthOf, within, type Widths } from './listColumns'
import { keyLabel } from './ownKeys'

export type LibraryTab = 'tunes' | 'setlists' | 'practice'
const TABS: LibraryTab[] = ['tunes', 'setlists', 'practice']

interface LibraryProps {
  onListed: (tunes: Tune[]) => void // the list as it stands, for going to the next tune; stays the same function
  tunes: Tune[]
  selectedId: string
  styleOverrides: Record<string, string>
  styleNames: Record<string, string>
  onSelect: (id: string) => void
  onImport: () => void
  tuneActions: TuneActions
  onForumCharts: (links: string) => Promise<void>
  onRetryLibrary?: () => void // given when the tune library could not be loaded
  onNew: () => void
  disabled?: boolean // while a chart is being edited
  onRemovePlaylist: (playlist: string) => void
  setlists: Omit<SetlistsProps, 'tunes' | 'selectedId' | 'styleOverrides' | 'styleNames'>
  query?: string
  onQueryChange?: (q: string) => void
  loading?: boolean // the tunes come all at once, when every one of them has been read
  menuState: LibraryMenuState
  listOpen?: boolean // beside the chart; the menu stays when it is closed
  onShowList?: () => void
  onHome?: () => void
  wide?: boolean
  tab?: LibraryTab
  onTabChange?: (tab: LibraryTab) => void
  nowPlaying?: ReactNode
  practiceLog: PracticeLog
  favorites: string[]
  recents: string[]
  trash: TrashedTune[]
  onRestore: (ids: string[]) => void
  onEmptyTrash: () => void
  finding?: boolean // the window that finds tunes by their chords
  onFinding?: (open: boolean) => void
}

const FEW = 5 // tunes found; with fewer, the forum is offered too
const PAGE = 250 // tunes listed at first; more on request
const SORT_KEY = 'openstand:tune-sort'
const LIST_PADDING = 32 // beside the rows and inside them
const LEAST_CHART = 400 // the chart keeps this much beside the list
const CELL: Record<TuneSort, string> = { title: 'tune-title', composer: 'tune-meta', style: 'tune-style', tempo: 'tune-bpm', key: 'tune-key' }
const TURN = 'turn' // the last line of the sort menu
const SORTS: { sort: TuneSort; label: TranslationKey }[] = [
  { sort: 'title', label: 'library.sort.title' },
  { sort: 'composer', label: 'library.sort.composer' },
  { sort: 'style', label: 'library.sort.style' },
  { sort: 'tempo', label: 'library.sort.tempo' },
  { sort: 'key', label: 'library.sort.key' },
]

function loadTuneSort(): TuneSort {
  try {
    if (typeof localStorage === 'undefined') return 'title'
    return parseTuneSort(localStorage.getItem(SORT_KEY))
  } catch {
    return 'title'
  }
}

function saveTuneSort(sort: TuneSort): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SORT_KEY, sort)
  } catch {
    // Storage may be disabled in private browsing
  }
}

interface TuneListProps {
  tunes: Tune[]
  selectedId: string
  progression: ReturnType<typeof parseProgression>
  styleNameOf: (tune: Tune) => string
  wide: boolean
  sort: TuneSort
  setlistsOf: ReadonlyMap<string, string> | null // the setlists a found tune is in
  known: ReadonlySet<string>
  chosen: ReadonlySet<string> | null // while tunes are being selected
  onSelect: (id: string) => void
  onChoose: (id: string, to: boolean) => void // selects a tune or lets it go; with `to`, all up to it
  onChooseAll: () => void
  onMenu: (tune: Tune, at: { x: number; y: number }) => void
}

const JUMPS = ['Home', 'End', 'PageUp', 'PageDown']

const idOf = (row: Element | null | undefined) => row?.closest<HTMLElement>('[data-tune]')?.dataset.tune

// The arrow keys walk the list, with Shift they select on the way; Enter opens the tune under the focus
function moveFocus(e: KeyboardEvent<HTMLElement>, onChoose: TuneListProps['onChoose'], onChooseAll: () => void) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault()
    onChooseAll()
    return
  }
  if (JUMPS.includes(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const rows = [...e.currentTarget.querySelectorAll<HTMLElement>(':scope > li > .tune')]
    const at = rows.indexOf(e.target as HTMLElement)
    const page = Math.max(1, Math.floor((e.currentTarget.parentElement?.clientHeight ?? 0) / (rows[0]?.offsetHeight || 1)) - 1)
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, at + (e.key === 'PageDown' ? page : -page)))
    if (at < 0) return
    e.preventDefault()
    rows[to].focus()
    return
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  const row = (e.target as HTMLElement).closest('li')
  const next = e.key === 'ArrowDown' ? row?.nextElementSibling : row?.previousElementSibling
  // Above the first tune is the search it was found with
  const button = next?.querySelector<HTMLElement>('button') ?? (e.key === 'ArrowUp' ? document.querySelector<HTMLElement>('.list-search input') : null)
  if (!button) return
  e.preventDefault()
  const id = idOf(next)
  if (e.shiftKey && id) onChoose(id, true)
  button.focus()
}

// While the band plays the app draws every frame; hundreds of rows must not be drawn with it
const TuneList = memo(function TuneList({ tunes, selectedId, progression, styleNameOf, wide, sort, setlistsOf, known, chosen, onSelect, onChoose, onChooseAll, onMenu }: TuneListProps) {
  const t = useT()
  const click = (e: MouseEvent, id: string) => {
    if (wide && e.shiftKey) onChoose(id, true)
    else if (wide && (e.ctrlKey || e.metaKey)) onChoose(id, false)
    else onSelect(id)
  }
  return (
    <ul className="library-list" onKeyDown={wide ? (e) => moveFocus(e, onChoose, onChooseAll) : undefined}>
      {tunes.map((tune) => {
        const styleName = styleNameOf(tune)
        const foundAt = progression ? findProgression(tune.chart, progression) : -1
        const found = foundAt >= 0 ? ` · ${t('library.foundAtBar', { n: foundAt + 1 })}` : ''
        const lists = setlistsOf?.get(tune.id)
        const inLists = lists && <span className="tune-in-setlist">{lists}</span>
        const keyText = `${keyName(tune.chart.key, tune.chart.minor)}${tune.chart.minor ? '−' : ''}`
        const knownMark = known.has(tune.id) && (
          <svg className="tune-own" viewBox="0 0 24 24" role="img" aria-label={t('library.known')}>
            <path d="m5 12.500 4.500 4.500L19 7" />
          </svg>
        )
        return (
          <li key={tune.id} data-tune={tune.id}>
            <button
              className="tune"
              aria-current={tune.id === selectedId ? 'true' : undefined}
              aria-pressed={chosen ? chosen.has(tune.id) : undefined}
              draggable={wide}
              onDragStart={(e) => e.dataTransfer.setData(TUNE_DRAG, chosen?.has(tune.id) ? [...chosen].join('\n') : tune.id)}
              onClick={(e) => click(e, tune.id)}
              onContextMenu={(e) => {
                e.preventDefault()
                // The menu key has no pointer to open at
                const row = e.currentTarget.getBoundingClientRect()
                onMenu(tune, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: row.left + 24, y: row.bottom })
              }}
            >
              {wide ? (
                <span className="tune-line" data-sort={sort} title={[tune.chart.title, tune.chart.composer, styleName].filter(Boolean).join(' · ')}>
                  <span className="tune-title">
                    {tune.source === 'own' && (
                      <svg className="tune-own" viewBox="0 0 24 24" role="img" aria-label={t('library.mine')}>
                        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.7-4 3.7-6 7.5-6s6.8 2 7.5 6" />
                      </svg>
                    )}
                    {knownMark}
                    {tune.chart.title}
                  </span>
                  <span className="tune-meta">{foundAt >= 0 ? t('library.foundAtBar', { n: foundAt + 1 }) : (tune.chart.composer ?? '')}</span>
                  {inLists}
                  <span className="tune-style">{styleName}</span>
                  <span className="tune-bpm">{tune.chart.bpm}</span>
                  <span className="tune-key">{keyText}</span>
                </span>
              ) : (
                <span className="phone-tune-row">
                  <span className="phone-tune-main">
                    <span className="tune-title">
                      {knownMark}
                      {tune.chart.title}
                    </span>
                    <span className="tune-meta">
                      {tune.chart.composer ? `${tune.chart.composer} · ` : ''}
                      {styleName}
                      {found}
                    </span>
                    {inLists}
                  </span>
                  <span className="phone-tune-right">
                    <span className="phone-tune-key">{keyText}</span>
                    <span className="phone-tune-bpm">{tune.chart.bpm}</span>
                  </span>
                </span>
              )}
            </button>
            {/* The menu key does the same from the row itself, so this is no stop of its own on a wide screen */}
            <button
              type="button"
              className="tune-more"
              tabIndex={wide ? -1 : undefined}
              aria-label={t('tuneMenu.aria')}
              title={t('tuneMenu.aria')}
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect()
                onMenu(tune, { x: box.left, y: box.bottom })
              }}
            >
              <Dots />
            </button>
          </li>
        )
      })}
    </ul>
  )
})

export function Library({
  tunes,
  tuneActions,
  selectedId,
  styleOverrides,
  styleNames,
  onSelect,
  onForumCharts,
  onRetryLibrary,
  onImport,
  onNew,
  disabled,
  onRemovePlaylist,
  setlists,
  query: controlledQuery,
  onQueryChange,
  loading = false,
  menuState,
  listOpen = true,
  onShowList,
  onHome,
  wide = true,
  tab: controlledTab,
  onTabChange,
  nowPlaying,
  practiceLog,
  favorites,
  recents,
  trash,
  onRestore,
  onEmptyTrash,
  onListed,
  finding = false,
  onFinding,
}: LibraryProps) {
  const t = useT()
  const [uncontrolledTab, setUncontrolledTab] = useState<LibraryTab>('tunes')
  const tab = controlledTab ?? uncontrolledTab
  const setTab = onTabChange ?? setUncontrolledTab
  const [uncontrolledQuery, setUncontrolledQuery] = useState('')
  const query = controlledQuery ?? uncontrolledQuery
  const setQuery = onQueryChange ?? setUncontrolledQuery
  const openTab = (name: LibraryTab) => {
    if (name !== 'tunes') setQuery('') // a search always shows tunes
    setTab(name)
  }
  const [picked, setPicked] = useState(ALL)
  const [sort, setSort] = useState<TuneSort>(loadTuneSort)
  const [reversed, setReversed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [chosenWidth, setChosenWidth] = useState(LIST_WIDTH.load)
  const listWidth = chosenWidth ?? usualListWidth(window.innerWidth)
  const paneRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(() => listWidth - LIST_PADDING)
  useEffect(() => {
    const pane = paneRef.current
    if (!wide || !pane) return
    const observer = new ResizeObserver(() => pane.clientWidth && setRoom(pane.clientWidth - LIST_PADDING))
    observer.observe(pane)
    return () => observer.disconnect()
  }, [wide])
  const [widths, setWidths] = useState(loadWidths)
  const menuOpen = wide && menuState.open

  const groups = useMemo(() => groupViews(tunes), [tunes])
  const listed = [...groups.start, ...groups.playlists, ...groups.collections]
  const [menu, setMenu] = useState<{ picked: Tune[]; at: { x: number; y: number }; toSetlist?: boolean } | null>(null)
  const [chosenIds, setChosenIds] = useState<string[]>([])
  const [byTap, setByTap] = useState(false) // begun from a menu: every click selects, as there is no Ctrl key on a phone
  const anchorRef = useRef<string | null>(null)
  const chosen = useMemo(() => {
    const here = new Set(tunes.map((tune) => tune.id))
    const ids = chosenIds.filter((id) => here.has(id))
    return ids.length ? new Set(ids) : null
  }, [chosenIds, tunes])
  const chosenTunes = () => tunes.filter((tune) => chosen?.has(tune.id))
  const chooseNone = () => {
    setChosenIds([])
    setByTap(false)
    anchorRef.current = null
  }
  const choosing = chosen !== null
  useEffect(() => {
    if (!choosing) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('input, textarea, select')) return
      setChosenIds([])
      setByTap(false)
      anchorRef.current = null
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choosing])
  const openMenu = useCallback(
    (tune: Tune, at: { x: number; y: number }) => setMenu({ picked: chosen?.has(tune.id) ? tunes.filter((item) => chosen.has(item.id)) : [tune], at }),
    [chosen, tunes, setMenu],
  )
  const knownSet = useMemo(() => new Set(tuneActions.known), [tuneActions.known])
  const searching = Boolean(query.trim())
  const current = picked === ALL || picked === TRASH || (SMART_VIEWS as readonly string[]).includes(picked) || listed.includes(picked) ? picked : ALL
  const openedSetlist = tab === 'setlists' && !searching ? setlists.setlists.find((s) => s.id === setlists.openSetlistId) : undefined
  // On a wide screen the setlists are in the menu: without one open there is nothing to show but tunes
  const pane = searching ? 'tunes' : wide && tab === 'setlists' && !openedSetlist ? 'tunes' : tab
  const inTrash = current === TRASH && pane === 'tunes' && !searching

  const openView = (next: string) => {
    chooseNone()
    setPicked(next)
    setConfirming(false)
    menuState.putAway()
    onShowList?.()
    openTab('tunes')
  }
  const sortBy = (next: TuneSort) => {
    setReversed(next === sort && !reversed)
    setSort(next)
    saveTuneSort(next)
  }

  const styleNameOf = useCallback(
    (tune: Tune) => styleNames[styleOverrides[tune.id]] ?? tune.chart.sourceStyle ?? getStyle(tune.chart.style).name,
    [styleNames, styleOverrides],
  )

  const setlistsOf = useMemo(() => {
    if (!searching) return null
    const names = new Map<string, string>()
    for (const { name, tuneIds } of setlists.setlists) for (const id of tuneIds) names.set(id, names.has(id) ? `${names.get(id)}, ${name}` : name)
    return names
  }, [searching, setlists.setlists])

  const progression = useMemo(() => parseProgression(query), [query])
  const matches = useMemo(() => {
    const here = tunesIn(current === TRASH ? ALL : current, tunes, favorites, recents, tuneActions.known)
    let filtered = here.filter(
      (tune) => tuneMatchesQuery(tune, query, styleNameOf, progression !== null) || (progression && findProgression(tune.chart, progression) >= 0),
    )
    if (!filtered.length && query.trim()) filtered = here.filter((tune) => tuneNearlyMatches(tune, query, styleNameOf))
    if (isDated(current)) return filtered
    const sorted = sortTunes(filtered, sort, styleNameOf)
    if (reversed) return sorted.reverse()
    // The tune that was meant comes before those that only mention it
    if (sort !== 'title' || !query.trim()) return sorted
    const ranks = new Map(sorted.map((tune) => [tune, matchRank(tune, query, styleNameOf)]))
    return sorted.sort((a, b) => ranks.get(a)! - ranks.get(b)!)
  }, [tunes, query, progression, current, favorites, recents, tuneActions.known, sort, reversed, styleNameOf])

  // What was looked for, and what the list is sorted by, is shown however narrow it is
  const first: TuneSort[] = [sort, ...(progression ? (['composer'] as const) : []), ...(setlistsOf?.size ? (['style'] as const) : [])]
  const columns = visibleColumns(room, widths, first)
  const columnsRef = useRef<HTMLDivElement>(null)
  const columnWidth = (column: TuneSort) => columnsRef.current?.querySelector<HTMLElement>(`[data-column="${column}"]`)?.offsetWidth ?? 0

  /** Makes a column wider or narrower and the list with it, as far as the chart beside it can give room. */
  const resizeColumn = (column: TuneSort, to: number, done: boolean) => {
    const now = columnWidth(column)
    const spare = Math.max(0, (document.querySelector('.stage:not([hidden]), .start-page')?.clientWidth ?? 0) - LEAST_CHART)
    const slack = column === 'title' ? 0 : Math.max(0, columnWidth('title') - LEAST.title)
    const by = Math.min(within(column, to) - now, spare + slack)
    // Every other column stays as it is, so nothing moves but the edge that is held
    const next: Widths = Object.fromEntries(columns.filter((c) => c === 'composer' || c === 'style' || widths[c]).map((c) => [c, columnWidth(c)]))
    if (column !== 'title') next[column] = now + by
    delete next.title
    const wider = LIST_WIDTH.within(listWidthNow() + Math.min(by, spare))
    setWidths(next)
    setChosenWidth(wider)
    if (done) {
      saveWidths(next)
      LIST_WIDTH.save(wider)
    }
  }
  const listWidthNow = () => (paneRef.current ? paneRef.current.offsetWidth + 1 : listWidth) // with the line beside it
  const fitColumn = (column: TuneSort) => {
    const cell = document.querySelector(`.library-list .${CELL[column]}`)
    if (!cell) return
    const { font } = getComputedStyle(cell)
    const text = { title: (tune: Tune) => tune.chart.title, composer: (tune: Tune) => tune.chart.composer ?? '', style: styleNameOf, tempo: (tune: Tune) => String(tune.chart.bpm), key: () => '' }[column]
    resizeColumn(column, widthOf(matches.map(text), font) + (column === 'title' && matches.some((tune) => tune.source === 'own') ? 18 : 0), true)
  }

  // The tunes a swipe on the chart leafs through
  useEffect(() => {
    onListed(matches)
  }, [matches, onListed])

  // Another search, playlist or order starts from the top of the list again
  const view = `${current}|${sort}|${reversed}|${query}`
  const [more, setMore] = useState({ view, pages: 1 })
  const pages = more.view === view ? more.pages : 1
  const limit = pages * PAGE
  const shown = useMemo(() => matches.slice(0, limit), [matches, limit])

  // A handler that stays the same between renders, so the list can too
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])
  const queryRef = useRef(query)
  useEffect(() => {
    queryRef.current = query
  }, [query])
  const choose = useCallback(
    (id: string, to: boolean) => {
      const order = shown.map((tune) => tune.id)
      const from = order.indexOf(anchorRef.current ?? selectedId)
      if (to) {
        const end = order.indexOf(id)
        if (from < 0) anchorRef.current = id
        else anchorRef.current = order[from]
        const start = from < 0 ? end : from
        setChosenIds(order.slice(Math.min(start, end), Math.max(start, end) + 1))
        return
      }
      anchorRef.current = id
      setChosenIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))
    },
    [shown, selectedId],
  )
  const chooseAll = useCallback(() => setChosenIds(matches.map((tune) => tune.id)), [matches])
  const tapping = byTap && chosen !== null
  const selectTune = useCallback(
    (id: string) => {
      if (tapping) return choose(id, false)
      setChosenIds([])
      anchorRef.current = null
      addSearch(queryRef.current)
      onSelectRef.current(id)
    },
    [tapping, choose],
  )

  const canRemove = groups.playlists.includes(current)

  const removeButton = canRemove && (
    <button
      type="button"
      className={confirming ? 'library-remove library-remove-confirm' : 'library-remove'}
      onClick={() => {
        if (!confirming) return setConfirming(true)
        onRemovePlaylist(current)
        openView(ALL)
      }}
      onBlur={() => setConfirming(false)}
    >
      {confirming ? t('library.removeConfirm') : t('library.remove')}
    </button>
  )
  // For a jam or a practice session: any tune of the list that is shown
  const others = matches.length - (matches.some((tune) => tune.id === selectedId) ? 1 : 0)
  const pickOne = () => {
    const from = matches.filter((tune) => tune.id !== selectedId)
    onSelect(from[Math.floor(Math.random() * from.length)].id)
  }
  const anyTune = (
    <button type="button" className="library-any" aria-label={t('library.anyTune')} title={t('library.anyTune')} disabled={others < 1} onClick={pickOne}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 7.5h3.2c1.9 0 3.6 1 4.6 2.6l1.9 3.3a5.3 5.3 0 0 0 4.6 2.6h2.7M3.5 16h3.2c1.6 0 3-.7 4-1.9M13.4 9.4a5.3 5.3 0 0 1 4.4-1.9h2.7M18 5l2.5 2.5L18 10M18 13.5l2.5 2.5-2.5 2.5" />
      </svg>
    </button>
  )
  const byChords = (
    <button type="button" className="library-any" aria-label={t('start.byChords')} title={t('start.byChords')} onClick={() => onFinding?.(true)}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M5 5h14v14H5zM5 9.7h14M5 14.3h14M9.7 5v14M14.3 5v14" />
      </svg>
    </button>
  )
  const option = (v: string) => (
    <option key={v} value={v}>
      {viewLabel(v, t)}
    </option>
  )
  const viewSelect = (
    <div className="library-filter">
      <select className="select" aria-label={t('library.playlistAria')} value={current} onChange={(e) => openView(e.target.value)}>
        {[ALL, ...SMART_VIEWS].map(option)}
        {option(TRASH)}
        {listed.map(option)}
      </select>
      {removeButton}
    </div>
  )

  return (
    <nav className={['library', !wide && 'library-phone', menuOpen && (menuState.over ? 'library-menu-over' : 'library-with-menu'), !listOpen && 'library-no-list'].filter(Boolean).join(' ')} aria-label={t('library.navAria')} inert={disabled} style={wide && chosenWidth !== null ? ({ '--list-w': `${chosenWidth}px` } as CSSProperties) : undefined}>
      {wide && listOpen && <SideEdge of={LIST_WIDTH} label={t('library.widthAria')} width={listWidth} onWidth={(width) => {
        setChosenWidth(width)
        if (width === null) {
          setWidths({})
          saveWidths({})
        }
      }} />}
      {finding && (
        <FindDialog
          tunes={tunes}
          onClose={() => onFinding?.(false)}
          onSearch={(chords) => {
            onFinding?.(false)
            openView(ALL)
            setQuery(chords)
          }}
        />
      )}
      {!wide && (
        <div className="phone-lib-header">
          <div className="phone-lib-brand">
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 6h16l-1.6 9H9.6z" />
                <path d="M7 15h18" />
                <path d="M16 15v10M16 25l-5 2.5M16 25l5 2.5" />
              </g>
              <path d="M10.5 9.2h11" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <h1 className="phone-lib-title">{t('phone.libraryTitle')}</h1>
            <button type="button" className="phone-lib-import" onClick={onImport}>
              {t('library.import')}
            </button>
            <button type="button" className="phone-lib-new" aria-label={t('library.new')} title={t('phone.newTuneAria')} onClick={onNew}>
              +
            </button>
          </div>

          <label className="phone-lib-search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              type="search"
              placeholder={t('library.searchPlaceholder')}
              aria-label={t('library.searchAria')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!query && <RecentSearches onPick={setQuery} />}
            {!query && byChords}
          </label>

          <div className="phone-lib-tabs" role="tablist" aria-label={t('library.tabsAria')}>
            {TABS.map((name) => (
              <button key={name} type="button" role="tab" className="phone-lib-tab" aria-selected={tab === name} onClick={() => openTab(name)}>
                {t(`library.tab.${name}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {menuOpen && (
        <LibraryMenu
          groups={groups}
          counted={!loading}
          favoriteCount={favorites.length}
          knownCount={tuneActions.known.length}
          onFavorite={tuneActions.onFavorite}
          onKnown={tuneActions.onKnown}
          trashCount={trash.length}
          view={pane === 'tunes' ? current : null}
          practiceOpen={pane === 'practice'}
          openSetlistId={pane === 'setlists' ? setlists.openSetlistId : null}
          setlists={setlists.setlists}
          onView={openView}
          onPractice={() => {
            menuState.putAway()
            onShowList?.()
            openTab('practice')
          }}
          onSetlist={(id) => {
            menuState.putAway()
            onShowList?.()
            setlists.onOpenSetlist(id)
            openTab('setlists')
          }}
          onNewSetlist={(name) => {
            onShowList?.()
            const created = setlists.onCreate(name)
            setlists.onOpenSetlist(created.id)
            openTab('setlists')
          }}
          onAddToSetlist={setlists.onAddTunes}
          onMoveSetlist={setlists.onMoveSetlist}
          onHome={() => {
            menuState.putAway()
            onHome?.()
          }}
        />
      )}

      <div
        ref={paneRef}
        hidden={!listOpen} style={{ '--columns': columnGrid(columns, widths) } as CSSProperties} data-columns={columns.join(' ')} className={wide ? 'library-pane' : 'library-pane library-pane-phone'}>
      {wide && (
        <div className="library-head">
          <MenuToggle className="library-menu-toggle" open={menuOpen} onToggle={menuState.toggle} />
          <h2 className="library-title">
            {pane === 'practice' ? t('library.practiceLog') : pane === 'setlists' ? t('setlist.heading') : viewLabel(current, t)}
          </h2>
          {pane === 'tunes' && !inTrash && !loading && (current !== ALL || searching || !menuOpen) && <span className="library-count">{matches.length.toLocaleString(document.documentElement.lang || undefined)}</span>}
          <span className="library-actions">
            {pane === 'tunes' && !inTrash && !isDated(current) && (
              <label className="library-any" title={t('library.sort')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7.5 5v14m-3.5-3.5L7.5 19l3.5-3.5M14 6h7M14 12h5M14 18h3" />
                </svg>
                <select aria-label={t('library.sort')} value={sort} onChange={(e) => (e.target.value === TURN ? setReversed(!reversed) : sortBy(e.target.value as TuneSort))}>
                  {SORTS.map(({ sort: by, label }) => (
                    <option key={by} value={by}>
                      {t(label)}
                    </option>
                  ))}
                  <option value={TURN}>{t(reversed ? 'library.sort.forward' : 'library.sort.backward')}</option>
                </select>
              </label>
            )}
            {pane === 'tunes' && !inTrash && anyTune}
            <button type="button" className="library-any" aria-label={t('library.import')} title={t('library.importTitle')} onClick={onImport}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M4 19.5h16" />
              </svg>
            </button>
            <button type="button" className="library-new" aria-label={t('library.new')} title={t('phone.newTuneAria')} onClick={onNew}>
              +
            </button>
          </span>
        </div>
      )}

      {wide && (
        <label className="list-search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            placeholder={t('library.searchPlaceholder')}
            aria-label={t('library.searchAria')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              const first = e.key === 'ArrowDown' || (e.key === 'Enter' && query.trim() && !e.nativeEvent.isComposing) ? document.querySelector<HTMLElement>('.library-list .tune') : null
              if (!first) return
              e.preventDefault()
              first.focus()
              if (e.key === 'Enter') first.click()
            }}
          />
          {!query && byChords}
          {!query && <kbd aria-hidden="true">{keyLabel('search', t)}</kbd>}
          {!query && <RecentSearches onPick={setQuery} />}
        </label>
      )}

      {loading && pane === 'tunes' && !inTrash ? (
        <p className="library-more" role="status">
          {t('library.loading')}
        </p>
      ) : pane === 'practice' ? (
        <div className="library-scroll">
          <PracticeList log={practiceLog} tunes={tunes} favorites={favorites} selectedId={selectedId} onSelect={onSelect} />
        </div>
      ) : pane === 'setlists' ? (
        <div className="library-scroll">
          <Setlists
            {...setlists}
            tunes={tunes}
            selectedId={selectedId}
            styleOverrides={styleOverrides}
            styleNames={styleNames}
            inMenu={wide}
          />
        </div>
      ) : inTrash ? (
        <div className="library-scroll">
          {!wide && viewSelect}
          <TrashList trash={trash} onRestore={onRestore} onEmpty={onEmptyTrash} />
        </div>
      ) : (
        <div className="library-scroll">
          {wide ? (
            <>
              {canRemove && <div className="library-list-actions">{removeButton}</div>}
              {!isDated(current) && (
                <div ref={columnsRef} className="library-columns" role="group" aria-label={t('library.sortAria')}>
                  {SORTS.filter(({ sort: by }) => columns.includes(by)).map(({ sort: by, label }, i) => (
                    <div key={by} className="library-column" data-column={by}>
                      <button type="button" aria-pressed={sort === by} aria-label={t('library.sortBy', { name: t(label) })} onClick={() => sortBy(by)}>
                        <span>{t(label)}</span>
                        {sort === by && <span aria-hidden="true">{reversed ? ' ▾' : ' ▴'}</span>}
                      </button>
                      {i < columns.length - 1 && by !== 'tempo' && (
                        <ColumnEdge
                          label={t('library.columnWidth', { name: t(label) })}
                          width={() => columnWidth(by)}
                          onWidth={(width, done) => resizeColumn(by, width, done)}
                          onFit={() => fitColumn(by)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="phone-lib-filters">
              {!isDated(current) && (
                <label className="library-filter">
                  <span className="label">{t('library.sort')}</span>
                  <select
                    className="select"
                    aria-label={t('library.sortAria')}
                    value={sort}
                    onChange={(e) => {
                      const next = parseTuneSort(e.target.value)
                      setSort(next)
                      saveTuneSort(next)
                    }}
                  >
                    {SORTS.map(({ sort: by, label }) => (
                      <option key={by} value={by}>
                        {t(label)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {viewSelect}
              {anyTune}
            </div>
          )}

          <TuneList
            tunes={shown}
            selectedId={selectedId}
            progression={progression}
            styleNameOf={styleNameOf}
            wide={wide}
            sort={sort}
            setlistsOf={setlistsOf}
            known={knownSet}
            chosen={chosen}
            onChoose={choose}
            onChooseAll={chooseAll}
            onSelect={selectTune}
            onMenu={openMenu}
          />
          {menu && (
            <TuneMenu
              key={`${menu.picked[0].id}${menu.toSetlist ? ' to' : ''}`}
              {...tuneActions}
              {...menu}
              tunes={tunes}
              onOpen={selectTune}
              onSelect={(id) => {
                setByTap(true)
                if (!chosen?.has(id)) choose(id, false)
              }}
              onClose={() => setMenu(null)}
            />
          )}
          {matches.length > limit && (
            <button type="button" className="library-show-more" onClick={() => setMore({ view, pages: pages + 1 })}>
              {t('library.more', { count: matches.length - limit })}
            </button>
          )}
          {onRetryLibrary && (
            <p className="library-more" role="status">
              {t('library.notLoaded')}{' '}
              <button type="button" className="library-link" onClick={onRetryLibrary}>
                {t('library.loadAgain')}
              </button>
            </p>
          )}
          {matches.length === 0 && (
            <p className="library-more">
              {t(searching ? 'library.empty' : emptyMessage(current))}
              {searching && current !== ALL && (
                <>
                  {' '}
                  <button type="button" className="library-link" onClick={() => setPicked(ALL)}>
                    {t('library.searchAll')}
                  </button>
                  .
                </>
              )}
            </p>
          )}
          {searching && !progression && matches.length < FEW && <ForumResults query={query.trim()} onCharts={onForumCharts} />}
        </div>
      )}
      {chosen && pane === 'tunes' && !inTrash && (
        <div className="library-chosen" role="toolbar" aria-label={t('library.chosenAria')}>
          <span role="status">{t('library.chosen', { count: chosen.size })}</span>
          <button
            type="button"
            className="button"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              setMenu({ picked: chosenTunes(), at: { x: box.left, y: box.top }, toSetlist: true })
            }}
          >
            {t('tuneMenu.addToSetlist')}
          </button>
          <button
            type="button"
            className="library-any"
            aria-label={t('tuneMenu.chosenAria')}
            title={t('tuneMenu.chosenAria')}
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              setMenu({ picked: chosenTunes(), at: { x: box.left, y: box.top } })
            }}
          >
            <Dots />
          </button>
          <button type="button" className="library-any" aria-label={t('library.chooseNone')} title={t('library.chooseNone')} onClick={chooseNone}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}

      </div>

      {!wide && nowPlaying}
    </nav>
  )
}
