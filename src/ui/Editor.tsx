import { useEffect, useRef, useState } from 'react'
import type { TextError } from '../formats/chartText'
import { useT } from '../i18n'
import { type BarChord, type Chart, type ChartBar } from '../music/chart'
import { deleteBar, evenLines, insertBar, LINE_LENGTHS, lineLength, timeAt, updateBar } from '../music/edit'
import { barToInput, parseBarInput } from '../music/notation'
import { FORMS, newChart } from '../music/forms'
import { ChordKeypad } from './ChordKeypad'
import { EditorMarks } from './EditorMarks'
import { EditorText } from './EditorText'
import { Modal } from './Modal'
import { loadVersions, type TuneVersion } from '../library/db'
import { EditorTune } from './EditorTune'
import { TIMES } from './times'
import { useMedia } from './useWideLayout'
import './editor.css'

const MORE_KEY = 'openstand:editor-more'
const KEYPAD_KEY = 'openstand:chord-keypad'

function load(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage may be disabled in private browsing
  }
}

function sameChords(a: BarChord[], b: BarChord[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (c, i) =>
        c.symbol === b[i].symbol &&
        c.alt === b[i].alt &&
        Boolean(c.small) === Boolean(b[i].small) &&
        Math.abs(c.beats - b[i].beats) < 1e-9,
    )
  )
}

interface EditorProps {
  chart: Chart
  onChange: (chart: Chart, run?: string) => void // changes of the same run are one step of undo
  selected: number
  selectionRange: [number, number] | null
  focusInputOnSelect: boolean
  focusTick: number
  onSelect: (index: number) => void
  canUndo: boolean
  canRedo: boolean
  canPaste: boolean
  onUndo: () => void
  onRedo: () => void
  onCopyBars: () => void
  onPasteBars: () => void
  onInsertCopied: () => void
  playing: boolean
  canPlay: boolean
  onListen: () => void
  isNew: boolean // written from nothing, not a change to a tune
  onImport: () => void
  tuneId?: string // the saved tune being edited
  onSaveCopy: (() => void) | null
  onRegisterUncommitted: (fn: () => boolean) => void
  saveLabel: string
  canDelete: boolean
  onSave: () => void
  changed: boolean // there is something to lose
  onDiscard: () => void
  onKeepDraft: () => void
  earlier: { title: string; onOpen: () => void } | null // a draft left unfinished
  onDelete: () => void
}

export function Editor({
  chart,
  onChange,
  selected,
  selectionRange,
  focusInputOnSelect,
  focusTick,
  onSelect,
  canUndo,
  canRedo,
  canPaste,
  onUndo,
  onRedo,
  onCopyBars,
  onPasteBars,
  onInsertCopied,
  playing,
  canPlay,
  onListen,
  isNew,
  onImport,
  tuneId,
  onSaveCopy,
  onRegisterUncommitted,
  saveLabel,
  canDelete,
  onSave,
  changed,
  onDiscard,
  onKeepDraft,
  earlier,
  onDelete,
}: EditorProps) {
  const t = useT()
  const index = Math.min(selected, chart.bars.length - 1)
  const bar = chart.bars[index]
  const time = timeAt(chart, index)
  const [text, setText] = useState(() => barToInput(bar.chords, time))
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [onlyThisBar, setOnlyThisBar] = useState(true)
  const [unread, setUnread] = useState(false) // the error is about a chord that is kept as it was typed
  const [writing, setWriting] = useState<'text' | 'bar'>('text') // where the keypad types
  const [more, setMore] = useState(() => load(MORE_KEY) === 'open')
  const [textErrors, setTextErrors] = useState<TextError[]>([])
  const touch = useMedia('(pointer: coarse)')
  const narrow = useMedia('(max-width: 600px)')
  const [keypadKept, setKeypadKept] = useState(() => load(KEYPAD_KEY))
  const keypad = keypadKept !== 'closed'
  const [leaving, setLeaving] = useState(false)
  const [form, setForm] = useState(FORMS[0].id)
  const titleRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const errorRef = useRef(error)

  useEffect(() => {
    errorRef.current = error
  }, [error])

  useEffect(() => {
    onRegisterUncommitted(() => errorRef.current !== '')
  }, [onRegisterUncommitted])
  const inBar = writing === 'bar' && more

  // A newly selected bar or external edit (undo/redo/paste/clear) updates the chord box
  const shownBar = useRef(-1)
  const selfChartRef = useRef<Chart | null>(null)
  const lastFocusTick = useRef(0)
  // Moving bar to bar from the Lyrics field keeps typing there instead of jumping to the chords
  const stayInLyrics = useRef(false)
  useEffect(() => {
    const barChanged = shownBar.current !== index
    const externalChartChange = selfChartRef.current !== chart
    const focusTriggered = lastFocusTick.current !== focusTick
    selfChartRef.current = chart
    lastFocusTick.current = focusTick
    if (barChanged) {
      shownBar.current = index
      setText(barToInput(chart.bars[index].chords, timeAt(chart, index)))
      setError('')
      if (focusInputOnSelect && inBar && !stayInLyrics.current) inputRef.current?.focus({ preventScroll: true })
      stayInLyrics.current = false
      document.querySelector('.bar-selected')?.scrollIntoView({ block: 'nearest' })
    } else {
      if (externalChartChange) {
        setText(barToInput(chart.bars[index].chords, timeAt(chart, index)))
        setError('')
      }
      if (focusTriggered && focusInputOnSelect && inBar) inputRef.current?.focus({ preventScroll: true })
    }
  }, [index, chart, focusInputOnSelect, focusTick, inBar])

  // A new tune begins with its name; on a touch screen that would bring the keyboard up over everything
  useEffect(() => {
    if (!touch) (isNew ? titleRef : textRef).current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as it opens
  }, [])

  // Ctrl+S is the Save button; the browser's own would save the web page
  // A chord no one can read is kept and shown in red; anything else is not in the chart yet, and would be lost
  const blocked = textErrors.some((e) => !e.kept) || (error !== '' && !unread)
  const saveRef = useRef(() => {})
  useEffect(() => {
    saveRef.current = () => {
      if (!blocked) onSave()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 's') return
      e.preventDefault()
      if (!e.repeat) saveRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const [versions, setVersions] = useState<TuneVersion[]>([])
  useEffect(() => {
    if (!tuneId) return
    let live = true
    void loadVersions(tuneId).then((found) => live && setVersions(found))
    return () => {
      live = false
    }
  }, [tuneId])

  const patch = (p: Partial<ChartBar>) => onChange(updateBar(chart, index, p))

  const applyTimeChange = (next: Chart) => {
    onChange(next)
    setText(barToInput(next.bars[index].chords, timeAt(next, index)))
    setError('')
  }

  const typeChords = (value: string) => {
    // % writes out the bar before
    if (value.trim() === '%' && index > 0) value = barToInput(chart.bars[index - 1].chords, time)
    setText(value)
    const result = parseBarInput(value, time, true)
    if (result.ok) {
      setUnread(Boolean(result.unread))
      setError(result.unread ? `Can't read "${result.unread[0]}"` : '')
      const nextChords = result.chords
      if (!sameChords(bar.chords, nextChords)) {
        const next = updateBar(chart, index, { chords: nextChords })
        selfChartRef.current = next
        onChange(next)
      }
    } else {
      setUnread(false)
      setError(result.error)
    }
  }

  const go = (to: number) => {
    if (to >= chart.bars.length) {
      onChange(insertBar(chart, chart.bars.length - 1))
      onSelect(chart.bars.length)
    } else onSelect(Math.max(0, to))
  }

  const startFrom = (id: string) => {
    setForm(id)
    const { bars, minor, time: meter } = newChart({ ...chart, minor: Boolean(chart.minor), form: id })
    const { groups: _, ...rest } = chart
    onChange({ ...rest, bars, minor, time: meter, ...(chart.groups && meter.join() === chart.time.join() ? { groups: chart.groups } : {}) })
    onSelect(0)
  }

  const rangeLabel =
    selectionRange && selectionRange[0] !== selectionRange[1]
      ? t('practice.barRange', { from: selectionRange[0] + 1, to: selectionRange[1] + 1 })
      : t('practice.barSingle', { n: index + 1 })

  return (
    <section className="editor" aria-label={t('editor.aria')}>
      <header className="editor-head">
        <button
          type="button"
          className="button"
          onClick={() => (changed ? setLeaving(true) : onDiscard())}
        >
          {t('common.cancel')}
        </button>
        <h2>{isNew ? t('newTune.title') : t('editor.editing')}</h2>
        <span className="editor-spacer" />
        <button type="button" className="icon-button" aria-label={t('common.undo')} title={t('common.undo')} disabled={!canUndo} onClick={onUndo}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 7H15a5 5 0 0 1 0 10H8M9 7l3.5-3.5M9 7l3.5 3.5" />
          </svg>
        </button>
        <button type="button" className="icon-button" aria-label={t('common.redo')} title={t('common.redo')} disabled={!canRedo} onClick={onRedo}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 7H9a5 5 0 0 0 0 10h7M15 7l-3.5-3.5M15 7l-3.5 3.5" />
          </svg>
        </button>
        <button type="button" className="button" disabled={!canPlay} onClick={onListen} title={t('editor.listenTitle')}>
          {playing ? t('transport.stop') : t('editor.listen')}
        </button>
        <button type="button" className="button button-primary" disabled={blocked} onClick={onSave} aria-label={saveLabel}>
          {narrow ? t('common.save') : saveLabel}
        </button>
      </header>

      {earlier && !changed && (
        <p className="editor-earlier">
          <span>{t('editor.earlier', { title: earlier.title })}</span>
          <button type="button" className="chip" onClick={earlier.onOpen}>
            {t('editor.continue')}
          </button>
        </p>
      )}

      <details className="editor-part" open={isNew || !touch || undefined}>
        <summary>{t('editor.partTune')}</summary>
        <EditorTune chart={chart} times={TIMES} isNew={isNew} titleRef={titleRef} onTitleDone={() => textRef.current?.focus()} onChange={onChange} onApplyTimeChange={applyTimeChange} />
      </details>

      <div className="editor-tools">
        <h3>{t('editor.partChords')}</h3>
        <span className="editor-spacer" />
        <button
          type="button"
          className="editor-tool"
          aria-pressed={keypad}
          onClick={() => {
            setKeypadKept(keypad ? 'closed' : 'open')
            save(KEYPAD_KEY, keypad ? 'closed' : 'open')
          }}
        >
          {t('editor.keypad')}
        </button>
      </div>

      {keypad && <ChordKeypad field={inBar ? inputRef : textRef} chart={chart} {...(inBar ? { time, onNextBar: () => go(index + 1) } : { wholeChart: true })} />}
      <EditorText
        chart={chart}
        selected={index}
        field={textRef}
        noKeyboard={keypad && touch}
        focusTick={focusTick}
        takesCursor={!inBar && focusInputOnSelect}
        onUndo={onUndo}
        onRedo={onRedo}
        onFocus={() => setWriting('text')}
        onChange={onChange}
        onSelect={onSelect}
        onErrors={setTextErrors}
      />

      <details
        className="editor-more"
        open={more}
        onToggle={(e) => {
          const { open } = e.currentTarget
          setMore(open)
          save(MORE_KEY, open ? 'open' : 'closed')
        }}
      >
        <summary>{t('editor.more')}</summary>
        {isNew && (
          <div className="editor-forms" role="group" aria-labelledby="editor-forms">
            <span id="editor-forms" className="label">
              {t('newTune.startFrom')}
            </span>
            {FORMS.map((f) => (
              <button key={f.id} type="button" className="chip" aria-pressed={form === f.id} onClick={() => startFrom(f.id)}>
                {t(f.label)}
              </button>
            ))}
            <button type="button" className="library-link" onClick={onImport}>
              {t('newTune.import')}
            </button>
          </div>
        )}
        <h3>{t('editor.barByBar')}</h3>
      <div className="editor-row">
        <div className="editor-nav">
          <button type="button" className="icon-button" aria-label={t('editor.prevBarAria')} disabled={index === 0} onClick={() => go(index - 1)}>
            ‹
          </button>
          <span className="editor-barno">
            {rangeLabel}
            <span className="editor-of">/{chart.bars.length}</span>
          </span>
          <button type="button" className="icon-button" aria-label={t('editor.nextBarAria')} onClick={() => go(index + 1)}>
            ›
          </button>
        </div>
        <div className="editor-chords">
          <input
            ref={inputRef}
            data-editor-chord-input="true"
            className={error ? 'editor-input editor-input-error' : 'editor-input'}
            aria-label={t('editor.chordsInBarAria', { n: index + 1 })}
            aria-invalid={!!error}
            aria-describedby="editor-hint"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="next"
            inputMode={keypad && touch ? 'none' : undefined}
            placeholder="Dm7 G7"
            value={text}
            onFocus={() => setWriting('bar')}
            onChange={(e) => typeChords(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              go(e.shiftKey ? index - 1 : index + 1)
            }}
          />
          <span id="editor-hint" className={error ? 'editor-hint editor-hint-error' : 'editor-hint'}>
            {error || t('editor.chordHint')}
          </span>
        </div>
        <div className="editor-buttons">
          <button
            type="button"
            className="chip"
            onClick={() => {
              onChange(insertBar(chart, index))
              onSelect(index + 1)
            }}
          >
            {t('editor.insertBar')}
          </button>
          <button
            type="button"
            className="chip"
            disabled={chart.bars.length <= 1}
            onClick={() => {
              onChange(deleteBar(chart, index))
              onSelect(Math.max(0, Math.min(index, chart.bars.length - 2)))
              shownBar.current = -1
            }}
          >
            {t('editor.deleteBar')}
          </button>
          <button type="button" className="chip" aria-label={t('editor.copyBars')} onClick={onCopyBars}>
            {t('editor.copyBars')}
          </button>
          <button type="button" className="chip" aria-label={t('editor.pasteBars')} disabled={!canPaste} onClick={onPasteBars}>
            {t('editor.pasteBars')}
          </button>
          {canPaste && (
            <button type="button" className="chip" onClick={onInsertCopied}>
              {t('editor.insertCopied')}
            </button>
          )}
        </div>
      </div>

      <EditorMarks
        chart={chart}
        index={index}
        bar={bar}
        times={TIMES}
        onlyThisBar={onlyThisBar}
        onOnlyThisBarChange={setOnlyThisBar}
        onPatch={patch}
        onApplyTimeChange={applyTimeChange}
        onLyricsStep={(dir) => {
          if (dir < 0 && index === 0) return
          stayInLyrics.current = true
          go(index + dir)
        }}
      />
        <div className="editor-lines">
          <label className="field" title={t('editor.lineLengthTitle')}>
            <span className="label">{t('editor.lineLength')}</span>
            <select className="select" value={lineLength(chart) ?? ''} onChange={(e) => onChange(evenLines(chart, Number(e.target.value)))}>
              <option value="" disabled>
                {t('editor.lineLength.mixed')}
              </option>
              {LINE_LENGTHS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        {versions.length > 0 && (
          <select
            className="editor-versions"
            aria-label={t('editor.versions')}
            value=""
            onChange={(e) => {
              const version = versions.find((v) => v.id === e.target.value)
              if (version) onChange(version.chart)
            }}
          >
            <option value="" disabled>
              {t('editor.versions')}
            </option>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {t('editor.versionBefore', { date: new Date(v.savedAt).toLocaleString(document.documentElement.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' }) })}
              </option>
            ))}
          </select>
        )}
        </div>
      </details>

      {(onSaveCopy || canDelete) && (
        <div className="editor-foot">
          {onSaveCopy && (
            <button type="button" className="chip" disabled={blocked} onClick={onSaveCopy}>
              {t('editor.saveCopy')}
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className={confirmDelete ? 'chip chip-danger' : 'chip'}
              onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
              onBlur={() => setConfirmDelete(false)}
            >
              {confirmDelete ? t('editor.deleteTuneConfirm') : t('editor.deleteTune')}
            </button>
          )}
        </div>
      )}

      {leaving && (
        <Modal title={t('editor.leaveTitle')} className="editor-leave" onClose={() => setLeaving(false)}>
          <p>{t('editor.leaveText')}</p>
          <div className="editor-leave-buttons">
            <button type="button" className="button editor-discard" onClick={onDiscard}>
              {t('editor.discard')}
            </button>
            <span className="editor-spacer" />
            <button type="button" className="button" onClick={() => setLeaving(false)}>
              {t('editor.goOn')}
            </button>
            <button type="button" className="button button-primary" onClick={onKeepDraft}>
              {t('editor.keepDraft')}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
