import { DEFAULT_REVERB } from '../audio/reverb'
import { A4_RANGE, clampA4, DEFAULT_A4 } from '../audio/tuning'
import type { Part } from '../engine/arrange'
import { useT } from '../i18n'
import { SOUND_OPTIONS, type SoundChoice, type SoundPart } from '../styles/sounds'
import { Meter } from './Meter'
import { Popover } from './Popover'
import { SOUND_LABEL_KEYS, SOUND_OPTION_KEYS } from './soundLabels'

interface MixerProps {
  labels: Record<Part, string>
  volumes: Record<Part, number>
  muted: Record<Part, boolean>
  sounds: SoundChoice
  onVolume: (part: Part, volume: number) => void
  onMute: (part: Part) => void
  onSound: (part: SoundPart, program: number | null) => void
  master: number
  masterMuted: boolean
  onMaster: (volume: number) => void
  onMasterMute: () => void
  reverb: number
  onReverb: (reverb: number) => void
  tuning: number
  onTuning: (hz: number) => void
  sync: number
  onSync: (ms: number) => void
  level: () => { peak: number; rms: number } // output level in dBFS
}

const PARTS: Part[] = ['bass', 'comp', 'drums', 'click']
const SOUND_PARTS: SoundPart[] = ['bass', 'comp', 'drums']

const isSoundPart = (part: Part): part is SoundPart => part !== 'click'

export function Mixer({
  labels,
  volumes,
  muted,
  sounds,
  onVolume,
  onMute,
  onSound,
  master,
  masterMuted,
  onMaster,
  onMasterMute,
  reverb,
  onReverb,
  tuning,
  onTuning,
  sync,
  onSync,
  level,
}: MixerProps) {
  const t = useT()

  return (
    <Popover
      id="mixer"
      className="band"
      active={
        SOUND_PARTS.some((p) => muted[p] || sounds[p] !== null) ||
        masterMuted ||
        sync !== 0 ||
        reverb !== DEFAULT_REVERB ||
        tuning !== DEFAULT_A4
      }
      label={
        <>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 2v12M8 2v12M13 2v12" />
            <path d="M1.5 10h3M6.5 5h3M11.5 8h3" strokeWidth="2.4" />
          </svg>
          {t('mixer.button')}
        </>
      }
    >
      {() => (
        <div aria-label={t('mixer.button')}>
          <div className="mixer">
            {PARTS.map((part) => (
              <div key={part} className={`strip${muted[part] ? ' strip-muted' : ''}`}>
                <span className="label">{labels[part]}</span>
                {isSoundPart(part) ? (
                  <select
                    className="select strip-sound"
                    aria-label={t(SOUND_LABEL_KEYS[part])}
                    value={sounds[part] === null ? '' : String(sounds[part])}
                    onChange={(e) => onSound(part, e.target.value === '' ? null : Number(e.target.value))}
                  >
                    <option value="">{t('mixer.sound.styleDefault')}</option>
                    {SOUND_OPTIONS[part].map((opt) => {
                      const optKey = SOUND_OPTION_KEYS[part][opt.program]
                      return (
                        <option key={opt.program} value={opt.program}>
                          {optKey ? t(optKey) : opt.label}
                        </option>
                      )
                    })}
                  </select>
                ) : (
                  <span className="strip-sound strip-sound-spacer" aria-hidden="true" />
                )}
                <input
                  className="fader"
                  type="range"
                  min={0}
                  max={127}
                  value={volumes[part]}
                  aria-label={t('mixer.partVolumeAria', { part: labels[part] })}
                  onChange={(e) => onVolume(part, Number(e.target.value))}
                />
                <span className="strip-value">{volumes[part]}</span>
                <button className="mute" aria-pressed={muted[part]} onClick={() => onMute(part)}>
                  {t('mixer.mute')}
                </button>
              </div>
            ))}
            <span className="mixer-divider" aria-hidden="true" />
            <div className={`strip strip-master${masterMuted ? ' strip-muted' : ''}`}>
              <span className="label">{t('mixer.master')}</span>
              <div className="master-controls">
                <input
                  className="fader"
                  type="range"
                  min={0}
                  max={127}
                  value={master}
                  aria-label={t('mixer.masterVolumeAria')}
                  onChange={(e) => onMaster(Number(e.target.value))}
                />
                <Meter level={level} ariaLabel={t('mixer.outputLevelAria')} />
              </div>
              <span className="strip-value">{master}</span>
              <button className="mute" aria-pressed={masterMuted} onClick={onMasterMute}>
                {t('mixer.mute')}
              </button>
            </div>
          </div>
          <div className="mixer-sync">
            <div className="mixer-sync-head">
              <label className="label" htmlFor="mixer-reverb">
                {t('mixer.reverb')}
              </label>
              <output className="strip-value" htmlFor="mixer-reverb">
                {reverb}
              </output>
            </div>
            <input
              id="mixer-reverb"
              type="range"
              min={0}
              max={127}
              value={reverb}
              aria-label={t('mixer.reverb')}
              onChange={(e) => onReverb(Number(e.target.value))}
            />
          </div>
          <div className="mixer-sync">
            <div className="mixer-sync-head">
              <span className="label" id="mixer-tuning-label">
                {t('mixer.tuning')}
              </span>
              <div className="stepper mixer-tuning" role="group" aria-labelledby="mixer-tuning-label">
                {tuning !== DEFAULT_A4 && (
                  <button
                    type="button"
                    className="mixer-tuning-reset"
                    aria-label={t('mixer.tuningResetAria')}
                    onClick={() => onTuning(DEFAULT_A4)}
                  >
                    440
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t('mixer.tuningLowerAria')}
                  disabled={tuning <= A4_RANGE[0]}
                  onClick={() => onTuning(clampA4(tuning - 1))}
                >
                  −
                </button>
                <output
                  className="stepper-value mixer-tuning-value"
                  onDoubleClick={() => onTuning(DEFAULT_A4)}
                  title={tuning !== DEFAULT_A4 ? t('mixer.tuningResetTitle') : undefined}
                >
                  {t('mixer.tuningValue', { hz: tuning })}
                </output>
                <button
                  type="button"
                  aria-label={t('mixer.tuningRaiseAria')}
                  disabled={tuning >= A4_RANGE[1]}
                  onClick={() => onTuning(clampA4(tuning + 1))}
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <div className="mixer-sync">
            <div className="mixer-sync-head">
              <label className="label" htmlFor="mixer-sync">
                {t('mixer.sync')}
              </label>
              <output className="strip-value" htmlFor="mixer-sync">
                {t('mixer.syncMs', { ms: sync > 0 ? `+${sync}` : sync })}
              </output>
            </div>
            <input
              id="mixer-sync"
              type="range"
              min={-300}
              max={300}
              step={10}
              value={sync}
              aria-label={t('mixer.sync')}
              onChange={(e) => onSync(Number(e.target.value))}
            />
            <p className="mixer-hint">{t('mixer.syncHint')}</p>
          </div>
        </div>
      )}
    </Popover>
  )
}
