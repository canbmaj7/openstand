import { useState, type RefObject } from 'react'
import { StyleOptions } from './StyleOptions'
import { useT } from '../i18n'
import type { Chart, TimeSignature } from '../music/chart'
import { keyName } from '../music/chords'
import { setGroups, setTime } from '../music/edit'
import { transposeChart } from '../music/transposeChart'
import { getStyle } from '../styles'
import { GroupingField } from './GroupingField'

const sameTime = (a: TimeSignature, b: TimeSignature) => a[0] === b[0] && a[1] === b[1]

interface EditorTuneProps {
  chart: Chart
  times: TimeSignature[]
  isNew: boolean
  titleRef: RefObject<HTMLInputElement | null>
  onTitleDone: () => void // Enter in the title
  onChange: (next: Chart, run?: string) => void
  onApplyTimeChange: (next: Chart) => void
}

/** What the tune is: its title, composer, style, key, meter and tempo. */
export function EditorTune({ chart, times, isNew, titleRef, onTitleDone, onChange, onApplyTimeChange }: EditorTuneProps) {
  const t = useT()
  const [moveChords, setMoveChords] = useState(true)
  const [bpm, setBpm] = useState<string | null>(null) // while it is being typed
  // A new tune goes at the tempo of its style until another is given
  const changeStyle = (id: string) => {
    const usual = isNew && chart.bpm === getStyle(chart.style).tempo.default
    onChange({ ...chart, style: id, sourceStyle: undefined, ...(usual ? { bpm: getStyle(id).tempo.default } : {}) })
  }
  const changeKey = (key: number) => onChange(moveChords ? transposeChart(chart, key) : { ...chart, key })
  return (
    <div className="editor-fields editor-tune">
      <label className="field editor-half">
        <span className="label">{t('editor.title')}</span>
        <input
          ref={titleRef}
          className="text-input"
          value={chart.title}
          placeholder={t('editor.untitled')}
          autoComplete="off"
          onChange={(e) => onChange({ ...chart, title: e.target.value }, 'title')}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            onTitleDone()
          }}
        />
      </label>
      <label className="field editor-half">
        <span className="label">{t('editor.composer')}</span>
        <input className="text-input" value={chart.composer ?? ''} autoComplete="off" onChange={(e) => onChange({ ...chart, composer: e.target.value || undefined }, 'composer')} />
      </label>
      <label className="field editor-third">
        <span className="label">{t('transport.style')}</span>
        <select className="select" value={chart.style} onChange={(e) => changeStyle(e.target.value)}>
          <StyleOptions />
        </select>
      </label>
      <label className="field editor-third">
        <span className="label">{t('transport.key')}</span>
        <span className="field-pair">
          <select className="select" aria-label={t('transport.key')} value={chart.key} onChange={(e) => changeKey(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, pc) => (
              <option key={pc} value={pc}>
                {keyName(pc, chart.minor)}
              </option>
            ))}
          </select>
          <select
            className="select"
            aria-label={t('editor.modeAria')}
            value={chart.minor ? 'minor' : 'major'}
            onChange={(e) => onChange({ ...chart, minor: e.target.value === 'minor' || undefined })}
          >
            <option value="major">{t('editor.mode.major')}</option>
            <option value="minor">{t('editor.mode.minor')}</option>
          </select>
        </span>
      </label>
      <label className="field">
        <span className="label">{t('editor.time')}</span>
        <select
          className="select"
          value={chart.time.join('/')}
          onChange={(e) => {
            const found = times.find((x) => x.join('/') === e.target.value)
            if (found && !sameTime(found, chart.time)) onApplyTimeChange(setTime(chart, found))
          }}
        >
          {times.map((ts) => (
            <option key={ts.join('/')} value={ts.join('/')}>
              {ts.join('/')}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="label">{t('transport.tempo')}</span>
        <input
          className="text-input text-input-number"
          type="number"
          min={40}
          max={300}
          value={bpm ?? chart.bpm}
          onChange={(e) => {
            setBpm(e.target.value)
            const value = Number(e.target.value)
            if (value >= 40 && value <= 300) onChange({ ...chart, bpm: value }, 'bpm')
          }}
          onBlur={() => setBpm(null)}
        />
      </label>
      <GroupingField time={chart.time} groups={chart.groups} onChange={(g) => onChange(setGroups(chart, g))} />
      {!isNew && chart.bars.some((bar) => bar.chords.length > 0) && (
        <label className="check editor-move-chords" title={t('editor.moveChordsTitle')}>
          <input type="checkbox" checked={moveChords} onChange={(e) => setMoveChords(e.target.checked)} />
          {t('editor.moveChords')}
        </label>
      )}
    </div>
  )
}
