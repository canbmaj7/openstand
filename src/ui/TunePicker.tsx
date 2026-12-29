import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { matchRank, tuneMatchesQuery, tuneNearlyMatches } from '../music/sortTunes'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { getStyle } from '../styles'
import { onceEach } from './libraryViews'

const SHOWN = 80
const styleOf = (tune: Tune) => tune.chart.sourceStyle ?? getStyle(tune.chart.style).name

interface TunePickerProps {
  name: string // of the setlist
  tunes: Tune[]
  taken: string[]
  others: Setlist[] // the other setlists, to take tunes from
  onAdd: (ids: string[]) => void
  onClose: () => void
}

/** Search, tick as many tunes as you like, and add them to the setlist together, in the order they were ticked. */
export function TunePicker({ name, tunes, taken, others, onAdd, onClose }: TunePickerProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const search = useDeferredValue(query.trim())
  const [fromId, setFromId] = useState('')
  const from = others.find((s) => s.id === fromId)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const found = useMemo(() => {
    if (from) {
      // Another setlist keeps its own order
      const byId = new Map(tunes.map((tune) => [tune.id, tune]))
      return from.tuneIds.flatMap((id) => byId.get(id) ?? []).filter((tune) => !search || tuneMatchesQuery(tune, search, styleOf))
    }
    const once = onceEach(tunes)
    if (!search) return once.sort((a, b) => a.chart.title.localeCompare(b.chart.title))
    const exact = once.filter((tune) => tuneMatchesQuery(tune, search, styleOf))
    const list = exact.length ? exact : once.filter((tune) => tuneNearlyMatches(tune, search, styleOf))
    const ranks = new Map(list.map((tune) => [tune, matchRank(tune, search, styleOf)]))
    return list.sort((a, b) => ranks.get(a)! - ranks.get(b)! || a.chart.title.localeCompare(b.chart.title))
  }, [tunes, search, from])
  const already = useMemo(() => new Set(taken), [taken])
  const left = from ? found.map((tune) => tune.id).filter((id, i, all) => !already.has(id) && !picked.includes(id) && all.indexOf(id) === i) : []
  const shown = from ? found : found.slice(0, SHOWN)

  return (
    <dialog ref={ref} className="dialog tune-picker" aria-labelledby="tune-picker-title" onCancel={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (picked.length) onAdd(picked)
          onClose()
        }}
      >
        <h2 id="tune-picker-title" className="dialog-title">
          {t('setlist.addTunesTo', { name })}
        </h2>
        <input
          type="search"
          className="library-search"
          aria-label={t('setlist.findTunes')}
          placeholder={t('setlist.findTunes')}
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        />
        {others.length > 0 && (
          <div className="tune-picker-from">
            <select className="settings-select" aria-label={t('setlist.from')} value={fromId} onChange={(e) => setFromId(e.target.value)}>
              <option value="">{t('setlist.wholeLibrary')}</option>
              {others.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.tuneIds.length})
                </option>
              ))}
            </select>
            {left.length > 0 && (
              <button type="button" className="button" onClick={() => setPicked([...picked, ...left])}>
                {t('setlist.pickAll', { count: left.length })}
              </button>
            )}
          </div>
        )}
        <ul className="tune-picker-list">
          {shown.map((tune, i) => (
            <li key={`${tune.id}-${i}`}>
              <label className="tune-picker-row">
                <input
                  type="checkbox"
                  checked={already.has(tune.id) || picked.includes(tune.id)}
                  disabled={already.has(tune.id)}
                  onChange={(e) => setPicked(e.target.checked ? [...picked, tune.id] : picked.filter((id) => id !== tune.id))}
                />
                <span className="tune-title">{tune.chart.title}</span>
                <span className="tune-meta">{tune.chart.composer ?? styleOf(tune)}</span>
              </label>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="library-more">{t('setlist.noneFound')}</p>}
        {found.length > shown.length && <p className="library-more">{t('setlist.searchForMore', { count: (found.length - shown.length).toLocaleString() })}</p>}
        <div className="dialog-row">
          <span className="dialog-spacer" />
          <button type="button" className="button" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="button button-primary" disabled={picked.length === 0}>
            {picked.length > 0 ? t('setlist.addCount', { count: picked.length }) : t('setlist.addTunes')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
