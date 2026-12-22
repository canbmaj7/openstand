import { type CSSProperties, type ReactNode } from 'react'
import type { Part } from '../engine/arrange'
import type { BarLength } from '../engine/timeline'
import { hasMelody } from '../music/melody'
import { useT } from '../i18n'
import type { Chart } from '../music/chart'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { HideChords } from '../music/hideChords'
import type { InstrumentId } from '../music/instrument'
import type { PracticeSettings } from '../music/practice'
import { STYLES } from '../styles'
import { BarLengthControl } from './BarLengthControl'
import { PlayPanelMixer } from './PlayPanelMixer'
import { PlayPanelPractice } from './PlayPanelPractice'
import type { ModeOption, Readiness } from './playbackTypes'
import './playPanel.css'

export interface PlayPanelProps {
  readiness: Readiness
  playing: boolean
  onToggle: () => void
  position: string
  progress: number
  chorusNum?: number
  chorusText: string // which chorus is playing, and whether it is the last
  onLastChorus?: () => void // while the band plays on until stopped
  canPlayInTwo: boolean // the style's bass walks, so it can start in two
  barNum?: number
  yourTurn?: boolean // trading: the band has dropped out for the player
  setlistStatus?: string | null
  notice?: string | null
  styleId: string
  extraStyles?: { id: string; name: string }[]
  onStyle: (id: string) => void
  keyPc: number
  onKey: (pc: number) => void
  onTransposeStep: (delta: number) => void
  mode: ModeOption
  originalMinor?: boolean
  onMode: (mode: ModeOption) => void
  instrument: InstrumentId
  bpm: number
  bpmRange: [number, number]
  onBpm: (bpm: number) => void
  onTapTempo: () => void
  choruses: number
  maxChoruses: number
  onChoruses: (n: number) => void
  hasTuneSettings?: boolean
  onResetTune?: () => void
  barLength: BarLength
  onBarLength: (next: BarLength) => void
  mixer: {
    labels: Record<Part, string>
    volumes: Record<Part, number>
    muted: Record<Part, boolean>
    onVolume: (part: Part, volume: number) => void
    onMute: (part: Part) => void
    master: number
    masterMuted: boolean
    onMaster: (volume: number) => void
    onMasterMute: () => void
    reverb: number
    onReverb: (reverb: number) => void
    onReset: () => void
    level: () => { peak: number; rms: number }
  }
  chart: Chart
  practice: PracticeSettings
  onPracticeChange: (next: PracticeSettings) => void
  onPickLoop: () => void
  hideChords: HideChords
  onHideChords: (mode: HideChords) => void
  chordsHelper: ReactNode
  takes: ReactNode
}

const pctStyle = (value: number, max: number): CSSProperties =>
  ({ '--slider-pct': `${Math.max(0, Math.min(100, (value / max) * 100))}%` }) as CSSProperties

export function PlayPanel(props: PlayPanelProps) {
  const t = useT()
  const { readiness, playing, bpm, bpmRange, choruses, mixer, chart, practice } = props
  const loading = readiness.kind === 'loading'
  const clampBpm = (v: number) => Math.max(bpmRange[0], Math.min(bpmRange[1], v))
  const concertKey = noteName(props.keyPc, keyPrefersFlats(props.keyPc))
  const hasSubs = chart.bars.some((b) => b.chords.some((c) => Boolean(c.alt)))

  return (
    <aside className="play-panel" aria-label={t('transport.playbackAria')}>
      <div className="panel-transport">
        <div className="panel-play-pair">
          <button
            type="button"
            className={playing ? 'panel-stop panel-stop-active' : 'panel-stop'}
            disabled={!playing}
            aria-hidden={!playing || undefined}
            tabIndex={playing ? 0 : -1}
            aria-label={playing ? t('transport.stop') : undefined}
            onClick={props.onToggle}
          >
            <span className="panel-stop-square" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="panel-play"
            disabled={readiness.kind !== 'ready' || playing}
            aria-label={
              loading ? t('transport.loadingSoundsAria') : playing ? t('transport.playing') : t('transport.play')
            }
            title={readiness.kind === 'ready' && !playing ? t('transport.playTitle') : undefined}
            onClick={props.onToggle}
          >
            {loading ? (
              <span className="panel-loading-pct">{Math.round(readiness.progress * 100)}%</span>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 4.5v15l13-7.5z" />
              </svg>
            )}
          </button>
        </div>

        <div className="panel-progress-wrap">
          <div className="panel-progress-track" aria-hidden="true">
            <div className="panel-progress-fill" style={{ width: `${Math.round(props.progress * 100)}%` }} />
          </div>
          <div className="readout panel-readout">
            {loading && <span>{t('transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}</span>}
            {readiness.kind === 'error' ? (
              <span className="readout-error">{readiness.message}</span>
            ) : props.notice ? (
              <span className="readout-error">{props.notice}</span>
            ) : (
              readiness.kind === 'ready' && (
                <>
                  {playing && props.chorusNum && props.barNum ? (
                    <div className="panel-readout-split">
                      {props.yourTurn ? (
                        <span className="readout-turn">{t('transport.yourTurn')}</span>
                      ) : (
                        <span>{props.chorusText}</span>
                      )}
                      <span>{t('transport.barProgress', { bar: props.barNum })}</span>
                    </div>
                  ) : (
                    <span>{props.position}</span>
                  )}
                  {props.setlistStatus && <span className="readout-setlist">{props.setlistStatus}</span>}
                  {props.onLastChorus && (
                    <button type="button" className="panel-text-btn readout-last" title={t('transport.playLastHint')} onClick={props.onLastChorus}>
                      {t('transport.playLast')}
                    </button>
                  )}
                </>
              )
            )}
          </div>
        </div>
      </div>

      <div className="panel-stats">
        <div className="control control-tempo stat-block">
          <div className="stat-row">
            <button type="button" className="stat-step" aria-label={t('transport.slower')} onClick={() => props.onBpm(clampBpm(bpm - 5))}>
              −
            </button>
            <button
              type="button"
              className="stepper-value stat-value"
              aria-label={t('transport.tapTempoAria', { bpm })}
              title={t('transport.tapTempoTitle')}
              onClick={props.onTapTempo}
            >
              {bpm}
            </button>
            <button type="button" className="stat-step" aria-label={t('transport.faster')} onClick={() => props.onBpm(clampBpm(bpm + 5))}>
              +
            </button>
          </div>
          <span className="label stat-label" id="tempo-label">
            {t('transport.tempo')}
          </span>
        </div>

        <div className="control stat-block" role="group" aria-labelledby="chorus-label">
          <div className="stat-row">
            <button
              type="button"
              className="stat-step"
              aria-label={t('transport.fewerChoruses')}
              disabled={practice.endless || choruses <= 1}
              onClick={() => props.onChoruses(choruses - 1)}
            >
              −
            </button>
            <output className="stepper-value stat-value">{practice.endless ? '∞' : choruses}</output>
            <button
              type="button"
              className="stat-step"
              aria-label={t('transport.moreChoruses')}
              disabled={practice.endless || choruses >= props.maxChoruses}
              onClick={() => props.onChoruses(choruses + 1)}
            >
              +
            </button>
          </div>
          <span className="label stat-label" id="chorus-label">
            {t('transport.choruses')}
          </span>
        </div>

        <div className="stat-block">
          <div className="stat-row">
            <button type="button" className="stat-step" aria-label={t('transport.transposeDown')} onClick={() => props.onTransposeStep(-1)}>
              −
            </button>
            <label className="control control-key stat-key-label">
              <select className="stat-select" value={props.keyPc} onChange={(e) => props.onKey(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, pc) => (
                  <option key={pc} value={pc}>
                    {noteName(pc, keyPrefersFlats(pc))}
                  </option>
                ))}
              </select>
              <span className="label stat-label">{t('transport.key')}</span>
            </label>
            <button type="button" className="stat-step" aria-label={t('transport.transposeUp')} onClick={() => props.onTransposeStep(1)}>
              +
            </button>
          </div>
        </div>
      </div>

      <input
        type="range"
        className="panel-slider panel-bpm-slider"
        aria-labelledby="tempo-label"
        min={bpmRange[0]}
        max={bpmRange[1]}
        style={pctStyle(bpm - bpmRange[0], bpmRange[1] - bpmRange[0])}
        value={bpm}
        onChange={(e) => props.onBpm(Number(e.target.value))}
      />

      {props.instrument !== 'C' && <div className="panel-hint-line">{t('transport.bandPlaysIn', { key: concertKey })}</div>}

      <div className="panel-style-row">
        <label className="control control-style">
          <select className="panel-style-select" value={props.styleId} onChange={(e) => props.onStyle(e.target.value)}>
            {[...STYLES, ...(props.extraStyles ?? [])].map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className="label stat-label">{t('transport.style')}</span>
        </label>
        {props.hasTuneSettings && props.onResetTune && (
          <button
            type="button"
            className="panel-reset-tune"
            aria-label={t('transport.resetTune')}
            title={t('transport.resetTune')}
            onClick={props.onResetTune}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4.8 11.2a4.5 4.5 0 1 0-1.3-4.2" />
              <path d="M2.5 4.2v3h3" />
            </svg>
          </button>
        )}
      </div>

      <div className="panel-bar-length">
        <span className="panel-bar-length-label">{t('practice.barLength')}</span>
        <BarLengthControl value={props.barLength} onChange={props.onBarLength} />
      </div>

      <div className="panel-divider" />

      <PlayPanelMixer
        {...mixer}
        hasMelody={hasMelody(chart)}
        hasSubs={hasSubs}
        subs={practice.subs}
        onSubsChange={(subs) => props.onPracticeChange({ ...practice, subs })}
      />

      <div className="panel-divider" />

      <PlayPanelPractice
        chart={chart}
        practice={practice}
        onPracticeChange={props.onPracticeChange}
        onPickLoop={props.onPickLoop}
        hideChords={props.hideChords}
        onHideChords={props.onHideChords}
        mode={props.mode}
        originalMinor={props.originalMinor}
        onMode={props.onMode}
        canPlayInTwo={props.canPlayInTwo}
        takes={props.takes}
      />

      <div className="panel-chords">{props.chordsHelper}</div>
    </aside>
  )
}
