import { DEFAULT_REVERB } from '../audio/reverb'
import type { Part } from '../engine/arrange'
import { useT } from '../i18n'
import { keyPrefersFlats, noteName } from '../music/chords'
import { STYLES } from '../styles'
import type { PlayPanelProps } from './PlayPanel'
import type { PhoneSheetTab } from './PhoneSheet'

interface PhonePlayAreaProps extends Omit<PlayPanelProps, 'chordsHelper'> {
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
    practice.ramp > 0 ||
    practice.keyStep !== 0 ||
    Boolean(practice.randomKeys) ||
    practice.loop !== null ||
    Boolean(practice.trade) ||
    Boolean(practice.longChords) ||
    Boolean(practice.comping) ||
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

        <div className="phone-stats-row">
          {!labOpen && (
            <>
              <div className="control control-tempo phone-stat">
                <button
                  type="button"
                  className="stepper-value phone-stat-val"
                  aria-label={t('transport.tapTempoAria', { bpm })}
                  title={t('transport.tapTempoTitle')}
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
                  aria-label={`${t('transport.choruses')} ${practice.endless ? '∞' : choruses}`}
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
                      {noteName(pc, keyPrefersFlats(pc))}
                    </option>
                  ))}
                </select>
                <span className="label phone-stat-label">{t('transport.key')}</span>
              </label>
            </>
          )}

          <div className="panel-play-pair phone-play-pair">
            <button
              type="button"
              className={playing ? 'panel-stop panel-stop-active phone-stop' : 'panel-stop phone-stop'}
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
              className="panel-play phone-play-btn"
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
