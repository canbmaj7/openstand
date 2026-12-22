import { useEffect, useRef, useState } from 'react'
import type { TextError } from '../formats/chartText'
import { useT } from '../i18n'
import { type BarChord, type Chart, type ChartBar } from '../music/chart'
import { deleteBar, insertBar, timeAt, updateBar } from '../music/edit'
import { barToInput, parseBarInput } from '../music/notation'
import { STYLES } from '../styles'
import { ChordKeypad } from './ChordKeypad'
import { EditorMarks } from './EditorMarks'
import { EditorText } from './EditorText'
import { loadVersions, type TuneVersion } from '../library/db'
import { EditorTune } from './EditorTune'
import { TIMES } from './times'
import { useMedia } from './useWideLayout'
import './editor.css'

const MODE_KEY = 'openstand:editor-mode'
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

// Title and composer, written on the sheet itself
export function EditorHeader({ chart, onChange }: { chart: Chart; onChange: (c: Chart) => void }) {
  const t = useT()
  return (
    <header className="sheet-head sheet-head-edit">
      <span className="sheet-meta">({STYLES.find((s) => s.id === chart.style)?.name})</span>
      <input
        className="sheet-title sheet-input"
        aria-label={t('editor.title')}
        placeholder={t('editor.title')}
        value={chart.title}
        onChange={(e) => onChange({ ...chart, title: e.target.value })}
      />
      <input
        className="sheet-meta sheet-meta-right sheet-input"
        aria-label={t('editor.composer')}
        placeholder={t('editor.composer')}
        value={chart.composer ?? ''}
        onChange={(e) => onChange({ ...chart, composer: e.target.value || undefined })}
      />
    </header>
  )
}

interface EditorProps {
  chart: Chart
  onChange: (chart: Chart) => void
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
  tuneId?: string // the saved tune being edited
  onSaveCopy: (() => void) | null
  onRegisterUncommitted: (fn: () => boolean) => void
  saveLabel: string
  canDelete: boolean
  onSave: () => void
  onCancel: () => void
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
  tuneId,
  onSaveCopy,
  onRegisterUncommitted,
  saveLabel,
  canDelete,
  onSave,
  onCancel,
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
  const [asText, setAsText] = useState(() => load(MODE_KEY) === 'text')
  const [textErrors, setTextErrors] = useState<TextError[]>([])
  const touch = useMedia('(pointer: coarse)')
  const [keypadKept, setKeypadKept] = useState(() => load(KEYPAD_KEY))
  const keypad = keypadKept ? keypadKept === 'open' : touch
  const inputRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const errorRef = useRef(error)

  useEffect(() => {
    errorRef.current = error
  }, [error])

  useEffect(() => {
    // The text of a whole chart has the browser's own undo
    onRegisterUncommitted(() => asText || errorRef.current !== '')
  }, [onRegisterUncommitted, asText])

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
      if (focusInputOnSelect && !stayInLyrics.current) inputRef.current?.focus({ preventScroll: true })
      stayInLyrics.current = false
      document.querySelector('.bar-selected')?.scrollIntoView({ block: 'nearest' })
    } else {
      if (externalChartChange) {
        setText(barToInput(chart.bars[index].chords, timeAt(chart, index)))
        setError('')
      }
      if (focusTriggered && focusInputOnSelect) inputRef.current?.focus({ preventScroll: true })
    }
  }, [index, chart, focusInputOnSelect, focusTick])

  // Ctrl+S is the Save button; the browser's own would save the web page
  const saveRef = useRef(() => {})
  useEffect(() => {
    saveRef.current = () => {
      if (!textErrors.length) onSave()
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
    const result = parseBarInput(value, time)
    if (result.ok) {
      setError('')
      const nextChords = result.chords
      if (!sameChords(bar.chords, nextChords)) {
        const next = updateBar(chart, index, { chords: nextChords })
        selfChartRef.current = next
        onChange(next)
      }
    } else setError(result.error)
  }

  const go = (to: number) => {
    if (to >= chart.bars.length) {
      onChange(insertBar(chart, chart.bars.length - 1))
      onSelect(chart.bars.length)
    } else onSelect(Math.max(0, to))
  }

  const rangeLabel =
    selectionRange && selectionRange[0] !== selectionRange[1]
      ? t('practice.barRange', { from: selectionRange[0] + 1, to: selectionRange[1] + 1 })
      : t('practice.barSingle', { n: index + 1 })

  return (
    <section className="editor" aria-label={t('editor.aria')}>
      <div className="editor-tools">
        <div className="editor-modes" role="group" aria-label={t('editor.writeAs')}>
          {[false, true].map((mode) => (
            <button
              key={String(mode)}
              type="button"
              aria-pressed={asText === mode}
              onClick={() => {
                setAsText(mode)
                save(MODE_KEY, mode ? 'text' : 'bars')
              }}
            >
              {t(mode ? 'editor.asText' : 'editor.barByBar')}
            </button>
          ))}
        </div>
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
        <button type="button" className="editor-tool" disabled={!canPlay} onClick={onListen} title={t('editor.listenTitle')}>
          {playing ? t('transport.stop') : t('editor.listen')}
        </button>
        <span className="editor-spacer" />
        <button type="button" className="editor-tool" disabled={!canUndo} onClick={onUndo}>
          {t('common.undo')}
        </button>
        <button type="button" className="editor-tool" disabled={!canRedo} onClick={onRedo}>
          {t('common.redo')}
        </button>
      </div>

      {asText ? (
        <>
        <EditorText
          chart={chart}
          selected={index}
          field={textRef}
          noKeyboard={keypad && touch}
          onChange={onChange}
          onSelect={onSelect}
          onErrors={setTextErrors}
        />
        {keypad && <ChordKeypad field={textRef} wholeChart />}
        </>
      ) : (
      <>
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

      {keypad && <ChordKeypad field={inputRef} time={time} onNextBar={() => go(index + 1)} />}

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
      </>
      )}

      <EditorTune
        chart={chart}
        times={TIMES}
        canDelete={canDelete}
        confirmDelete={confirmDelete}
        saveLabel={saveLabel}
        canSave={!textErrors.length}
        changed={canUndo}
        onSaveCopy={onSaveCopy}
        onChange={onChange}
        onApplyTimeChange={applyTimeChange}
        onConfirmDeleteChange={setConfirmDelete}
        onSave={onSave}
        onCancel={onCancel}
        onDelete={onDelete}
      />
    </section>
  )
}
