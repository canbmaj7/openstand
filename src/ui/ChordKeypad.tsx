import { useState, type RefObject } from 'react'
import { useT, type TranslationKey } from '../i18n'
import type { Chart, TimeSignature } from '../music/chart'
import { chordsOfKey, chordsOfTune } from '../music/quickChords'
import { changeLength, toggleSmall, type FieldEdit } from '../music/chordField'

const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const QUALITIES = ['maj7', 'm7', '7', 'ø7', 'dim7', '6', 'm6', 'm', '9', '13']
const MORE_QUALITIES = ['7b9', '7#9', '7#11', '7alt', '7sus', 'sus', 'maj9', 'm9', 'm11', 'maj7#11', 'mmaj7', '69', '+', 'add9']
const MARKS: { text: string; label: TranslationKey }[] = [
  { text: '||', label: 'editor.doubleBarline' },
  { text: '{', label: 'editor.repeatFromHere' },
  { text: '}', label: 'editor.repeatBack' },
  { text: '1.', label: 'keypad.firstEnding' },
  { text: '2.', label: 'keypad.secondEnding' },
  { text: '[A]', label: 'editor.section' },
  { text: '[B]', label: 'editor.section' },
  { text: '[C]', label: 'editor.section' },
]
const MORE_MARKS: typeof MARKS = [
  { text: '|]', label: 'editor.finalBarline' },
  { text: '[Intro]', label: 'chart.section.intro' },
  { text: '[Verse]', label: 'chart.section.verse' },
  { text: '[Chorus]', label: 'chart.section.chorus' },
  { text: '[Bridge]', label: 'chart.section.bridge' },
  { text: '[Outro]', label: 'chart.section.outro' },
  { text: '3/4', label: 'editor.time' },
  { text: '4/4', label: 'editor.time' },
  { text: 'segno', label: 'chart.segnoAria' },
  { text: 'coda', label: 'chart.codaAria' },
  { text: '"D.C. al Coda"', label: 'editor.jump' },
  { text: '"D.S. al Coda"', label: 'editor.jump' },
  { text: '"Fine"', label: 'editor.jump' },
]

const ONE_EACH_KEY = 'openstand:one-chord-a-bar'

function loadOneEach(): boolean {
  try {
    return localStorage.getItem(ONE_EACH_KEY) !== 'off'
  } catch {
    return true
  }
}

function saveOneEach(on: boolean): void {
  try {
    localStorage.setItem(ONE_EACH_KEY, on ? 'on' : 'off')
  } catch {
    // Storage may be disabled in private browsing
  }
}

type Field = HTMLInputElement | HTMLTextAreaElement

// Goes through the browser's own typing, so Ctrl+Z takes it back like a typed letter
function type(field: Field, text: string) {
  field.focus({ preventScroll: true })
  if (document.execCommand(text ? 'insertText' : 'delete', false, text)) return
  const from = text || field.selectionStart !== field.selectionEnd ? field.selectionStart! : Math.max(0, field.selectionStart! - 1)
  field.setRangeText(text, from, field.selectionEnd!, 'end')
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

interface ChordKeypadProps {
  field: RefObject<Field | null>
  wholeChart?: boolean // writing the whole chart as text: barlines, sections and jumps as well
  time?: TimeSignature // of the bar being written; chords can then be made longer and shorter
  onNextBar?: () => void
  chart: Chart
}

/** Chords by tapping, for a tablet or phone: the root, then what kind of chord it is. */
export function ChordKeypad({ field, wholeChart, time, onNextBar, chart }: ChordKeypadProps) {
  const t = useT()
  const [oneEach, setOneEach] = useState(loadOneEach)
  const [all, setAll] = useState(false)
  const before = () => field.current?.value.slice(0, field.current.selectionStart ?? undefined) ?? ''
  const put = (text: string) => field.current && type(field.current, text)
  const word = (text: string) => put((/(^|\s)$/.test(before()) ? '' : ' ') + text)
  // A chord of its own bar: the barline comes with it, unless there is one already
  const ownBar = (chord: string) => {
    const el = field.current
    if (!el) return
    const at = el.selectionStart ?? el.value.length
    const inBar = el.value.slice(0, at).split(/[|\n{}]/).pop()!.replace(/\[[^\]]*\]|\d+\/\d+|\d\./g, '').trim()
    const next = /^ *(\|[|\]]?|\})/.exec(el.value.slice(at))
    if (next && !inBar) {
      word(chord)
      const after = el.selectionStart! + next[0].length
      el.setSelectionRange(after, after)
    } else word(`${inBar ? '| ' : ''}${chord} ${next ? '' : '| '}`)
  }
  const root = (text: string) => put((/(^|[\s/(~])$/.test(before()) ? '' : ' ') + text)

  const edit = (change: (text: string, caret: number) => FieldEdit | null) => {
    const el = field.current
    const next = el && change(el.value, el.selectionStart ?? el.value.length)
    if (!el || !next) return
    el.setSelectionRange(next.from, next.to)
    type(el, next.text)
    el.setSelectionRange(next.caret, next.caret)
  }
  // An opened bracket is closed by the same key
  const bracket = () => put(/\([^()\s]*$/.test(before()) ? ')' : '(')

  const key = (text: string, onTap: () => void, label?: string, className = '') => (
    <button key={text} type="button" className={`keypad-key ${className}`} aria-label={label} title={label} onPointerDown={(e) => e.preventDefault()} onClick={onTap}>
      {text}
    </button>
  )

  const quick = (label: string, chords: string[]) =>
    chords.length > 0 && (
      <div className="keypad-row" role="group" aria-label={label}>
        <span className="label keypad-label">{label}</span>
        {chords.map((chord) => (
          <button
            key={chord}
            type="button"
            className="keypad-key keypad-chord"
            aria-label={t('keypad.write', { chord })}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              if (oneEach && wholeChart) ownBar(chord)
              else word(chord)
              if (onNextBar && oneEach) onNextBar()
            }}
          >
            {chord}
          </button>
        ))}
      </div>
    )

  return (
    <div className="keypad" role="group" aria-label={t('keypad.aria')}>
      <div className="keypad-quick">
        {quick(t('keypad.ofKey'), chordsOfKey(chart))}
        {quick(t('keypad.ofTune'), chordsOfTune(chart))}
        {(onNextBar || wholeChart) && (
          <label className="check" title={t('keypad.oneEachTitle')}>
            <input
              type="checkbox"
              checked={oneEach}
              onChange={(e) => {
                setOneEach(e.target.checked)
                saveOneEach(e.target.checked)
              }}
            />
            {t('keypad.oneEach')}
          </label>
        )}
      </div>
      <div className="keypad-roots">
        {ROOTS.map((r) => key(r, () => root(r), undefined, 'keypad-root'))}
        {key('♭', () => put('b'), t('keypad.flat'), 'keypad-root')}
        {key('♯', () => put('#'), t('keypad.sharp'), 'keypad-root')}
        {key('⌫', () => put(''), t('keypad.erase'), 'keypad-root')}
        {wholeChart && key('|', () => word('| '), t('editor.barline'), 'keypad-root keypad-next')}
        {wholeChart && key('↵', () => put('\n'), t('editor.newLine'), 'keypad-root keypad-next')}
      </div>
      <div className="keypad-row">{QUALITIES.map((q) => key(q, () => put(q)))}</div>
      <div className="keypad-row">
        {key('/', () => put('/'), t('keypad.bass'))}
        {key('( )', bracket, t('keypad.alternate'))}
        {key(t('keypad.small'), () => edit(toggleSmall), t('keypad.smallTitle'))}
        {time && (
          <>
            {key(t('keypad.shorter'), () => edit((text, caret) => changeLength(text, caret, -1, time)), t('keypad.shorterTitle'))}
            {key(t('keypad.longer'), () => edit((text, caret) => changeLength(text, caret, 1, time)), t('keypad.longerTitle'))}
          </>
        )}
        {key('NC', () => word('NC'), t('keypad.noChord'))}
        {key('%', () => word('%'), t('keypad.repeatBar'))}
        {wholeChart && MARKS.map(({ text, label }) => key(text, () => word(text), t(label)))}
        <button type="button" className="keypad-key" aria-label={t('keypad.more')} title={t('keypad.more')} aria-expanded={all} onPointerDown={(e) => e.preventDefault()} onClick={() => setAll(!all)}>
          {all ? '−' : '…'}
        </button>
        {onNextBar && key(t('keypad.next'), onNextBar, undefined, 'keypad-next')}
      </div>
      {all && (
        <div className="keypad-row">
          {MORE_QUALITIES.map((q) => key(q, () => put(q)))}
          {wholeChart && MORE_MARKS.map(({ text, label }) => key(text, () => word(text), t(label)))}
        </div>
      )}
    </div>
  )
}
