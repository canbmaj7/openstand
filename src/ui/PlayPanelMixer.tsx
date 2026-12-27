import type { CSSProperties } from 'react'
import type { Part } from '../engine/arrange'
import type { SubMode } from '../engine/timeline'
import { useT } from '../i18n'
import type { SoundChoice, SoundPart } from '../styles/sounds'
import { isMixerChanged } from './mixerChanged'
import { Meter } from './Meter'
import { SoundSelect } from './SoundSelect'

export interface PlayPanelMixerProps {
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
  hasMelody: boolean
  hasPad: boolean
  hasSecond: boolean
  hasSubs: boolean
  subs: SubMode
  onSubsChange: (next: SubMode) => void
  sound?: SoundMenu // beside the chart an instrument is chosen right here, and the footer is elsewhere
}

export interface SoundMenu {
  sounds: SoundChoice
  onSound: (part: SoundPart, program: number | null) => void
}

const hasSounds = (part: Part): part is SoundPart => part === 'comp' || part === 'bass' || part === 'drums'

const BAND_PARTS: Part[] = ['comp', 'bass', 'drums']

const pctStyle = (value: number, max = 127): CSSProperties =>
  ({ '--slider-pct': `${Math.max(0, Math.min(100, (value / max) * 100))}%` }) as CSSProperties

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      {muted ? <path d="m16.5 9.5 4 5m0-5-4 5" /> : <path d="M16.5 9.5a3.5 3.5 0 0 1 0 5" />}
    </svg>
  )
}

export function PlayPanelMixer({
  labels,
  volumes,
  muted,
  onVolume,
  onMute,
  master,
  masterMuted,
  onMaster,
  onMasterMute,
  reverb,
  onReverb,
  onReset,
  level,
  hasMelody,
  hasPad,
  hasSecond,
  hasSubs,
  subs,
  onSubsChange,
  sound,
}: PlayPanelMixerProps) {
  const t = useT()
  const parts: Part[] = [...(hasMelody ? (['melody'] as const) : []), ...BAND_PARTS, ...(hasSecond ? (['second'] as const) : []), ...(hasPad ? (['pad'] as const) : [])]
  const mixerChanged = isMixerChanged(parts, { muted, volumes, master, masterMuted, reverb })

  return (
    <div className="panel-mixer">
      <div className={masterMuted ? 'hstrip hstrip-muted' : 'hstrip'}>
        <div className="hstrip-head">
          <span className="hstrip-label hstrip-label-muted">{t('mixer.master')}</span>
          <span className="hstrip-val">{master}</span>
        </div>
        <div className="hstrip-row">
          <button
            type="button"
            className="hstrip-mute"
            aria-label={t('mixer.mute')}
            title={t('mixer.muteMasterAria')}
            aria-pressed={masterMuted}
            onClick={onMasterMute}
          >
            <SpeakerIcon muted={masterMuted} />
          </button>
          <input
            type="range"
            className="panel-slider"
            min={0}
            max={127}
            value={master}
            style={pctStyle(master)}
            aria-label={t('mixer.masterVolumeAria')}
            onChange={(e) => onMaster(Number(e.target.value))}
          />
          <Meter level={level} ariaLabel={t('mixer.outputLevelAria')} />
        </div>
      </div>

      {parts.map((part) => (
        <div key={part} className={muted[part] ? 'hstrip hstrip-muted' : 'hstrip'}>
          <div className="hstrip-head">
            {sound && hasSounds(part) ? (
              <span className="hstrip-sound">
                <span className="hstrip-label">{labels[part]}</span>
                <SoundSelect part={part} {...sound} />
              </span>
            ) : (
              <span className="hstrip-label">{labels[part]}</span>
            )}
            <span className="hstrip-val">{volumes[part]}</span>
          </div>
          <div className="hstrip-row">
            <button
              type="button"
              className="hstrip-mute"
              aria-label={t('mixer.mute')}
              title={t('mixer.mutePartAria', { part: labels[part] })}
              aria-pressed={muted[part]}
              onClick={() => onMute(part)}
            >
              <SpeakerIcon muted={muted[part]} />
            </button>
            <input
              type="range"
              className="panel-slider"
              min={0}
              max={127}
              value={volumes[part]}
              style={pctStyle(volumes[part])}
              aria-label={t('mixer.partVolumeAria', { part: labels[part] })}
              onChange={(e) => onVolume(part, Number(e.target.value))}
            />
          </div>
        </div>
      ))}

      <div className="hstrip">
        <div className="hstrip-head">
          <span className="hstrip-label">{t('mixer.reverb')}</span>
          <span className="hstrip-val">{reverb}</span>
        </div>
        <div className="hstrip-row">
          <span className="hstrip-icon" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 14v-4M9 17V7M13 15V9M17 18V6M21 13v-2" />
            </svg>
          </span>
          <input
            type="range"
            className="panel-slider"
            min={0}
            max={127}
            value={reverb}
            style={pctStyle(reverb)}
            aria-label={t('mixer.reverb')}
            onChange={(e) => onReverb(Number(e.target.value))}
          />
        </div>
      </div>

      {!sound && (
      <>
      <div className="panel-mixer-footer">
        <button type="button" className="panel-text-btn" disabled={!mixerChanged} onClick={onReset}>
          {t('mixer.reset')}
        </button>
        <div className="panel-subs-wrap" title={!hasSubs ? t('practice.subs.hint') : undefined}>
          <span className="panel-subs-label">{t('practice.subs')}</span>
          <button
            type="button"
            role="switch"
            className="panel-switch"
            aria-label={t('practice.subs')}
            aria-checked={subs !== 'off'}
            disabled={!hasSubs}
            onClick={() => onSubsChange(subs === 'off' ? 'alternate' : 'off')}
          >
            <span className="panel-switch-knob" />
          </button>
        </div>
      </div>
      {!hasSubs && <div className="panel-hint-line">{t('practice.subs.hint')}</div>}
      {hasSubs && subs !== 'off' && (
        <div className="prow prow-sub">
          <span className="prow-label">{t('practice.subsModeAria')}</span>
          <select
            className="prow-select"
            aria-label={t('practice.subsModeAria')}
            value={subs}
            onChange={(e) => onSubsChange(e.target.value as SubMode)}
          >
            <option value="alternate">{t('practice.subs.alternate')}</option>
            <option value="random">{t('practice.subs.random')}</option>
          </select>
        </div>
      )}
      </>
      )}
    </div>
  )
}
