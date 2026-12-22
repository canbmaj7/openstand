import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { FIRST_TUNES, JAM_SESSION, listedIds } from '../library/startingLists'
import type { PracticeLog } from '../library/practiceLog'
import { keyPrefersFlats, noteName } from '../music/chords'
import { findProgression, parseProgression } from '../music/findChords'
import type { Tune } from '../music/songs'
import { parseTuneSort, sortTunes, tuneMatchesQuery, type TuneSort } from '../music/sortTunes'
import { getStyle } from '../styles'
import { playlistLabel } from './playlistLabel'
import { PracticeList } from './PracticeList'
import { Setlists, type SetlistsProps } from './Setlists'

export type LibraryTab = 'tunes' | 'setlists' | 'practice'
const TABS: LibraryTab[] = ['tunes', 'setlists', 'practice']

interface LibraryProps {
  tunes: Tune[]
  selectedId: string
  styleOverrides: Record<string, string>
  styleNames: Record<string, string>
  onSelect: (id: string) => void
  onImport: () => void
  onNew: () => void
  disabled?: boolean // while a chart is being edited
  onRemovePlaylist: (playlist: string) => void
  setlists: Omit<SetlistsProps, 'tunes' | 'selectedId' | 'styleOverrides' | 'styleNames'>
  query?: string
  onQueryChange?: (q: string) => void
  hideSearch?: boolean
  wide?: boolean
  tab?: LibraryTab
  onTabChange?: (tab: LibraryTab) => void
  nowPlaying?: ReactNode
  practiceLog: PracticeLog
  favorites: string[]
}

const ALL = ''
const FAVORITES = '\0favorites' // no playlist can have this name
const JAM = '\0jam'
const FIRST = '\0first'
const PAGE = 250 // tunes listed at first; more on request
const SORT_KEY = 'openstand:tune-sort'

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
  onSelect: (id: string) => void
}

// While the band plays the app draws every frame; hundreds of rows must not be drawn with it
const TuneList = memo(function TuneList({ tunes, selectedId, progression, styleNameOf, wide, onSelect }: TuneListProps) {
  const t = useT()
  return (
    <ul className="library-list">
      {tunes.map((tune) => {
        const styleName = styleNameOf(tune)
        const foundAt = progression ? findProgression(tune.chart, progression) : -1
        const found = foundAt >= 0 ? ` · ${t('library.foundAtBar', { n: foundAt + 1 })}` : ''
        const keyText = `${noteName(tune.chart.key, keyPrefersFlats(tune.chart.key))}${tune.chart.minor ? '−' : ''}`
        return (
          <li key={tune.id}>
            <button
              className="tune"
              aria-current={tune.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(tune.id)}
            >
              {wide ? (
                <>
                  <span className="tune-title">{tune.chart.title}</span>
                  <span className="tune-meta">
                    {tune.chart.composer ? `${tune.chart.composer} · ` : ''}
                    {styleName} · {keyText}
                    {found}
                  </span>
                </>
              ) : (
                <span className="phone-tune-row">
                  <span className="phone-tune-main">
                    <span className="tune-title">{tune.chart.title}</span>
                    <span className="tune-meta">
                      {tune.chart.composer ? `${tune.chart.composer} · ` : ''}
                      {styleName}
                      {found}
                    </span>
                  </span>
                  <span className="phone-tune-right">
                    <span className="phone-tune-key">{keyText}</span>
                    <span className="phone-tune-bpm">{tune.chart.bpm}</span>
                  </span>
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
})

export function Library({
  tunes,
  selectedId,
  styleOverrides,
  styleNames,
  onSelect,
  onImport,
  onNew,
  disabled,
  onRemovePlaylist,
  setlists,
  query: controlledQuery,
  onQueryChange,
  hideSearch = false,
  wide = true,
  tab: controlledTab,
  onTabChange,
  nowPlaying,
  practiceLog,
  favorites,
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
  const [playlist, setPlaylist] = useState(ALL)
  const [sort, setSort] = useState<TuneSort>(loadTuneSort)
  const [confirming, setConfirming] = useState(false)

  const playlists = useMemo(() => [...new Set(tunes.map((tune) => tune.playlist ?? 'Tunes'))], [tunes])
  const activePlaylist = [FAVORITES, JAM, FIRST].includes(playlist) || playlists.includes(playlist) ? playlist : ALL
  // The tunes of a list that isn't a playlist of its own
  const listIds = useMemo(() => {
    if (activePlaylist === FAVORITES) return new Set(favorites)
    if (activePlaylist === JAM) return listedIds(tunes, JAM_SESSION)
    if (activePlaylist === FIRST) return listedIds(tunes, FIRST_TUNES)
    return null
  }, [activePlaylist, favorites, tunes])

  const styleNameOf = useCallback(
    (tune: Tune) => styleNames[styleOverrides[tune.id]] ?? tune.chart.sourceStyle ?? getStyle(tune.chart.style).name,
    [styleNames, styleOverrides],
  )

  const progression = useMemo(() => parseProgression(query), [query])
  const matches = useMemo(() => {
    const filtered = tunes
      .filter((tune) => activePlaylist === ALL || (listIds ? listIds.has(tune.id) : tune.playlist === activePlaylist))
      .filter((tune) => tuneMatchesQuery(tune, query, styleNameOf) || (progression && findProgression(tune.chart, progression) >= 0))
    return sortTunes(filtered, sort, styleNameOf)
  }, [tunes, query, progression, activePlaylist, listIds, sort, styleNameOf])

  // Another search, playlist or order starts from the top of the list again
  const view = `${activePlaylist}|${sort}|${query}`
  const [more, setMore] = useState({ view, pages: 1 })
  const pages = more.view === view ? more.pages : 1
  const limit = pages * PAGE
  const shown = useMemo(() => matches.slice(0, limit), [matches, limit])

  // A handler that stays the same between renders, so the list can too
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])
  const selectTune = useCallback((id: string) => onSelectRef.current(id), [])

  const canRemove = activePlaylist !== ALL && tunes.some((tune) => tune.playlist === activePlaylist && tune.source !== 'example')

  return (
    <nav className={wide ? 'library' : 'library library-phone'} aria-label={t('library.navAria')} inert={disabled}>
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

      {wide && (
        <div className="library-tabs" role="tablist" aria-label={t('library.tabsAria')}>
          {TABS.map((name) => (
            <button key={name} type="button" role="tab" className="library-tab" aria-selected={tab === name} onClick={() => openTab(name)}>
              {t(`library.tab.${name}`)}
            </button>
          ))}
        </div>
      )}

      {tab === 'practice' && !query.trim() ? (
        <div className="library-scroll">
          <PracticeList log={practiceLog} tunes={tunes} selectedId={selectedId} onSelect={onSelect} />
        </div>
      ) : tab === 'setlists' && !query.trim() ? (
        <div className="library-scroll">
          <Setlists
            {...setlists}
            tunes={tunes}
            selectedId={selectedId}
            styleOverrides={styleOverrides}
            styleNames={styleNames}
          />
        </div>
      ) : (
        <div className="library-scroll">
          {wide && (
            <div className="library-head">
              <h2 className="label">
                {t('library.heading')} <span className="library-count">{matches.length}</span>
              </h2>
              <span className="library-actions">
                <button className="library-import" onClick={onNew}>
                  {t('library.new')}
                </button>
                <button className="library-import" onClick={onImport}>
                  {t('library.import')}
                </button>
              </span>
            </div>
          )}

          {wide && !hideSearch && (
            <input
              className="library-search"
              type="search"
              placeholder={t('library.searchPlaceholder')}
              aria-label={t('library.searchAria')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}

          <div className={wide ? undefined : 'phone-lib-filters'}>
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
                <option value="title">{t('library.sort.title')}</option>
                <option value="composer">{t('library.sort.composer')}</option>
                <option value="style">{t('library.sort.style')}</option>
                <option value="key">{t('library.sort.key')}</option>
              </select>
            </label>

            {playlists.length > 1 && (
              <div className="library-filter">
                <select
                  className="select"
                  aria-label={t('library.playlistAria')}
                  value={activePlaylist}
                  onChange={(e) => {
                    setPlaylist(e.target.value)
                    setConfirming(false)
                  }}
                >
                  <option value={ALL}>{t('library.allPlaylists')}</option>
                  <option value={FAVORITES}>{t('library.favorites')}</option>
                  {playlists.includes('Jazz standards') && (
                    <>
                      <option value={JAM}>{t('library.jamSession')}</option>
                      <option value={FIRST}>{t('library.firstTunes')}</option>
                    </>
                  )}
                  {playlists.map((p) => (
                    <option key={p} value={p}>
                      {playlistLabel(p, t)}
                    </option>
                  ))}
                </select>
                {canRemove && (
                  <button
                    className={confirming ? 'library-remove library-remove-confirm' : 'library-remove'}
                    onClick={() => {
                      if (!confirming) return setConfirming(true)
                      onRemovePlaylist(activePlaylist)
                      setPlaylist(ALL)
                      setConfirming(false)
                    }}
                    onBlur={() => setConfirming(false)}
                  >
                    {confirming ? t('library.removeConfirm') : t('library.remove')}
                  </button>
                )}
              </div>
            )}
          </div>

          <TuneList
            tunes={shown}
            selectedId={selectedId}
            progression={progression}
            styleNameOf={styleNameOf}
            wide={wide}
            onSelect={selectTune}
          />
          {matches.length > limit && (
            <button type="button" className="library-show-more" onClick={() => setMore({ view, pages: pages + 1 })}>
              {t('library.more', { count: matches.length - limit })}
            </button>
          )}
          {matches.length === 0 && (
            <p className="library-more">
              {t(activePlaylist === FAVORITES && !query.trim() ? 'library.noFavorites' : 'library.empty')}
              {query.trim() && !progression && (
                <>
                  {' '}
                  <a href={`https://forums.irealpro.com/search/1/?q=${encodeURIComponent(query.trim())}&o=relevance`} target="_blank" rel="noreferrer">
                    {t('library.searchForum')}
                  </a>{' '}
                  {t('library.searchForumHint')}
                </>
              )}
            </p>
          )}
        </div>
      )}

      {!wide && nowPlaying}
    </nav>
  )
}
