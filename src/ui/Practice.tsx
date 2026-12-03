import type { CountInMode, SubMode } from '../engine/timeline'
import { useT, type TranslationKey } from '../i18n'
import type { Chart } from '../music/chart'
import { parseHideChords, type HideChords } from '../music/hideChords'
import { KEY_STEPS, newRandomKeySeed, parseCountIn, RAMP_INTERVALS, sections, type PracticeSettings } from '../music/practice'
import { closestSwingFeel, SWING_FEELS, swingRatioForId, type SwingFeelId } from '../music/swingFeel'
import { Popover } from './Popover'

const KEY_STEP_KEYS: Record<string | number, TranslationKey> = {
  0: 'practice.keyStep.0',
  5: 'practice.keyStep.5',
  7: 'practice.keyStep.7',
  1: 'practice.keyStep.1',
  11: 'practice.keyStep.11',
  2: 'practice.keyStep.2',
  3: 'practice.keyStep.3',
  4: 'practice.keyStep.4',
  random: 'practice.keyStep.random',
}

const INTERVAL_KEYS: Record<number, TranslationKey> = {
  1: 'practice.interval.1',
  2: 'practice.interval.2',
  3: 'practice.interval.3',
  4: 'practice.interval.4',
}

const SWING_FEEL_KEYS: Record<SwingFeelId, TranslationKey> = {
  straight: 'practice.swing.straight',
  light: 'practice.swing.light',
  medium: 'practice.swing.medium',
  heavy: 'practice.swing.heavy',
}

interface PracticeProps {
  chart: Chart
  settings: PracticeSettings
  onChange: (next: PracticeSettings) => void
  onPickLoop: () => void
  hideChords: HideChords
  onHideChords: (mode: HideChords) => void
  swing: number | undefined
  styleSwing: number
  swingDisabled?: boolean
  onSwing: (ratio: number | undefined) => void
}

export function Practice({
  chart,
  settings,
  onChange,
  onPickLoop,
  hideChords,
  onHideChords,
  swing,
  styleSwing,
  swingDisabled,
  onSwing,
}: PracticeProps) {
  const t = useT()
  const barRange = ([a, b]: [number, number]) =>
    a === b ? t('practice.barSingle', { n: a + 1 }) : t('practice.barRange', { from: a + 1, to: b + 1 })
  const sectionLabel = (name: string) =>
    name === 'Intro' ? t('chart.section.intro') : name === 'Verse' ? t('chart.section.verse') : name
  const styleSwingText = styleSwing === 0.5 ? t('practice.swing.straightLower') : `${Math.round(styleSwing * 100)}%`

  const hasSubs = chart.bars.some((b) => b.chords.some((c) => Boolean(c.alt)))
  const active =
    settings.loop !== null ||
    settings.keyStep !== 0 ||
    Boolean(settings.randomKeys) ||
    settings.ramp !== 0 ||
    settings.subs !== 'off' ||
    settings.countIn !== 'auto' ||
    hideChords !== 'off' ||
    (!swingDisabled && swing !== undefined)
  const marks = sections(chart)

  return (
    <Popover
      id="practice"
      className="practice"
      active={active}
      label={
        <>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 6a5 5 0 0 1 9-2M13 10a5 5 0 0 1-9 2" />
            <path d="M12.5 1.5v3h-3M3.5 14.5v-3h3" />
          </svg>
          {t('practice.button')}
        </>
      }
    >
      {(close) => (
        <div className="practice-panel">
          <div className="practice-row">
            <span className="label">{t('practice.loop')}</span>
            <div className="practice-loop">
              {settings.loop ? (
                <>
                  <span className="practice-value">{barRange(settings.loop)}</span>
                  <button className="chip" onClick={() => onChange({ ...settings, loop: null })}>
                    {t('practice.clear')}
                  </button>
                </>
              ) : (
                <span className="practice-value practice-off">{t('practice.wholeTune')}</span>
              )}
              <button
                className="chip"
                onClick={() => {
                  close()
                  onPickLoop()
                }}
              >
                {t('practice.chooseBars')}
              </button>
            </div>
            {marks.length > 1 && (
              <div className="practice-sections">
                {marks.map((s) => {
                  const on = settings.loop?.[0] === s.from && settings.loop?.[1] === s.to
                  return (
                    <button
                      key={s.from}
                      className="chip"
                      aria-pressed={on}
                      title={barRange([s.from, s.to])}
                      onClick={() => onChange({ ...settings, loop: on ? null : [s.from, s.to] })}
                    >
                      {sectionLabel(s.name)}
                      <span className="chip-meta">{s.from + 1}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="practice-row">
            <span className="label" id="keys-label">
              {t('practice.keys')}
            </span>
            <div className="practice-keys">
            <select
              className="select"
              aria-labelledby="keys-label"
              value={settings.randomKeys ? 'random' : String(settings.keyStep)}
              onChange={(e) => {
                if (e.target.value === 'random') {
                  onChange({ ...settings, keyStep: 0, randomKeys: { seed: newRandomKeySeed() } })
                } else {
                  onChange({ ...settings, keyStep: Number(e.target.value), randomKeys: undefined })
                }
              }}
            >
              {KEY_STEPS.map((k) => (
                <option key={k.step} value={String(k.step)}>
                  {t(KEY_STEP_KEYS[k.step])}
                </option>
              ))}
            </select>
            <select
              className="select"
              aria-label={t('practice.keyIntervalAria')}
              disabled={settings.keyStep === 0 && !settings.randomKeys}
              value={settings.keyEvery}
              onChange={(e) => onChange({ ...settings, keyEvery: Number(e.target.value) })}
            >
              {RAMP_INTERVALS.map((r) => (
                <option key={r.every} value={r.every}>
                  {t(INTERVAL_KEYS[r.every])}
                </option>
              ))}
            </select>
            </div>
          </div>

          <div className="practice-row">
            <span className="label" id="ramp-label">
              {t('practice.speedUp')}
            </span>
            <div className="stepper" role="group" aria-labelledby="ramp-label">
              <button aria-label={t('practice.less')} disabled={settings.ramp <= 0} onClick={() => onChange({ ...settings, ramp: settings.ramp - 2 })}>
                −
              </button>
              <output className="stepper-value">+{settings.ramp}</output>
              <button aria-label={t('practice.more')} disabled={settings.ramp >= 20} onClick={() => onChange({ ...settings, ramp: settings.ramp + 2 })}>
                +
              </button>
              <span className="practice-unit">{t('practice.bpmUnit')}</span>
              <select
                className="select"
                aria-label={t('practice.speedUpIntervalAria')}
                disabled={settings.ramp === 0}
                value={settings.rampEvery}
                onChange={(e) => onChange({ ...settings, rampEvery: Number(e.target.value) })}
              >
                {RAMP_INTERVALS.map((r) => (
                  <option key={r.every} value={r.every}>
                    {t(INTERVAL_KEYS[r.every])}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="practice-row">
            <span className="label">{t('practice.subs')}</span>
            <select
              className="select"
              disabled={!hasSubs}
              value={settings.subs}
              onChange={(e) => onChange({ ...settings, subs: e.target.value as SubMode })}
            >
              <option value="off">{t('practice.subs.off')}</option>
              <option value="alternate">{t('practice.subs.alternate')}</option>
              <option value="random">{t('practice.subs.random')}</option>
            </select>
            {!hasSubs && <span className="practice-unit">{t('practice.subs.hint')}</span>}
          </label>

          <label className="practice-row">
            <span className="label">{t('practice.countIn')}</span>
            <select
              className="select"
              value={String(settings.countIn)}
              onChange={(e) => onChange({ ...settings, countIn: parseCountIn(e.target.value) as CountInMode })}
            >
              <option value="auto">{t('practice.countIn.auto')}</option>
              <option value="off">{t('practice.countIn.off')}</option>
              <option value="1">{t('practice.countIn.1')}</option>
              <option value="2">{t('practice.countIn.2')}</option>
            </select>
          </label>

          <label className="practice-row">
            <span className="label">{t('practice.swing')}</span>
            <select
              className="select"
              aria-label={t('practice.swing')}
              disabled={swingDisabled}
              value={swing !== undefined ? closestSwingFeel(swing).id : ''}
              onChange={(e) => onSwing(swingRatioForId(e.target.value))}
            >
              <option value="">{t('practice.swing.styleDefault', { value: styleSwingText })}</option>
              {SWING_FEELS.map((f) => {
                const label = t(SWING_FEEL_KEYS[f.id])
                return (
                  <option key={f.id} value={f.id}>
                    {f.id === 'straight' ? label : t('practice.swing.feelWithRatio', { label, percent: Math.round(f.ratio * 100) })}
                  </option>
                )
              })}
            </select>
          </label>

          <label className="practice-row">
            <span className="label">{t('practice.hideChords')}</span>
            <select
              className="select"
              aria-label={t('practice.hideChords')}
              value={hideChords}
              onChange={(e) => onHideChords(parseHideChords(e.target.value))}
            >
              <option value="off">{t('practice.hideChords.off')}</option>
              <option value="gradual">{t('practice.hideChords.gradual')}</option>
              <option value="all">{t('practice.hideChords.all')}</option>
            </select>
          </label>
        </div>
      )}
    </Popover>
  )
}
