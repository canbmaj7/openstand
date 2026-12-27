import { sectionLabel } from '../music/sections'
import type { ReactNode } from 'react'
import { useT } from '../i18n'
import type { Chart } from '../music/chart'
import { isPadSound, PADS, type PadSound } from '../engine/pad'
import { parseTrade, TRADES } from '../engine/trade'
import { hasMelody } from '../music/melody'
import { parseHideChords, type HideChords } from '../music/hideChords'
import { KEY_STEPS, newRandomKeySeed, RAMP_INTERVALS, sections, type PracticeSettings } from '../music/practice'
import { INTERVAL_KEYS, KEY_STEP_KEYS } from './practiceLabels'
import type { ModeOption } from './playbackTypes'

export type PracticeGroup = 'band' | 'practice' | 'arrangement' | 'more'

// bpm a step; a shared session may bring another
const TEMPO_STEPS = [2, 5, 10, 15, 20]

interface PlayPanelPracticeProps {
  chart: Chart
  practice: PracticeSettings
  onPracticeChange: (next: PracticeSettings) => void
  onPickLoop: () => void
  hideChords: HideChords
  onHideChords: (mode: HideChords) => void
  mode: ModeOption
  originalMinor?: boolean
  onMode: (mode: ModeOption) => void
  canPlayInTwo: boolean
  bossaGuitar: boolean
  takes?: ReactNode
  group?: PracticeGroup // one group of the rows, for the panel beside the chart; all of them without it
}

export function PlayPanelPractice({
  chart,
  practice,
  onPracticeChange,
  onPickLoop,
  hideChords,
  onHideChords,
  mode,
  originalMinor,
  onMode,
  canPlayInTwo,
  bossaGuitar,
  takes,
  group,
}: PlayPanelPracticeProps) {
  const t = useT()
  const marks = sections(chart)
  const barRange = ([a, b]: [number, number]) =>
    a === b ? t('practice.barSingle', { n: a + 1 }) : t('practice.barRange', { from: a + 1, to: b + 1 })

  const toggle = (label: string, on: boolean, onClick: () => void) => (
    <button type="button" role="switch" className="panel-switch" aria-label={label} aria-checked={on} onClick={onClick}>
      <span className="panel-switch-knob" />
    </button>
  )

  const endless = (
    <label className="prow prow-check">
      <span className="prow-label">{t('practice.endless')}</span>
      {toggle(t('practice.endless'), Boolean(practice.endless), () => onPracticeChange({ ...practice, endless: !practice.endless || undefined }))}
    </label>
  )

  const intro = (
    <label className="prow" title={t('practice.intro.hint')}>
      <span className="prow-label">{t('practice.intro')}</span>
      <select
        className={practice.intro ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.intro')}
        value={practice.intro ?? 'off'}
        onChange={(e) => {
          const bars = Number(e.target.value)
          onPracticeChange({ ...practice, intro: bars === 4 || bars === 8 ? bars : undefined })
        }}
      >
        <option value="off">{t('practice.trade.off')}</option>
        <option value="4">{t('practice.intro.4')}</option>
        <option value="8">{t('practice.intro.8')}</option>
      </select>
    </label>
  )

  const headInTwo = canPlayInTwo && (
    <label className="prow prow-check" title={t('practice.inTwo.hint')}>
      <span className="prow-label">{t('practice.inTwo')}</span>
      {toggle(t('practice.inTwo'), Boolean(practice.headInTwo), () => onPracticeChange({ ...practice, headInTwo: !practice.headInTwo || undefined }))}
    </label>
  )

  const build = (
    <label className="prow prow-check" title={t('practice.build.hint')}>
      <span className="prow-label">{t('practice.build')}</span>
      {toggle(t('practice.build'), Boolean(practice.build), () => onPracticeChange({ ...practice, build: !practice.build }))}
    </label>
  )

  const comping = (
    <label className="prow" title={t('practice.comping.hint')}>
      <span className="prow-label">{t('practice.comping')}</span>
      <select
        className={practice.longChords || practice.comping ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.comping')}
        value={practice.longChords ? 'long' : (practice.comping ?? 'style')}
        onChange={(e) => {
          const v = e.target.value
          onPracticeChange({ ...practice, longChords: v === 'long', comping: v === 'sparse' || v === 'busy' ? v : undefined })
        }}
      >
        <option value="sparse">{t('practice.comping.sparse')}</option>
        <option value="style">{t('practice.comping.style')}</option>
        <option value="busy">{t('practice.comping.busy')}</option>
        <option value="long">{t('practice.comping.long')}</option>
      </select>
    </label>
  )

  const bossa = bossaGuitar && !practice.longChords && !practice.comping && !practice.guideTones && (
    <label className="prow" title={t('practice.bossaGuitar.hint')}>
      <span className="prow-label">{t('practice.bossaGuitar')}</span>
      <select
        className={practice.bossaGuitar ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.bossaGuitar')}
        value={practice.bossaGuitar ?? 'steady'}
        onChange={(e) => onPracticeChange({ ...practice, bossaGuitar: e.target.value === 'free' ? 'free' : undefined })}
      >
        <option value="steady">{t('practice.bossaGuitar.steady')}</option>
        <option value="free">{t('practice.bossaGuitar.free')}</option>
      </select>
    </label>
  )

  const guideTones = (
    <label className="prow prow-check" title={t('practice.guideTones.hint')}>
      <span className="prow-label">{t('practice.guideTones')}</span>
      {toggle(t('practice.guideTones'), Boolean(practice.guideTones), () => onPracticeChange({ ...practice, guideTones: !practice.guideTones || undefined }))}
    </label>
  )

  const pad = (
    <label className="prow" title={t('practice.pad.hint')}>
      <span className="prow-label">{t('mixer.part.pad')}</span>
      <select
        className={practice.pad ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('mixer.part.pad')}
        value={practice.pad ?? 'off'}
        onChange={(e) => onPracticeChange({ ...practice, pad: isPadSound(e.target.value) ? e.target.value : undefined })}
      >
        <option value="off">{t('practice.trade.off')}</option>
        {(Object.keys(PADS) as PadSound[]).map((sound) => (
          <option key={sound} value={sound}>
            {t(`practice.pad.${sound}`)}
          </option>
        ))}
      </select>
    </label>
  )

  const ramp = (
    <div className="prow">
      <span className="prow-label" id="ramp-label">
        {t(practice.ramp < 0 ? 'practice.slowDown' : 'practice.speedUp')}
      </span>
      <div className="prow-controls" role="group" aria-labelledby="ramp-label">
        <button
          type="button"
          className="prow-step"
          aria-label={t('practice.less')}
          disabled={practice.ramp <= -20}
          onClick={() => onPracticeChange({ ...practice, ramp: practice.ramp - 2, ...(practice.ramp === 2 || practice.ramp === 0 ? { rampTop: undefined } : {}) })}
        >
          −
        </button>
        <output className={practice.ramp !== 0 ? 'prow-val prow-val-on' : 'prow-val'}>
          {practice.ramp < 0 ? `−${-practice.ramp}` : `+${practice.ramp}`} {t('practice.bpmUnit')}
        </output>
        <button
          type="button"
          className="prow-step"
          aria-label={t('practice.more')}
          disabled={practice.ramp >= 20}
          onClick={() => onPracticeChange({ ...practice, ramp: practice.ramp + 2, ...(practice.ramp === -2 || practice.ramp === 0 ? { rampTop: undefined } : {}) })}
        >
          +
        </button>
        <select
          className="prow-select"
          aria-label={t('practice.speedUpIntervalAria')}
          disabled={practice.ramp === 0}
          value={practice.rampEvery}
          onChange={(e) => onPracticeChange({ ...practice, rampEvery: Number(e.target.value) })}
        >
          {RAMP_INTERVALS.map((r) => (
            <option key={r.every} value={r.every}>
              {t(INTERVAL_KEYS[r.every])}
            </option>
          ))}
        </select>
      </div>
    </div>
  )

  const rampTop = practice.ramp !== 0 && (
    <label className="prow prow-sub">
      <span className="prow-label">{t(practice.ramp < 0 ? 'practice.rampFloor' : 'practice.rampTop')}</span>
      <input
        key={practice.rampTop ?? 'none'}
        type="number"
        inputMode="numeric"
        className="prow-number"
        aria-label={t(practice.ramp < 0 ? 'practice.rampFloor' : 'practice.rampTop')}
        placeholder={t('practice.rampTop.none')}
        min={40}
        max={360}
        step={5}
        defaultValue={practice.rampTop}
        onBlur={(e) => {
          const top = Math.round(Number(e.target.value))
          const next = top > 0 ? Math.max(40, Math.min(360, top)) : undefined
          if (next !== practice.rampTop) onPracticeChange({ ...practice, rampTop: next })
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )

  const rampBack = practice.ramp !== 0 && (
    <label className="prow prow-check prow-sub">
      <span className="prow-label">{t(practice.ramp < 0 ? 'practice.rampBackUp' : 'practice.rampBack')}</span>
      <button
        type="button"
        role="switch"
        className="panel-switch"
        aria-label={t(practice.ramp < 0 ? 'practice.rampBackUp' : 'practice.rampBack')}
        aria-checked={Boolean(practice.rampBack)}
        onClick={() => onPracticeChange({ ...practice, rampBack: !practice.rampBack })}
      >
        <span className="panel-switch-knob" />
      </button>
    </label>
  )

  const keys = (
    <div className="prow">
      <label className="prow-label" htmlFor="panel-keys">
        {t('practice.keys')}
      </label>
      <div className="prow-controls">
        <select
          id="panel-keys"
          className={practice.keyStep !== 0 || practice.randomKeys ? 'prow-select prow-select-on' : 'prow-select'}
          value={practice.randomKeys ? 'random' : String(practice.keyStep)}
          onChange={(e) => {
            if (e.target.value === 'random') {
              onPracticeChange({ ...practice, keyStep: 0, randomKeys: { seed: newRandomKeySeed() } })
            } else {
              onPracticeChange({ ...practice, keyStep: Number(e.target.value), randomKeys: undefined })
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
          className="prow-select"
          aria-label={t('practice.keyIntervalAria')}
          disabled={practice.keyStep === 0 && !practice.randomKeys}
          value={practice.keyEvery}
          onChange={(e) => onPracticeChange({ ...practice, keyEvery: Number(e.target.value) })}
        >
          {RAMP_INTERVALS.map((r) => (
            <option key={r.every} value={r.every}>
              {t(INTERVAL_KEYS[r.every])}
            </option>
          ))}
        </select>
      </div>
    </div>
  )

  const loop = (
    <>
      <div className="prow">
        <span className="prow-label">{t('practice.loop')}</span>
        <div className="prow-controls">
          {practice.loop ? (
            <>
              <span className="prow-val prow-val-on">{barRange(practice.loop)}</span>
              <button type="button" className="panel-text-btn" onClick={() => onPracticeChange({ ...practice, loop: null })}>
                {t('practice.clear')}
              </button>
            </>
          ) : (
            <span className="prow-val">{t('practice.wholeTune')}</span>
          )}
          <button type="button" className="panel-text-btn" title={t('practice.chooseBarsHint')} onClick={onPickLoop}>
            {t('practice.chooseBars')}
          </button>
        </div>
      </div>
      {marks.length > 1 && (
        <div className="prow-sections">
          {marks.map((s) => {
            const on = practice.loop?.[0] === s.from && practice.loop?.[1] === s.to
            return (
              <button
                key={s.from}
                type="button"
                className="chip"
                aria-pressed={on}
                title={barRange([s.from, s.to])}
                onClick={() => onPracticeChange({ ...practice, loop: on ? null : [s.from, s.to] })}
              >
                {sectionLabel(s.name, t)}
                <span className="chip-meta">{s.from + 1}</span>
              </button>
            )
          })}
        </div>
      )}
    </>
  )

  const trade = (
    <label className="prow" title={t('practice.trade.hint')}>
      <span className="prow-label">{t('practice.trade')}</span>
      <select
        className={practice.trade ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.trade')}
        value={practice.trade ?? 'off'}
        onChange={(e) => onPracticeChange({ ...practice, trade: parseTrade(e.target.value) })}
      >
        <option value="off">{t('practice.trade.off')}</option>
        {TRADES.map((bars) => (
          <option key={bars} value={bars}>
            {t(`practice.trade.${bars}`)}
          </option>
        ))}
      </select>
    </label>
  )

  const tradeWith = practice.trade && (
    <label className="prow prow-sub" title={t('practice.tradeWith.hint')}>
      <span className="prow-label">{t('practice.tradeWith')}</span>
      <select
        className={practice.tradeWith ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.tradeWith')}
        value={practice.tradeWith ?? 'band'}
        onChange={(e) => onPracticeChange({ ...practice, tradeWith: e.target.value === 'drums' ? 'drums' : undefined })}
      >
        <option value="band">{t('practice.tradeWith.band')}</option>
        <option value="drums">{t('practice.tradeWith.drums')}</option>
      </select>
    </label>
  )

  const silent = (
    <label className="prow" title={t('practice.silent.hint')}>
      <span className="prow-label">{t('practice.silent')}</span>
      <select
        className={practice.silent ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.silent')}
        value={practice.silent ?? 'off'}
        onChange={(e) => {
          const bars = Number(e.target.value)
          onPracticeChange({ ...practice, silent: bars === 1 || bars === 2 || bars === 4 ? bars : undefined })
        }}
      >
        <option value="off">{t('practice.trade.off')}</option>
        <option value="1">{t('practice.silent.1')}</option>
        <option value="2">{t('practice.silent.2')}</option>
        <option value="4">{t('practice.silent.4')}</option>
      </select>
    </label>
  )

  const melody = hasMelody(chart) && (
    <label className="prow">
      <span className="prow-label">{t('practice.melody')}</span>
      <select
        className={practice.melody ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.melody')}
        value={practice.melody ?? 'all'}
        onChange={(e) => onPracticeChange({ ...practice, melody: e.target.value === 'head' ? 'head' : undefined })}
      >
        <option value="all">{t('practice.melody.all')}</option>
        <option value="head">{t('practice.melody.head')}</option>
      </select>
    </label>
  )

  const hide = (
    <label className="prow" title={t('practice.hideChords.hint')}>
      <span className="prow-label">{t('practice.hideChords')}</span>
      <select
        className={hideChords !== 'off' ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.hideChords')}
        value={hideChords}
        onChange={(e) => onHideChords(parseHideChords(e.target.value))}
      >
        <option value="off">{t('practice.hideChords.off')}</option>
        <option value="gradual">{t('practice.hideChords.gradual')}</option>
        <option value="all">{t('practice.hideChords.all')}</option>
      </select>
    </label>
  )

  const modeRow = (
    <label className="prow">
      <span className="prow-label">{t('transport.mode')}</span>
      <select
        className={mode !== 'original' ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('transport.mode')}
        value={mode}
        onChange={(e) => onMode(e.target.value as ModeOption)}
      >
        <option value="original">{t('transport.mode.original')}</option>
        <option value="major">{originalMinor ? t('transport.mode.major') : t('transport.mode.majorOriginal')}</option>
        <option value="minor">{originalMinor ? t('transport.mode.minorOriginal') : t('transport.mode.minor')}</option>
      </select>
    </label>
  )

  // The panel beside the chart has less room: one menu each for the tempo and the loop
  const often = (value: number, label: string, onChange: (every: number) => void) => (
    <label className="prow prow-sub">
      <span className="prow-label">{t('practice.often')}</span>
      <select className="prow-select" aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {RAMP_INTERVALS.map((r) => (
          <option key={r.every} value={r.every}>
            {t(INTERVAL_KEYS[r.every])}
          </option>
        ))}
      </select>
    </label>
  )

  const steps = [...new Set([...TEMPO_STEPS, Math.abs(practice.ramp)])].filter((n) => n > 0).sort((a, b) => a - b)
  const rampMenu = (
    <label className="prow">
      <span className="prow-label">{t('practice.changeTempo')}</span>
      <select
        className={practice.ramp !== 0 ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.changeTempo')}
        value={practice.ramp}
        onChange={(e) => {
          const ramp = Number(e.target.value)
          onPracticeChange({ ...practice, ramp, ...(Math.sign(ramp) === Math.sign(practice.ramp) ? {} : { rampTop: undefined }) })
        }}
      >
        <option value={0}>{t('practice.trade.off')}</option>
        {[1, -1].map((way) => (
          <optgroup key={way} label={t(way > 0 ? 'practice.speedUp' : 'practice.slowDown')}>
            {steps.map((n) => (
              <option key={n} value={n * way}>
                {t(way > 0 ? 'practice.speedUp' : 'practice.slowDown')} {way > 0 ? '+' : '−'}
                {n} {t('practice.bpmUnit')}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )

  const keysMenu = (
    <label className="prow">
      <span className="prow-label">{t('practice.changeKey')}</span>
      <select
        className={practice.keyStep !== 0 || practice.randomKeys ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.changeKey')}
        value={practice.randomKeys ? 'random' : String(practice.keyStep)}
        onChange={(e) =>
          onPracticeChange(
            e.target.value === 'random'
              ? { ...practice, keyStep: 0, randomKeys: { seed: newRandomKeySeed() } }
              : { ...practice, keyStep: Number(e.target.value), randomKeys: undefined },
          )
        }
      >
        {KEY_STEPS.map((k) => (
          <option key={k.step} value={String(k.step)}>
            {t(KEY_STEP_KEYS[k.step])}
          </option>
        ))}
      </select>
    </label>
  )

  const loopSection = marks.find((s) => s.from === practice.loop?.[0] && s.to === practice.loop[1])
  const loopMenu = (
    <label className="prow" title={t('practice.chooseBarsHint')}>
      <span className="prow-label">{t('practice.loop')}</span>
      <select
        className={practice.loop ? 'prow-select prow-select-on' : 'prow-select'}
        aria-label={t('practice.loop')}
        value={!practice.loop ? 'all' : loopSection ? String(loopSection.from) : 'bars'}
        onChange={(e) => {
          if (e.target.value === 'pick') return onPickLoop()
          const section = marks.find((s) => String(s.from) === e.target.value)
          onPracticeChange({ ...practice, loop: section ? [section.from, section.to] : null })
        }}
      >
        <option value="all">{t('practice.wholeTune')}</option>
        {practice.loop && !loopSection && <option value="bars">{barRange(practice.loop)}</option>}
        {marks.length > 1 &&
          marks.map((s) => (
            <option key={s.from} value={s.from}>
              {sectionLabel(s.name, t)} ({barRange([s.from, s.to])})
            </option>
          ))}
        <option value="pick">{t('practice.chooseBars')}…</option>
      </select>
    </label>
  )

  if (group === 'band') return comping
  if (group === 'arrangement')
    return (
      <>
        {intro}
        {build}
        {headInTwo}
        {endless}
      </>
    )
  if (group === 'more')
    return (
      <>
        {pad}
        {bossa}
        {modeRow}
        {guideTones}
      </>
    )
  if (group === 'practice')
    return (
      <>
        {rampMenu}
        {practice.ramp !== 0 && often(practice.rampEvery, t('practice.speedUpIntervalAria'), (rampEvery) => onPracticeChange({ ...practice, rampEvery }))}
        {rampTop}
        {rampBack}
        {keysMenu}
        {(practice.keyStep !== 0 || practice.randomKeys) &&
          often(practice.keyEvery, t('practice.keyIntervalAria'), (keyEvery) => onPracticeChange({ ...practice, keyEvery }))}
        {loopMenu}
        {trade}
        {tradeWith}
        {silent}
        {melody}
      </>
    )

  return (
    <div className="panel-practice">
      {endless}
      {intro}
      {headInTwo}
      {build}
      {comping}
      {bossa}
      {guideTones}
      {pad}
      {ramp}
      {rampTop}
      {rampBack}
      {keys}
      {loop}
      {trade}
      {tradeWith}
      {silent}
      {melody}
      {hide}
      {modeRow}
      {takes}
    </div>
  )
}
