import { useEffect, useRef, useState, type RefObject } from 'react'
import { chartToText, textToChart, type TextChart, type TextError } from '../formats/chartText'
import { useT } from '../i18n'
import type { Chart } from '../music/chart'

interface EditorTextProps {
  chart: Chart
  selected: number
  field: RefObject<HTMLTextAreaElement | null>
  noKeyboard: boolean // the chord keypad is up instead
  onChange: (chart: Chart) => void
  onSelect: (index: number) => void
  onErrors: (errors: TextError[]) => void
}

/** The whole chart as text. The sheet above follows every keystroke, and the bar under the cursor is marked on it. */
export function EditorText({ chart, selected, field, noKeyboard, onChange, onSelect, onErrors }: EditorTextProps) {
  const t = useT()
  // The text is read over the chart it was opened from, so lyrics and melody find their bars again
  const [base, setBase] = useState(chart)
  const [text, setText] = useState(() => chartToText(chart))
  const [read, setRead] = useState<TextChart>(() => textToChart(text, chart))
  const [written, setWritten] = useState(chart)
  const cursorBar = useRef(selected)

  // Undo, a new key or another meter changed the bars from outside
  if (chart.bars !== written.bars || chart.time !== written.time || chart.groups !== written.groups) {
    const next = chartToText(chart)
    setBase(chart)
    setWritten(chart)
    setText(next)
    setRead(textToChart(next, chart))
  }

  const { errors, spans } = read
  useEffect(() => onErrors(errors), [errors, onErrors])
  useEffect(() => () => onErrors([]), [onErrors])

  // A bar clicked on the sheet takes the cursor to its text
  useEffect(() => {
    const area: HTMLTextAreaElement | null = field.current
    const span = spans[selected]
    if (!area || !span || cursorBar.current === selected) return
    cursorBar.current = selected
    area.focus({ preventScroll: true })
    area.setSelectionRange(span[1], span[1])
    const line = area.value.slice(0, span[0]).split('\n').length - 1
    area.scrollTo({ top: line * parseFloat(getComputedStyle(area).lineHeight) - area.clientHeight / 2 })
  }, [selected, spans, field])

  return (
    <div className="editor-text">
      <textarea
        ref={field}
        aria-label={t('editorText.aria')}
        aria-invalid={errors.length > 0}
        aria-describedby="editor-text-note"
        value={text}
        rows={7}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        inputMode={noKeyboard ? 'none' : undefined}
        onChange={(e) => {
          const next = textToChart(e.target.value, base)
          setText(e.target.value)
          setRead(next)
          if (next.errors.length) return
          const { groups: _, ...rest } = chart
          const { bars, time, groups } = next.chart
          const changed: Chart = { ...rest, bars, time, ...(groups ? { groups } : {}) }
          setWritten(changed)
          onChange(changed)
        }}
        onSelect={(e) => {
          const at = e.currentTarget.selectionStart
          const bar = spans.findIndex(([, end]) => at <= end)
          const index = bar < 0 ? spans.length - 1 : bar
          if (index < 0 || index === selected) return
          cursorBar.current = index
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
