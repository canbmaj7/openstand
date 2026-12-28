import { DEFAULT_REVERB } from '../audio/reverb'
import { PlayPair } from './PlayPair'
import type { Part } from '../engine/arrange'
import { useT } from '../i18n'
import { keyName } from '../music/chords'
import { STYLES } from '../styles'
import type { PlayPanelProps } from './PlayPanel'
import type { PhoneSheetTab } from './PhoneSheet'
import { keyLabel } from './ownKeys'

interface PhonePlayAreaProps extends PlayPanelProps {
  labOpen: boolean
  activeSheet: PhoneSheetTab | null
  chordsFollowing: boolean
  onOpenSheet: (tab: PhoneSheetTab) => void
}

const BAND_PARTS: Part[] = ['comp', 'bass', 'drums']

export function PhonePlayArea(props: PhonePlayAreaProps) {
  const t = useT()
  const { readiness, playing, bpm, choruses, practice, mixer, labOpen, activeSheet, chordsFollowing } = props
  const loading = readiness.kind === 'loading'
  const styleName =
    [...STYLES, ...(props.extraStyles ?? [])].find((s) => s.id === props.styleId)?.name ?? props.styleId

  const practiceActive =
    practice.ramp !== 0 ||
    practice.keyStep !== 0 ||
    Boolean(practice.randomKeys) ||
    practice.loop !== null ||
    Boolean(practice.trade) ||
    Boolean(practice.silent) ||
    Boolean(practice.longChords) ||
    Boolean(practice.comping) ||
    Boolean(practice.bossaGuitar) ||
    practice.build === false ||
    Boolean(practice.guideTones) ||
    Boolean(practice.pad) ||
    Boolean(practice.intro) ||
    Boolean(practice.headInTwo) ||
    Boolean(practice.endless) ||
    props.hideChords !== 'off' ||
    props.mode !== 'original'

  const mixerActive =
    BAND_PARTS.some((p) => mixer.muted[p]) ||
    mixer.masterMuted ||
    mixer.master !== 100 ||
    mixer.reverb !== DEFAULT_REVERB ||
    practice.subs !== 'off'

  const practiceText =
    practice.randomKeys || practice.keyStep !== 0
      ? `${t('practice.button')} · ${t('phone.practiceKeys', { count: 12 })}`
      : t('practice.button')

  return (
    <section
      className={labOpen ? 'phone-play transport phone-play-lab' : 'phone-play transport'}
      aria-label={t('transport.playbackAria')}
    >
      <div className="phone-play-inner">
        <div className="panel-progress-wrap">
          <div className="panel-progress-track" aria-hidden="true">
            <div className="panel-progress-fill" style={{ width: `${Math.round((loading ? readiness.progress : props.progress) * 100)}%` }} />
          </div>
          <div className="readout panel-readout">
            {loading && <span>{t(readiness.queued ? 'transport.startsWhenLoaded' : 'transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}</span>}
            {readiness.kind === 'error' ? (
              <span className="readout-error">{readiness.message}</span>
            ) : props.notice ? (
              <span className="readout-error">{props.notice}</span>
            ) : (
              readiness.kind === 'ready' && (
                <>
                  {playing && props.chorusNum && props.barNum ? (
                    <div className="panel-readout-split">
                      {props.turn ? (
                        <span className="readout-turn">{t(props.turn === 'silent' ? 'transport.silent' : props.turn === 'drums' ? 'transport.drumSolo' : 'transport.yourTurn')}</span>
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

        <div className="phone-stats-row">
          {!labOpen && (
            <>
              <div className="control control-tempo phone-stat">
                <button
                  type="button"
                  className="stepper-value phone-stat-val"
                  aria-label={t('transport.tapTempoAria', { bpm })}
                  title={t('transport.tapTempoTitle', { key: keyLabel('tapTempo', t) })}
                  onClick={props.onTapTempo}
                >
                  {bpm}
                </button>
                <span className="label phone-stat-label">{t('transport.tempo')}</span>
              </div>

              <div className="control phone-stat">
                <button
                  type="button"
                  className="phone-stat-btn"
                  aria-label={`${practice.endless ? '∞' : choruses} ${t('transport.choruses')}`}
                  onClick={() => props.onOpenSheet('tune')}
                >
                  <span className="phone-stat-val">{practice.endless ? '∞' : choruses}</span>
                  <span className="label phone-stat-label">{t('transport.choruses')}</span>
                </button>
              </div>

              <label className="control control-key phone-stat">
                <select
                  className="stat-select phone-stat-val"
                  value={props.keyPc}
                  onChange={(e) => props.onKey(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, pc) => (
                    <option key={pc} value={pc}>
                      {keyName(pc, props.minor)}
                      {props.minor ? '−' : ''}
                    </option>
                  ))}
                </select>
                <span className="label phone-stat-label">{t('transport.key')}</span>
              </label>
            </>
          )}

          <PlayPair readiness={readiness} playing={playing} paused={props.paused} onToggle={props.onToggle} onStop={props.onStop} onPause={props.onPause} phone />
        </div>

        {!labOpen && (
          <div className="phone-actions">
            <button
              type="button"
              className={props.hasTuneSettings || props.barLength !== 'normal' ? 'phone-action phone-action-on' : 'phone-action'}
              aria-label={`${t('transport.style')}: ${styleName}`}
              aria-expanded={activeSheet === 'tune'}
              onClick={() => props.onOpenSheet('tune')}
            >
              <span className="phone-action-text">{styleName}</span>
            </button>
            <button
              type="button"
              className={mixerActive ? 'phone-action phone-action-on' : 'phone-action'}
              aria-expanded={activeSheet === 'mixer'}
              onClick={() => props.onOpenSheet('mixer')}
            >
              <span>{t('mixer.button')}</span>
            </button>
            <button
              type="button"
              className={practiceActive ? 'phone-action phone-action-on' : 'phone-action'}
              aria-expanded={activeSheet === 'practice'}
              onClick={() => props.onOpenSheet('practice')}
            >
              <span>{practiceText}</span>
            </button>
            <button
              type="button"
              className={!chordsFollowing ? 'phone-action phone-action-on' : 'phone-action'}
              aria-expanded={activeSheet === 'chords'}
              onClick={() => props.onOpenSheet('chords')}
            >
              <span>{t('chords.button')}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
