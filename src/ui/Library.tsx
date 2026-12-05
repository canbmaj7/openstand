import { useCallback, useMemo, useState } from 'react'
import { useT } from '../i18n'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { Tune } from '../music/songs'
import { parseTuneSort, sortTunes, tuneMatchesQuery, type TuneSort } from '../music/sortTunes'
import { getStyle } from '../styles'
import { playlistLabel } from './playlistLabel'
import { Setlists, type SetlistsProps } from './Setlists'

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
}

const ALL = ''
const BUILTIN_PLAYLISTS = new Set(['Examples', 'Exercises'])
const LIMIT = 250 // long playlists are filtered by search rather than scrolled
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
}: LibraryProps) {
  const t = useT()
  const [tab, setTab] = useState<'tunes' | 'setlists'>('tunes')
  const [uncontrolledQuery, setUncontrolledQuery] = useState('')
  const query = controlledQuery ?? uncontrolledQuery
  const setQuery = onQueryChange ?? setUncontrolledQuery
  const [playlist, setPlaylist] = useState(ALL)
  const [sort, setSort] = useState<TuneSort>(loadTuneSort)
  const [confirming, setConfirming] = useState(false)

  const playlists = useMemo(() => [...new Set(tunes.map((tune) => tune.playlist ?? 'Tunes'))], [tunes])
  const activePlaylist = playlists.includes(playlist) ? playlist : ALL

  const styleNameOf = useCallback(
    (tune: Tune) => styleNames[styleOverrides[tune.id]] ?? tune.chart.sourceStyle ?? getStyle(tune.chart.style).name,
    [styleNames, styleOverrides],
  )

  const matches = useMemo(() => {
    const filtered = tunes
      .filter((tune) => activePlaylist === ALL || tune.playlist === activePlaylist)
      .filter((tune) => tuneMatchesQuery(tune, query, styleNameOf))
    return sortTunes(filtered, sort, styleNameOf)
  }, [tunes, query, activePlaylist, sort, styleNameOf])

  const canRemove = activePlaylist !== ALL && !BUILTIN_PLAYLISTS.has(activePlaylist)

  return (
    <nav className="library" aria-label={t('library.navAria')} inert={disabled}>
      <div className="library-tabs" role="tablist" aria-label={t('library.tabsAria')}>
        <button
          type="button"
          role="tab"
          className="library-tab"
          aria-selected={tab === 'tunes'}
          onClick={() => setTab('tunes')}
        >
          {t('library.tab.tunes')}
        </button>
        <button
          type="button"
          role="tab"
          className="library-tab"
          aria-selected={tab === 'setlists'}
          onClick={() => setTab('setlists')}
        >
          {t('library.tab.setlists')}
        </button>
      </div>

      {tab === 'setlists' && !query.trim() ? (
        <Setlists
          {...setlists}
          tunes={tunes}
          selectedId={selectedId}
          styleOverrides={styleOverrides}
          styleNames={styleNames}
        />
      ) : (
        <>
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

      {!hideSearch && (
        <input
          className="library-search"
          type="search"
          placeholder={t('library.searchPlaceholder')}
          aria-label={t('library.searchAria')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}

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

      <ul className="library-list">
        {matches.slice(0, LIMIT).map((tune) => {
          const styleName = styleNameOf(tune)
          return (
            <li key={tune.id}>
              <button
                className="tune"
                aria-current={tune.id === selectedId ? 'true' : undefined}
                onClick={() => onSelect(tune.id)}
              >
                <span className="tune-title">{tune.chart.title}</span>
                <span className="tune-meta">
                  {tune.chart.composer ? `${tune.chart.composer} · ` : ''}
                  {styleName} · {noteName(tune.chart.key, keyPrefersFlats(tune.chart.key))}
                  {tune.chart.minor ? '−' : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {matches.length > LIMIT && (
        <p className="library-more">{t('library.more', { count: matches.length - LIMIT })}</p>
      )}
      {matches.length === 0 && <p className="library-more">{t('library.empty')}</p>}
        </>
      )}
    </nav>
  )
}
