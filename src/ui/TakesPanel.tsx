import { takesSupported } from '../audio/takeRecorder'
import { useT } from '../i18n'
import { TakeRow } from './TakeRow'
import type { Takes } from './useTakes'
import './takes.css'

export function TakesPanel({ takes, bandPlaying }: { takes: Takes; bandPlaying: boolean }) {
  const t = useT()
  if (!takesSupported()) return null
  return (
    <div className="takes">
      <div className="prow">
        <span className="prow-label">{t('takes.record')}</span>
        <button type="button" role="switch" className="panel-switch" aria-label={t('takes.record')} aria-checked={takes.armed} onClick={() => takes.arm(!takes.armed)}>
          <span className="panel-switch-knob" />
        </button>
      </div>
      {takes.armed && (
        <>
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
          {t(takes.problem === 'microphone' ? 'takes.noMicrophone' : 'takes.noStorage')}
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
