import { useState } from 'react'
import { StyleOptions } from './StyleOptions'
import { useT } from '../i18n'
import type { Chart, TimeSignature } from '../music/chart'
import { keyPrefersFlats, noteName } from '../music/chords'
import { evenLines, LINE_LENGTHS, lineLength, setGroups, setTime } from '../music/edit'
import { transposeChart } from '../music/transposeChart'
import { GroupingField } from './GroupingField'

const sameTime = (a: TimeSignature, b: TimeSignature) => a[0] === b[0] && a[1] === b[1]

interface EditorTuneProps {
  chart: Chart
  times: TimeSignature[]
  canDelete: boolean
  confirmDelete: boolean
  saveLabel: string
  canSave: boolean
  changed: boolean
  onSaveCopy: (() => void) | null
  onChange: (next: Chart) => void
  onApplyTimeChange: (next: Chart) => void
  onConfirmDeleteChange: (confirm: boolean) => void
  onSave: () => void
  onCancel: () => void
  onDelete: () => void
}

/** Tune-level properties row and save/cancel/delete actions in the chart editor. */
export function EditorTune({
  chart,
  times,
  canDelete,
  confirmDelete,
  saveLabel,
  canSave,
  changed,
  onSaveCopy,
  onChange,
  onApplyTimeChange,
  onConfirmDeleteChange,
  onSave,
  onCancel,
  onDelete,
}: EditorTuneProps) {
  const t = useT()
  const [moveChords, setMoveChords] = useState(true)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const changeKey = (key: number) => onChange(moveChords ? transposeChart(chart, key) : { ...chart, key })
  return (
    <div className="editor-row editor-tune">
      <label className="field">
        <span className="label">{t('transport.key')}</span>
        <span className="field-pair">
          <select className="select" aria-label={t('transport.key')} value={chart.key} onChange={(e) => changeKey(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, pc) => (
              <option key={pc} value={pc}>
                {noteName(pc, keyPrefersFlats(pc))}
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
      <label className="check editor-move-chords" title={t('editor.moveChordsTitle')}>
        <input type="checkbox" checked={moveChords} onChange={(e) => setMoveChords(e.target.checked)} />
        {t('editor.moveChords')}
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
      <GroupingField time={chart.time} groups={chart.groups} onChange={(g) => onChange(setGroups(chart, g))} />
      <label className="field">
        <span className="label">{t('transport.style')}</span>
        <select
          className="select"
          value={chart.style}
          onChange={(e) => onChange({ ...chart, style: e.target.value, sourceStyle: undefined })}
        >
          <StyleOptions />
        </select>
      </label>
      <label className="field">
        <span className="label">{t('transport.tempo')}</span>
        <input
          className="text-input text-input-number"
          type="number"
          min={40}
          max={300}
          value={chart.bpm}
          onChange={(e) => onChange({ ...chart, bpm: Math.max(40, Math.min(300, Number(e.target.value) || 120)) })}
        />
      </label>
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

      <span className="editor-spacer" />
      {canDelete && (
        <button
          type="button"
          className={confirmDelete ? 'chip chip-danger' : 'chip'}
          onClick={() => (confirmDelete ? onDelete() : onConfirmDeleteChange(true))}
          onBlur={() => onConfirmDeleteChange(false)}
        >
          {confirmDelete ? t('editor.deleteTuneConfirm') : t('editor.deleteTune')}
        </button>
      )}
      {onSaveCopy && (
        <button type="button" className="chip" disabled={!canSave} onClick={onSaveCopy}>
          {t('editor.saveCopy')}
        </button>
      )}
      <button
        type="button"
        className={confirmLeave ? 'chip chip-danger' : 'chip'}
        onClick={() => (changed && !confirmLeave ? setConfirmLeave(true) : onCancel())}
        onBlur={() => setConfirmLeave(false)}
      >
        {confirmLeave ? t('editor.discard') : t('common.cancel')}
      </button>
      <button type="button" className="chip chip-primary" disabled={!canSave} onClick={onSave}>
        {saveLabel}
      </button>
    </div>
  )
}
