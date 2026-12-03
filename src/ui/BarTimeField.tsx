import { useT } from '../i18n'
import type { Chart, TimeSignature } from '../music/chart'
import { groupsAt, setBarGroups, setBarTime, timeAt } from '../music/edit'
import { GroupingField } from './GroupingField'

const sameTime = (a: TimeSignature, b: TimeSignature) => a[0] === b[0] && a[1] === b[1]

interface BarTimeFieldProps {
  chart: Chart
  index: number
  times: TimeSignature[]
  onlyThisBar: boolean
  onOnlyThisBarChange: (checked: boolean) => void
  onApply: (next: Chart) => void
}

/** Time signature selector and single-bar toggle for the currently selected bar in the editor. */
export function BarTimeField({ chart, index, times, onlyThisBar, onOnlyThisBarChange, onApply }: BarTimeFieldProps) {
  const t = useT()
  const bar = chart.bars[index]
  const current = timeAt(chart, index)
  const currentGroups = groupsAt(chart, index)
  const currentKey = current.join('/')
  const value = index === 0 ? currentKey : bar.time ? bar.time.join('/') : ''
  const options =
    (index === 0 || bar.time) && !times.some((ts) => sameTime(ts, current)) ? [...times, current] : times

  return (
    <>
      <label className="field">
        <span className="label">{t('editor.barTime', { time: currentKey })}</span>
        <select
          className="select"
          aria-label={t('editor.barTimeAria')}
          value={value}
          onChange={(e) => {
            const v = e.target.value
            if (v === '') {
              if (index === 0) return
              onApply(setBarTime(chart, index, null, onlyThisBar))
              return
            }
            const found = options.find((ts) => ts.join('/') === v)
            if (found) onApply(setBarTime(chart, index, found, onlyThisBar))
          }}
        >
          <option value="" disabled={index === 0}>
            —
          </option>
          {options.map((ts) => (
            <option key={ts.join('/')} value={ts.join('/')}>
              {ts.join('/')}
            </option>
          ))}
        </select>
      </label>
      <GroupingField
        time={current}
        groups={currentGroups}
        ariaLabel={t('editor.barGroupingAria')}
        onChange={(next) => onApply(setBarGroups(chart, index, next, onlyThisBar))}
      />
      <label className="check">
        <input type="checkbox" checked={onlyThisBar} onChange={(e) => onOnlyThisBarChange(e.target.checked)} />
        {t('editor.onlyThisBar')}
      </label>
    </>
  )
}
