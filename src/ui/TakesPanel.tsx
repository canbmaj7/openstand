import { takesSupported } from '../audio/takeRecorder'
import { useT } from '../i18n'
import { TakeRow } from './TakeRow'
import type { Takes } from './useTakes'
import './takes.css'

const CHECK_NOTES = {
  none: 'takes.check.none',
  running: 'takes.check.running',
  clear: 'takes.check.clear',
  leaks: 'takes.check.leaks',
  silent: 'takes.check.silent',
} as const

const PROBLEMS = { microphone: 'takes.noMicrophone', unplugged: 'takes.unplugged', storage: 'takes.noStorage' } as const

/** Recording oneself. With `bare` the switch is left out: beside the chart it is a button next to play. */
export function TakesPanel({ takes, bandPlaying, bare = false }: { takes: Takes; bandPlaying: boolean; bare?: boolean }) {
  const t = useT()
  if (!takesSupported() || (bare && !takes.armed && !takes.problem && takes.takes.length === 0)) return null
  return (
    <div className="takes">
      {!bare && (
      <div className="prow">
        <span className="prow-label">{t('takes.record')}</span>
        <button type="button" role="switch" className="panel-switch" aria-label={t('takes.record')} aria-checked={takes.armed} onClick={() => takes.arm(!takes.armed)}>
          <span className="panel-switch-knob" />
        </button>
      </div>
      )}
      {takes.armed && (
        <>
          {takes.microphones.length > 1 && (
            <div className="prow prow-sub">
              <span className="prow-label">{t('takes.microphone')}</span>
              <select
                className="prow-select takes-microphone"
                aria-label={t('takes.microphone')}
                value={takes.microphones.some((m) => m.id === takes.microphone) ? takes.microphone : ''}
                disabled={takes.recording || takes.check === 'running'}
                onChange={(e) => takes.chooseMicrophone(e.target.value)}
              >
                <option value="">{t('settings.outputDefault')}</option>
                {takes.microphones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="prow prow-sub">
            <span className="prow-label">{t('takes.headphones')}</span>
            <button
              type="button"
              role="switch"
              className="panel-switch"
              aria-label={t('takes.headphones')}
              aria-checked={takes.headphones}
              disabled={takes.recording}
              onClick={() => takes.setHeadphones(!takes.headphones)}
            >
              <span className="panel-switch-knob" />
            </button>
          </div>
          <div className="prow prow-sub">
            <span className="takes-note takes-check" role="status">
              {t(CHECK_NOTES[takes.check ?? 'none'])}
            </span>
            <button type="button" className="take-action" disabled={bandPlaying || takes.check === 'running'} onClick={takes.checkHeadphones}>
              {t('takes.check')}
            </button>
          </div>
          <p className="takes-note" role="status">
            {takes.recording ? (
              <>
                <span className="takes-dot" aria-hidden="true" /> {t('takes.recording')}
              </>
            ) : (
              t(takes.headphones ? 'takes.readyBand' : 'takes.readyMic')
            )}
          </p>
        </>
      )}
      {takes.problem && (
        <p className="takes-note" role="alert">
          {t(PROBLEMS[takes.problem])}
        </p>
      )}
      {takes.takes.length > 0 && (
        <ul className="takes-list" aria-label={t('takes.list')}>
          {takes.takes.map((take) => (
            <TakeRow key={take.id} take={take} bandPlaying={bandPlaying} onRemove={() => takes.remove(take.id)} onMix={(mix) => takes.mix(take, mix)} />
          ))}
        </ul>
      )}
    </div>
  )
}
