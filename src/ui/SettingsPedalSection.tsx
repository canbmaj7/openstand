import { useT, type TranslationKey } from '../i18n'
import { midiSupported, PEDAL_ACTIONS, type PedalAction } from './midiPedal'
import type { MidiPedal } from './useMidiPedal'

const ACTION_KEYS: Record<PedalAction, TranslationKey> = {
  toggle: 'pedal.toggle',
  next: 'pedal.next',
  previous: 'pedal.previous',
  tap: 'pedal.tap',
  loop: 'pedal.loop',
}

export function SettingsPedalSection({ pedal }: { pedal: MidiPedal }) {
  const t = useT()
  if (!midiSupported()) return null
  const status = !pedal.on
    ? t('pedal.hint')
    : pedal.refused
      ? t('pedal.refused')
      : pedal.devices.length
        ? pedal.devices.join(', ')
        : t('pedal.noDevice')

  return (
    <section className="settings-section">
      <h2 className="settings-group-title">{t('settings.group.pedal')}</h2>
      <div className="settings-card">
        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('pedal.label')}</div>
            <div className="settings-row-hint" role="status">
              {status}
            </div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('pedal.label')} aria-checked={pedal.on} onClick={() => pedal.setOn(!pedal.on)}>
            <span className="settings-switch-knob" />
          </button>
        </div>
        {pedal.on &&
          !pedal.refused &&
          PEDAL_ACTIONS.map((action) => {
            const learning = pedal.learning === action
            const label = t(ACTION_KEYS[action])
            return (
              <div key={action} className="settings-row">
                <div className="settings-row-text">
                  <div className="settings-row-label">{label}</div>
                </div>
                <button
                  type="button"
                  className="settings-step-btn"
                  aria-label={t('pedal.assignAria', { action: label })}
                  aria-pressed={learning}
                  onClick={() => pedal.learn(learning ? null : action)}
                >
                  {learning ? t('pedal.press') : (pedal.map[action]?.toUpperCase() ?? t('pedal.assign'))}
                </button>
              </div>
            )
          })}
      </div>
    </section>
  )
}
