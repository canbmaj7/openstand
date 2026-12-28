import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { chartToText, textToChart, type TextChart, type TextError } from '../formats/chartText'
import { useT } from '../i18n'
import type { Chart, ChartBar } from '../music/chart'
import { emptyChart } from '../music/edit'

// What was typed for these bars, so that undo brings back the player's own words
const typedFor = new WeakMap<ChartBar[], string>()

// The meter has a field of its own above the text
const withoutMeter = ({ groups, time }: Chart, text: string) => (groups ? text : text.replace(new RegExp(`^((?:\\{ )?(?:\\[[^\\]]*\\] )?)${time.join('/')} `), '$1'))

/** The text of a chart; none for a new tune with nothing in it, where an example stands instead. */
function textOf(chart: Chart): string {
  const typed = typedFor.get(chart.bars)
  if (typed !== undefined) return typed
  const text = chartToText(chart)
  return text === chartToText({ ...chart, bars: emptyChart().bars }) ? '' : withoutMeter(chart, text)
}

const read = (text: string, base: Chart): TextChart => (text.trim() ? textToChart(text, base) : { chart: { ...base, bars: emptyChart().bars }, errors: [], spans: [] })

interface EditorTextProps {
  chart: Chart
  selected: number
  field: RefObject<HTMLTextAreaElement | null>
  noKeyboard: boolean // the chord keypad is up instead
  focusTick: number // counts the bars clicked on the sheet
  takesCursor: boolean // not while the bar is written in its own field
  onUndo: () => void
  onRedo: () => void
  onFocus: () => void
  onChange: (chart: Chart, run: string) => void
  onSelect: (index: number) => void
  onErrors: (errors: TextError[]) => void
}

/** The whole chart as text. The sheet above follows every keystroke, and the bar under the cursor is marked on it. */
export function EditorText({ chart, selected, field, noKeyboard, focusTick, takesCursor, onUndo, onRedo, onFocus, onChange, onSelect, onErrors }: EditorTextProps) {
  const t = useT()
  // The text is read over the chart it was opened from, so lyrics and melody find their bars again
  const [base, setBase] = useState(chart)
  const [text, setText] = useState(() => textOf(chart))
  const [now, setNow] = useState<TextChart>(() => read(text, chart))
  const [written, setWritten] = useState(chart)
  const cursorBar = useRef(selected)
  const lastTick = useRef(focusTick)
  const ownSelect = useRef(false)
  const typing = useRef(false)
  const run = useRef({ n: 0, end: -1, erasing: false })

  // Undo, a new key or another meter changed the bars from outside
  if (chart.bars !== written.bars || chart.time !== written.time || chart.groups !== written.groups) {
    const next = textOf(chart)
    setBase(chart)
    setWritten(chart)
    setText(next)
    setNow(read(next, chart))
  }

  const { errors, spans } = now
  useEffect(() => onErrors(errors), [errors, onErrors])
  useEffect(() => () => onErrors([]), [onErrors])

  // The cursor starts in the first bar; left to the browser it is at the end, and the sheet goes there
  useLayoutEffect(() => {
    const at = now.spans[selected]?.[1]
    if (at !== undefined && !noKeyboard) field.current?.setSelectionRange(at, at)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as it opens
  }, [])

  // A bar clicked on the sheet takes the cursor to its text
  useEffect(() => {
    const area: HTMLTextAreaElement | null = field.current
    const span = spans[selected]
    const clicked = lastTick.current !== focusTick && !ownSelect.current
    lastTick.current = focusTick
    ownSelect.current = false
    if (!area || !takesCursor || (cursorBar.current === selected && !clicked)) return
    cursorBar.current = selected
    if (!span) return area.focus({ preventScroll: true })
    area.focus({ preventScroll: true })
    area.setSelectionRange(span[1], span[1])
    const line = area.value.slice(0, span[0]).split('\n').length - 1
    area.scrollTo({ top: line * parseFloat(getComputedStyle(area).lineHeight) - area.clientHeight / 2 })
  }, [selected, spans, field, focusTick, takesCursor])

  // Text put back by undo leaves the cursor where it changed, not at the end
  const shown = useRef(text)
  useLayoutEffect(() => {
    const area = field.current
    const before = shown.current
    shown.current = text
    if (!area || before === text || document.activeElement !== area || typing.current) {
      typing.current = false
      return
    }
    let same = 0
    while (same < Math.min(before.length, text.length) && before.at(-1 - same) === text.at(-1 - same)) same++
    area.setSelectionRange(text.length - same, text.length - same)
  }, [text, field])

  return (
    <div className="editor-text">
      <textarea
        ref={field}
        aria-label={t('editorText.aria')}
        aria-invalid={errors.length > 0}
        aria-describedby="editor-text-note"
        value={text}
        placeholder={'Dm7 | G7 | Cmaj7 | A7 |\nDm7 | G7 | Cmaj7 |'}
        rows={7}
        onFocus={onFocus}
        onKeyDown={(e) => {
          const key = e.key.toLowerCase()
          // Text that is not in the chart yet has only the browser's own undo
          if (!(e.ctrlKey || e.metaKey) || e.altKey || (key !== 'z' && key !== 'y') || errors.some((error) => !error.kept)) return
          e.preventDefault()
          if (key === 'y' || e.shiftKey) onRedo()
          else onUndo()
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        inputMode={noKeyboard ? 'none' : undefined}
        onChange={(e) => {
          const { value, selectionStart: end } = e.target
          const grown = value.length - text.length
          const start = grown > 0 ? end - grown : end
          const last = run.current
          const erasing = grown <= 0
          const goesOn = erasing === last.erasing && start === last.end - (erasing ? -grown : 0)
          // The letters of a word are one step of undo, with the space or barline after it
          const newWord = !erasing && /[\s|][^\s|]/.test((value[start - 1] ?? ' ') + value.slice(start, end))
          run.current = { n: goesOn && !newWord ? last.n : last.n + 1, end, erasing }
          const next = read(value, base)
          typing.current = value !== text
          setText(value)
          setNow(next)
          if (next.errors.some((error) => !error.kept)) return
          const { groups: _, ...rest } = chart
          const { bars, time, groups } = next.chart
          const changed: Chart = { ...rest, bars, time, ...(groups ? { groups } : {}) }
          typedFor.set(changed.bars, value)
          setWritten(changed)
          onChange(changed, `text ${run.current.n}`)
        }}
        onSelect={(e) => {
          const at = e.currentTarget.selectionStart
          const bar = spans.findIndex(([, end]) => at <= end)
          const index = bar < 0 ? spans.length - 1 : bar
          if (index < 0 || index === selected) return
          cursorBar.current = index
          ownSelect.current = true
          onSelect(index)
        }}
      />
      <div id="editor-text-note" className="editor-text-note" role="status">
        {errors.length > 0 ? (
          <p className="editor-hint-error">
            {errors
              .slice(0, 3)
              .map(({ line, message }) => t('editorText.error', { line, message }))
              .join(' · ')}
          </p>
        ) : (
          <details>
            <summary>{t('editorText.help')}</summary>
            <dl>
              {(
                [
                  ['Dm7 | G7 | Cmaj7 |', 'editorText.help.bars'],
                  ['Dm7 G7 · C / / G7 · C:3 G7:1', 'editorText.help.beats'],
                  ['.  ·  %', 'editorText.help.hold'],
                  ['[A] [Verse 2]  ·  3/4', 'editorText.help.sections'],
                  ['{ … 1. … } 2. …  ·  }3x', 'editorText.help.repeats'],
                  ['||  ·  |]', 'editorText.help.barlines'],
                  ['C7(Gb7)  ·  ~G7  ·  NC', 'editorText.help.chords'],
                  ['segno coda fermata "D.S. al Coda" "softly"', 'editorText.help.marks'],
                ] as const
              ).map(([code, label]) => (
                <div key={label}>
                  <dt>
                    <code>{code}</code>
                  </dt>
                  <dd>{t(label)}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </div>
  )
}
