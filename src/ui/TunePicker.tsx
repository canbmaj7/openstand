import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { matchRank, tuneMatchesQuery, tuneNearlyMatches } from '../music/sortTunes'
import type { Tune } from '../music/songs'
import { getStyle } from '../styles'

const SHOWN = 80
const styleOf = (tune: Tune) => tune.chart.sourceStyle ?? getStyle(tune.chart.style).name

interface TunePickerProps {
  name: string // of the setlist
  tunes: Tune[]
  taken: string[]
  onAdd: (ids: string[]) => void
  onClose: () => void
}

/** Search, tick as many tunes as you like, and add them to the setlist together, in the order they were ticked. */
export function TunePicker({ name, tunes, taken, onAdd, onClose }: TunePickerProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const search = useDeferredValue(query.trim())

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const found = useMemo(() => {
    if (!search) return [...tunes].sort((a, b) => a.chart.title.localeCompare(b.chart.title))
    const exact = tunes.filter((tune) => tuneMatchesQuery(tune, search, styleOf))
    const list = exact.length ? exact : tunes.filter((tune) => tuneNearlyMatches(tune, search, styleOf))
    const ranks = new Map(list.map((tune) => [tune, matchRank(tune, search, styleOf)]))
    return list.sort((a, b) => ranks.get(a)! - ranks.get(b)! || a.chart.title.localeCompare(b.chart.title))
  }, [tunes, search])
  const already = useMemo(() => new Set(taken), [taken])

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
        <ul className="tune-picker-list">
          {found.slice(0, SHOWN).map((tune) => (
            <li key={tune.id}>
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
        {found.length > SHOWN && <p className="library-more">{t('setlist.searchForMore', { count: (found.length - SHOWN).toLocaleString() })}</p>}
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
