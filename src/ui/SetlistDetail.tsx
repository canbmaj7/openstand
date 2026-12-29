import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { irealLink } from '../formats/irealWrite'
import { setlistShareUrl } from '../formats/share'
import { canSend, send } from './sendTo'
import { useT } from '../i18n'
import { keyName } from '../music/chords'
import { downloadIrealFile } from './download'
import { setlistText, type Setlist, type SetlistSort } from '../music/setlist'
import type { Tune } from '../music/songs'
import { getStyle } from '../styles'
import { TunePicker } from './TunePicker'
import { useWideLayout } from './useWideLayout'

type LinkKind = 'openstand' | 'ireal' | 'text'
const COPY_LABELS = { openstand: 'setlist.copyLink', ireal: 'share.copyIreal', text: 'setlist.copyText' } as const

export interface SetlistDetailProps {
  setlist: Setlist
  others: Setlist[]
  items: { tune: Tune; rawIndex: number }[]
  selectedId: string
  activeSetlistId: string | null
  playThrough: boolean
  shuffle: boolean
  repeat: boolean
  styleOverrides: Record<string, string>
  styleNames: Record<string, string>
  onBack?: () => void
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
  tunes: Tune[] // to add from
  onPrint: (title: string, tunes: Tune[]) => void
}

export function SetlistDetail(props: SetlistDetailProps) {
  const t = useT()
  const { setlist, items, selectedId, activeSetlistId, playThrough, shuffle, repeat, styleOverrides, styleNames } = props
  const wide = useWideLayout()
  const [more, setMore] = useState(false) // on a phone, what is not needed between two songs is behind a button
  const all = wide || more
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [renameText, setRenameText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [link, setLink] = useState<{ kind: LinkKind; state: 'copied' | 'failed' } | null>(null)
  const copyTimerRef = useRef(0)

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const activePos = activeSetlistId === setlist.id ? items.findIndex((item) => item.tune.id === selectedId) : -1

  const [dragged, setDragged] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const [removed, setRemoved] = useState<{ title: string; id: string; index: number } | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  // Alt and an arrow key carry the tune under the focus up or down the list
  const moveByKey = (e: KeyboardEvent<HTMLElement>, pos: number) => {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    e.preventDefault()
    const to = items[pos + (e.key === 'ArrowUp' ? -1 : 1)]
    if (!to) return
    props.onMoveTune(setlist.id, items[pos].rawIndex, to.rawIndex)
    const next = pos + (e.key === 'ArrowUp' ? -1 : 1)
    requestAnimationFrame(() => listRef.current?.children[next]?.querySelector<HTMLElement>('.setlist-tune')?.focus())
  }

  const copyLink = async (kind: LinkKind) => {
    const charts = items.map((item) => item.tune.chart)
    try {
      await navigator.clipboard.writeText(kind === 'text' ? setlistText(setlist.name, charts) : kind === 'ireal' ? irealLink(charts, setlist.name) : await setlistShareUrl(setlist.name, charts))
      setLink({ kind, state: 'copied' })
    } catch {
      setLink({ kind, state: 'failed' })
    }
    window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setLink(null), 2200)
  }

  const title = (
    <div className="setlist-title-row">
      <h2 className="setlist-title">{setlist.name}</h2>
      <span className="setlist-progress">{activePos >= 0 ? `${activePos + 1}/${items.length}` : `${items.length}`}</span>
    </div>
  )

  return (
    <>
      <div className="setlist-detail-head">
        {props.onBack && (
          <button type="button" className="library-import" aria-label={t('setlist.backAria')} onClick={props.onBack}>
            {t('setlist.back')}
          </button>
        )}
        {!wide && !renaming && title}
        {!wide && (
          <button type="button" className="library-import setlist-more" aria-expanded={more} aria-label={t('editor.more')} onClick={() => setMore(!more)}>
            •••
          </button>
        )}
        {all && <span className="library-actions">
          <button
            type="button"
            className="library-import"
            onClick={() => {
              setRenameText(setlist.name)
              setRenaming(true)
              setConfirmDelete(false)
            }}
          >
            {t('setlist.rename')}
          </button>
          <button
            type="button"
            className="library-remove"
            onClick={() => {
              setConfirmDelete(true)
              setRenaming(false)
            }}
          >
            {t('common.delete')}
          </button>
        </span>}
      </div>

      {confirmDelete && (
        <div className="setlist-confirm" role="alert">
          <span>{t('setlist.deleteConfirm')}</span>
          <button
            type="button"
            className="chip chip-danger"
            onClick={() => {
              props.onDelete(setlist.id)
              setConfirmDelete(false)
            }}
          >
            {t('common.yes')}
          </button>
          <button type="button" className="chip" onClick={() => setConfirmDelete(false)}>
            {t('common.no')}
          </button>
        </div>
      )}

      {renaming ? (
        <form
          className="setlist-inline-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!renameText.trim()) return
            props.onRename(setlist.id, renameText)
            setRenaming(false)
          }}
        >
          <input
            type="text"
            className="library-search"
            aria-label={t('setlist.renameAria')}
            value={renameText}
            autoFocus
            onChange={(e) => setRenameText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setRenaming(false)
            }}
          />
          <div className="setlist-inline-actions">
            <button type="submit" className="chip chip-primary" disabled={!renameText.trim()}>
              {t('common.save')}
            </button>
            <button type="button" className="chip" onClick={() => setRenaming(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : (
        wide && title
      )}

      <div className="setlist-actions">
        <button type="button" className="chip" aria-pressed={playThrough} onClick={props.onTogglePlayThrough}>
          {t('setlist.playThrough')}
        </button>
        {(all || playThrough) && <button
          type="button"
          className="chip"
          aria-pressed={shuffle}
          disabled={!playThrough}
          title={t('setlist.shuffleTitle')}
          onClick={props.onToggleShuffle}
        >
          {t('setlist.shuffle')}
        </button>}
        {(all || playThrough) && <button
          type="button"
          className="chip"
          aria-pressed={repeat}
          disabled={!playThrough}
          title={t('setlist.repeatTitle')}
          onClick={props.onToggleRepeat}
        >
          {t('setlist.repeat')}
        </button>}
        {all && <button
          type="button"
          className="chip"
          disabled={setlist.tuneIds.includes(selectedId)}
          onClick={() => props.onAddTune(setlist.id, selectedId)}
        >
          {t('setlist.addThisTune')}
        </button>}
        <button type="button" className="chip" onClick={() => setAdding(true)}>
          {t('setlist.addTunes')}
        </button>
      </div>
      {all && <div className="setlist-share">
        {canSend() && (
          <button
            type="button"
            className="panel-text-btn"
            disabled={items.length === 0}
            onClick={() => void setlistShareUrl(setlist.name, items.map((item) => item.tune.chart)).then((url) => send({ title: setlist.name, url }))}
          >
            {t('share.send')}
          </button>
        )}
        {(['openstand', 'ireal', 'text'] as const).map((kind) => (
          <button key={kind} type="button" className="panel-text-btn" disabled={items.length === 0} onClick={() => void copyLink(kind)}>
            {link?.kind !== kind
              ? t(COPY_LABELS[kind])
              : t(link.state === 'failed' ? 'share.copyFailed' : kind === 'text' ? 'setlist.textCopied' : 'share.linkCopied')}
          </button>
        ))}
        <button type="button" className="panel-text-btn" disabled={items.length === 0} onClick={() => downloadIrealFile(items.map((item) => item.tune.chart), setlist.name)}>
          {t('setlist.irealFile')}
        </button>
        <button type="button" className="panel-text-btn" disabled={items.length === 0} onClick={() => props.onPrint(setlist.name, items.map((item) => item.tune))}>
          {t('setlist.print')}
        </button>
        <button type="button" className="panel-text-btn" onClick={() => props.onDuplicate(setlist.id, t('editor.copyTitle', { title: setlist.name }))}>
          {t('setlist.duplicate')}
        </button>
        <select
          className="setlist-sort"
          aria-label={t('setlist.sort')}
          value=""
          disabled={items.length < 2}
          onChange={(e) => props.onSort(setlist.id, e.target.value as SetlistSort)}
        >
          <option value="" disabled>
            {t('setlist.sort')}
          </option>
          {(['title', 'composer', 'style', 'tempo', 'key'] as const).map((by) => (
            <option key={by} value={by}>
              {t(`setlist.sort.${by}`)}
            </option>
          ))}
        </select>
      </div>}

      {adding && (
        <TunePicker name={setlist.name} tunes={props.tunes} taken={setlist.tuneIds} others={props.others} onAdd={(ids) => props.onAddTunes(setlist.id, ids)} onClose={() => setAdding(false)} />
      )}

      {removed && (
        <div className="setlist-confirm" role="status">
          <span>{t('setlist.removed', { title: removed.title })}</span>
          <button
            type="button"
            className="chip"
            onClick={() => {
              props.onRestoreTune(setlist.id, removed.id, removed.index)
              setRemoved(null)
            }}
          >
            {t('common.undo')}
          </button>
        </div>
      )}

      <ul className="library-list" ref={listRef}>
        {items.map((item, pos) => {
          const isActive = activeSetlistId === setlist.id && item.tune.id === selectedId
          const overrideName = styleNames[styleOverrides[item.tune.id]]
          const styleName = overrideName ?? item.tune.chart.sourceStyle ?? getStyle(item.tune.chart.style).name
          return (
            <li
              key={`${item.tune.id}-${item.rawIndex}`}
              className={[
                'setlist-row',
                isActive && 'setlist-row-active',
                dragged === pos && 'setlist-row-dragged',
                dragged !== null && over === pos && over !== dragged && (over > dragged ? 'setlist-row-below' : 'setlist-row-above'),
              ]
                .filter(Boolean)
                .join(' ')}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', item.tune.chart.title)
                setDragged(pos)
              }}
              onDragOver={(e) => {
                if (dragged === null) return
                e.preventDefault()
                setOver(pos)
              }}
              onDrop={(e) => {
                if (dragged === null) return
                e.preventDefault()
                if (dragged !== pos) props.onMoveTune(setlist.id, items[dragged].rawIndex, item.rawIndex)
              }}
              onDragEnd={() => {
                setDragged(null)
                setOver(null)
              }}
            >
              <button
                type="button"
                className="tune setlist-tune"
                aria-current={isActive ? 'true' : undefined}
                onKeyDown={(e) => moveByKey(e, pos)}
                onClick={() => props.onSelectTune(setlist.id, item.tune)}
              >
                <span className="tune-title">
                  <span className="setlist-num">{pos + 1}.</span> {item.tune.chart.title}
                </span>
                <span className="tune-meta">
                  {styleName} · {keyName(item.tune.chart.key, item.tune.chart.minor)}{item.tune.chart.minor ? '−' : ''}
                </span>
              </button>
              <div className="setlist-row-actions">
                <button
                  type="button"
                  className="setlist-move"
                  aria-label={t('setlist.moveUpAria')}
                  disabled={pos === 0}
                  onClick={() => props.onMoveTune(setlist.id, item.rawIndex, items[pos - 1].rawIndex)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="setlist-move"
                  aria-label={t('setlist.moveDownAria')}
                  disabled={pos === items.length - 1}
                  onClick={() => props.onMoveTune(setlist.id, item.rawIndex, items[pos + 1].rawIndex)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="setlist-move setlist-remove"
                  aria-label={t('setlist.removeTuneAria')}
                  onClick={() => {
                    setRemoved({ title: item.tune.chart.title, id: item.tune.id, index: item.rawIndex })
                    props.onRemoveTune(setlist.id, item.rawIndex)
                  }}
                >
                  ×
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {items.length === 0 && (
        <p className="library-more">{t('setlist.detailEmpty')}</p>
      )}
    </>
  )
}
