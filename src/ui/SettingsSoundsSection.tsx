import { WAKE_DELAYS } from '../audio/wakeDelay'
import { A4_RANGE, clampA4, DEFAULT_A4 } from '../audio/tuning'
import { AudioOutputRow } from './AudioOutputRow'
import { useT, type TranslationKey } from '../i18n'
import { SOUND_OPTIONS, type SoundChoice, type SoundPart } from '../styles/sounds'
import { SOUND_LABEL_KEYS, SOUND_OPTION_KEYS } from './soundLabels'

interface SettingsSoundsSectionProps {
  sounds: SoundChoice
  onSound: (part: SoundPart, program: number | null) => void
  tuning: number
  onTuning: (hz: number) => void
  sync: number
  onSync: (ms: number) => void
  wakeDelay: number
  onWakeDelay: (ms: number) => void
  onOutput: (id: string) => Promise<boolean>
}

const SOUND_PARTS: readonly SoundPart[] = ['bass', 'comp', 'drums']
const SOUND_HINT_KEYS: Record<SoundPart, TranslationKey> = {
  bass: 'settings.bassSoundHint',
  comp: 'settings.compSoundHint',
  drums: 'settings.drumsSoundHint',
}

export function SettingsSoundsSection({
  sounds,
  onSound,
  tuning,
  onTuning,
  sync,
  onSync,
  wakeDelay,
  onWakeDelay,
  onOutput,
}: SettingsSoundsSectionProps) {
  const t = useT()

  return (
    <section className="settings-section">
      <h2 className="settings-group-title">{t('settings.group.sounds')}</h2>
      <div className="settings-card">
        {SOUND_PARTS.map((part) => (
          <label key={part} className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t(SOUND_LABEL_KEYS[part])}</div>
              <div className="settings-row-hint">{t(SOUND_HINT_KEYS[part])}</div>
            </div>
            <select
              className="settings-select"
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
          </label>
        ))}

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label" id="settings-tuning-label">
              {t('mixer.tuning')}
            </div>
            <div className="settings-row-hint">{t('settings.tuningHint')}</div>
          </div>
          <div className="settings-stepper" role="group" aria-labelledby="settings-tuning-label">
            {tuning !== DEFAULT_A4 && (
              <button
                type="button"
                className="settings-step-btn settings-tuning-reset"
                aria-label={t('mixer.tuningResetAria')}
                onClick={() => onTuning(DEFAULT_A4)}
              >
                440
              </button>
            )}
            <button
              type="button"
              className="settings-step-btn"
              aria-label={t('mixer.tuningLowerAria')}
              disabled={tuning <= A4_RANGE[0]}
              onClick={() => onTuning(clampA4(tuning - 1))}
            >
              −
            </button>
            <output
              className="settings-step-val settings-tuning-val"
              onDoubleClick={() => onTuning(DEFAULT_A4)}
              title={tuning !== DEFAULT_A4 ? t('mixer.tuningResetTitle') : undefined}
            >
              {t('mixer.tuningValue', { hz: tuning })}
            </output>
            <button
              type="button"
              className="settings-step-btn"
              aria-label={t('mixer.tuningRaiseAria')}
              disabled={tuning >= A4_RANGE[1]}
              onClick={() => onTuning(clampA4(tuning + 1))}
            >
              +
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <label className="settings-row-label" htmlFor="settings-sync">
              {t('mixer.sync')}
            </label>
            <div className="settings-row-hint">{t('mixer.syncHint')}</div>
          </div>
          <div className="settings-sync-controls">
            <input
              id="settings-sync"
              type="range"
              className="settings-range"
              min={-300}
              max={300}
              step={10}
              value={sync}
              aria-label={t('mixer.sync')}
              onChange={(e) => onSync(Number(e.target.value))}
            />
            <output className="settings-sync-val" htmlFor="settings-sync">
              {t('mixer.syncMs', { ms: sync > 0 ? `+${sync}` : sync })}
            </output>
          </div>
        </div>
        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('settings.wakeDelay')}</div>
            <div className="settings-row-hint">{t('settings.wakeDelayHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('settings.wakeDelay')} value={wakeDelay} onChange={(e) => onWakeDelay(Number(e.target.value))}>
            {WAKE_DELAYS.map((ms) => (
              <option key={ms} value={ms}>
                {ms ? t('settings.wakeDelaySeconds', { s: ms / 1000 }) : t('settings.wakeDelayOff')}
              </option>
            ))}
          </select>
        </label>
        <AudioOutputRow onOutput={onOutput} />
      </div>
    </section>
  )
}
