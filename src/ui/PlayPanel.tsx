import { useState, type CSSProperties, type ReactNode } from 'react'
import { CLICK_SOUNDS, parseClickSound } from '../audio/clickSound'
import type { CountInSound } from '../audio/countInSound'
import type { Part } from '../engine/arrange'
import type { ClickSound } from '../engine/click'
import type { BarLength, CountInMode, SubMode } from '../engine/timeline'
import { useT } from '../i18n'
import type { Chart } from '../music/chart'
import { keyName } from '../music/chords'
import type { HideChords } from '../music/hideChords'
import type { InstrumentId } from '../music/instrument'
import { hasMelody } from '../music/melody'
import type { PracticeSettings } from '../music/practice'
import { BarLengthControl } from './BarLengthControl'
import { loadOpen, saveOpen } from './listOpen'
import { isMixerChanged } from './mixerChanged'
import type { ModeOption, Readiness } from './playbackTypes'
import { PlayButtons, PlayNumbers, PlayProgress } from './PlayControls'
import { PlayPanelMixer, type SoundMenu } from './PlayPanelMixer'
import { PlayPanelPractice, type PracticeGroup } from './PlayPanelPractice'
import { ResetTune } from './ResetTune'
import { StyleOptions } from './StyleOptions'
import { TakesPanel } from './TakesPanel'
import type { Takes } from './useTakes'
import './playPanel.css'

export interface PlayPanelProps {
  readiness: Readiness
  playing: boolean
  paused: boolean
  onToggle: () => void
  onStop: () => void
  onPause: () => void
  position: string
  progress: number
  picking?: boolean // bars are being chosen for a loop; `position` says how
  chorusNum?: number
  chorusText: string // which chorus is playing, and whether it is the last
  onLastChorus?: () => void // while the band plays on until stopped
  bossaGuitar: boolean // the style is played by a bossa guitar
  canPlayInTwo: boolean // the style's bass walks, so it can start in two
  barNum?: number
  turn?: 'solo' | 'drums' | 'silent' // the band has dropped out for the player or the drummer
  setlistStatus?: string | null
  notice?: string | null
  noticeIsNews?: boolean // something done, not something wrong
  onNoticeUndo?: () => void
  styleId: string
  extraStyles?: { id: string; name: string }[]
  onStyle: (id: string) => void
  keyPc: number
  minor?: boolean // the tune is in a minor key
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
  onUndoReset?: () => void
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
  hasSecond: boolean // the style has a second harmony instrument
  hideChords: HideChords
  onHideChords: (mode: HideChords) => void
  takes: ReactNode
}

export type ClickMode = 'off' | 'all' | 'backbeat'

/** What only the panel beside the chart has; on a phone these are elsewhere. */
export interface DeskProps {
  recorder: Takes
  sound: SoundMenu
  labOpen: boolean
  onLab: () => void
  click: ClickMode
  onClick: (mode: ClickMode) => void
  clickSound: ClickSound
  onClickSound: (sound: ClickSound) => void
  tuneId: string
  sheetMusic: ReactNode
  note: ReactNode
  hasNote: () => boolean
}

const COUNTS: { mode: CountInMode; text?: string }[] = [{ mode: 'off', text: '0' }, { mode: 1, text: '1' }, { mode: 2, text: '2' }, { mode: 'auto' }]

const pctStyle = (value: number, max: number): CSSProperties =>
  ({ '--slider-pct': `${Math.max(0, Math.min(100, (value / max) * 100))}%` }) as CSSProperties

/** Beside the chart: everything about how the band plays the tune, in named groups. */
export function PlayPanel(props: PlayPanelProps & { desk: DeskProps }) {
  const t = useT()
  const { bpm, bpmRange, mixer, chart, practice, desk } = props
  const concertKey = keyName(props.keyPc, props.minor)
  const hasSubs = chart.bars.some((b) => b.chords.some((c) => Boolean(c.alt)))
  const parts: Part[] = [...(hasMelody(chart) ? (['melody'] as const) : []), 'comp', 'bass', 'drums', ...(props.hasSecond ? (['second'] as const) : []), ...(practice.pad ? (['pad'] as const) : [])]

  const rows = (group: PracticeGroup) => (
    <PlayPanelPractice
      group={group}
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
      bossaGuitar={props.bossaGuitar}
    />
  )

  const volume = (part: 'count' | 'click', label: string) => (
    <div className="prow prow-volume">
      <span className="prow-label">{label}</span>
      <input
        type="range"
        className="panel-slider"
        min={0}
        max={127}
        value={mixer.volumes[part]}
        style={pctStyle(mixer.volumes[part], 127)}
        aria-label={label}
        onChange={(e) => mixer.onVolume(part, Number(e.target.value))}
      />
    </div>
  )

  return (
    <aside className="play-panel" aria-label={t('transport.playbackAria')}>
      <div className="panel-transport">
        <PlayButtons props={props} takes={desk.recorder} />
        <PlayProgress {...props} />
        <PlayNumbers {...props} />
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
      </div>

      <TakesPanel takes={desk.recorder} bandPlaying={props.playing} bare />

      <Group title={t('panel.band')} action={<ResetTune hasTuneSettings={props.hasTuneSettings} onResetTune={props.onResetTune} onUndoReset={props.onUndoReset} />}>
        <div className="prow">
          <span className="prow-label" id="panel-style">
            {t('transport.style')}
          </span>
          <span className="prow-pair">
            <select className="prow-select panel-style-select" aria-labelledby="panel-style" value={props.styleId} onChange={(e) => props.onStyle(e.target.value)}>
              <StyleOptions extra={props.extraStyles} />
            </select>
            <button type="button" className="panel-lab" aria-label={`${t('topbar.edit')}: ${t('topbar.styleLab')}`} title={t('topbar.styleLabTitle')} aria-pressed={desk.labOpen} onClick={desk.onLab}>
              {t('topbar.edit')}
            </button>
          </span>
        </div>
        <div className="prow">
          <span className="prow-label">{t('practice.barLength')}</span>
          <BarLengthControl value={props.barLength} onChange={props.onBarLength} />
        </div>
        {rows('band')}
        <label className="prow prow-check" title={hasSubs ? undefined : t('practice.subs.hint')}>
          <span className="prow-label">{t('practice.subs')}</span>
          <button
            type="button"
            role="switch"
            className="panel-switch"
            aria-label={t('practice.subs')}
            aria-checked={practice.subs !== 'off'}
            disabled={!hasSubs}
            onClick={() => props.onPracticeChange({ ...practice, subs: practice.subs === 'off' ? 'alternate' : 'off' })}
          >
            <span className="panel-switch-knob" />
          </button>
        </label>
        {hasSubs && practice.subs !== 'off' && (
          <label className="prow prow-sub">
            <span className="prow-label">{t('practice.subsModeAria')}</span>
            <select
              className="prow-select"
              aria-label={t('practice.subsModeAria')}
              value={practice.subs}
              onChange={(e) => props.onPracticeChange({ ...practice, subs: e.target.value as SubMode })}
            >
              <option value="alternate">{t('practice.subs.alternate')}</option>
              <option value="random">{t('practice.subs.random')}</option>
            </select>
          </label>
        )}
      </Group>

      <Group
        title={t('panel.sounds')}
        action={
          <button type="button" className="panel-link" aria-label={t('mixer.reset')} disabled={!isMixerChanged(parts, mixer)} onClick={mixer.onReset}>
            {t('panel.reset')}
          </button>
        }
      >
        <PlayPanelMixer
          {...mixer}
          sound={desk.sound}
          hasMelody={hasMelody(chart)}
          hasPad={Boolean(practice.pad)}
          hasSecond={props.hasSecond}
          hasSubs={hasSubs}
          subs={practice.subs}
          onSubsChange={(subs) => props.onPracticeChange({ ...practice, subs })}
        />
      </Group>

      <Group title={t('panel.practice')}>{rows('practice')}</Group>

      <Group title={t('panel.count')}>
        {volume('count', t('panel.countVolume'))}
        <div className="prow">
          <span className="prow-label">{t('panel.countIn')}</span>
          <div className="bar-length-group" role="group" aria-label={t('panel.countIn')}>
            {COUNTS.map(({ mode, text }) => (
              <button
                key={mode}
                type="button"
                className="bar-length-btn"
                aria-label={t(`practice.countIn.${mode}`)}
                aria-pressed={practice.countIn === mode}
                onClick={() => props.onPracticeChange({ ...practice, countIn: mode })}
              >
                {text ?? t('panel.countAuto')}
              </button>
            ))}
          </div>
        </div>
        <label className="prow">
          <span className="prow-label">{t('panel.metronome')}</span>
          <select
            className={desk.click === 'off' ? 'prow-select' : 'prow-select prow-select-on'}
            aria-label={t('panel.metronome')}
            value={desk.click}
            onChange={(e) => desk.onClick(e.target.value as ClickMode)}
          >
            <option value="off">{t('practice.trade.off')}</option>
            <option value="all">{t('settings.clickBeats.all')}</option>
            <option value="backbeat">{t('settings.clickBeats.backbeat')}</option>
          </select>
        </label>
        {desk.click !== 'off' && volume('click', t('panel.clickVolume'))}
        <label className="prow">
          <span className="prow-label">{t('panel.clickSound')}</span>
          <select className="prow-select" aria-label={t('panel.clickSound')} value={desk.clickSound} onChange={(e) => desk.onClickSound(parseClickSound(e.target.value))}>
            {CLICK_SOUNDS.map((sound) => (
              <option key={sound} value={sound}>
                {t(`countInSound.${sound as 'metronome' | CountInSound}`)}
              </option>
            ))}
          </select>
        </label>
      </Group>

      <Group title={t('panel.arrangement')}>{rows('arrangement')}</Group>

      <More key={desk.tuneId} used={() => desk.hasNote() || Boolean(practice.pad || practice.guideTones || practice.bossaGuitar) || props.mode !== 'original'}>
        {desk.sheetMusic}
        {desk.note}
        {rows('more')}
      </More>
    </aside>
  )
}

/** Under the chart while the panel is closed: what is needed while playing. */
export function PlayBar({ takes, onOpenPanel, ...props }: PlayPanelProps & { recorder: Takes; onOpenPanel: () => void }) {
  const t = useT()
  return (
    <section className="play-bar" aria-label={t('transport.playbackAria')}>
      <PlayButtons props={{ ...props, takes }} takes={props.recorder} />
      <PlayProgress {...props} takes={takes} />
      <PlayNumbers {...props} takes={takes} />
      <button type="button" className="play-bar-open" onClick={onOpenPanel}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5M8 13.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5" />
        </svg>
        {t('panel.toggle')}
      </button>
    </section>
  )
}

function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel-group">
      <header className="panel-group-head">
        <h3>{title}</h3>
        {action}
      </header>
      {children}
    </section>
  )
}

/** The rarely used rest, closed until it is wanted or this tune has something in it. */
function More({ used, children }: { used: () => boolean; children: ReactNode }) {
  const t = useT()
  const [open, setOpen] = useState(() => used() || loadOpen('panel-more', false))
  return (
    <details className="panel-group panel-more" open={open}>
      <summary
        onClick={(e) => {
          e.preventDefault()
          setOpen(!open)
          saveOpen('panel-more', !open)
        }}
      >
        {t('panel.more')}
      </summary>
      {children}
    </details>
  )
}
