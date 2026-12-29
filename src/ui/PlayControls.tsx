import { useT } from '../i18n'
import { keyName } from '../music/chords'
import type { PlayPanelProps } from './PlayPanel'
import { PlayPair } from './PlayPair'
import type { Takes } from './useTakes'
import { keyLabel } from './ownKeys'
import { takesSupported } from '../audio/takeRecorder'

/** Stop, play and record. */
export function PlayButtons({ props, takes }: { props: PlayPanelProps; takes: Takes }) {
  const t = useT()
  return (
    <div className="play-buttons">
      <PlayPair readiness={props.readiness} playing={props.playing} paused={props.paused} onToggle={props.onToggle} onStop={props.onStop} onPause={props.onPause} />
      {takesSupported() && (
        <button
          type="button"
          role="switch"
          className="panel-record"
          aria-label={t('takes.record')}
          title={t('takes.record')}
          aria-checked={takes.armed}
          onClick={() => takes.arm(!takes.armed)}
        >
          <span className={takes.recording ? 'panel-record-dot panel-record-on' : 'panel-record-dot'} />
        </button>
      )}
    </div>
  )
}

/** How far the band is, in words and as a line. */
export function PlayProgress(props: PlayPanelProps) {
  const t = useT()
  const { readiness, playing } = props
  const loading = readiness.kind === 'loading'
  return (
    <div className="panel-progress-wrap">
      <div className="panel-progress-track" aria-hidden="true">
        <div className="panel-progress-fill" style={{ width: `${Math.round((loading ? readiness.progress : props.progress) * 100)}%` }} />
      </div>
      <div className="readout panel-readout">
        {loading && !props.picking && <span>{t(readiness.queued ? 'transport.startsWhenLoaded' : 'transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}</span>}
        {readiness.kind === 'error' ? (
          <span className="readout-error">{readiness.message}</span>
        ) : props.notice ? (
          <span className={props.noticeIsNews ? undefined : 'readout-error'}>{props.notice}</span>
        ) : (
          (readiness.kind === 'ready' || props.picking) && (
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
  )
}

/** Tempo, choruses and key, each with a button on either side. */
export function PlayNumbers(props: PlayPanelProps) {
  const t = useT()
  const { bpm, bpmRange, choruses, practice } = props
  const clampBpm = (v: number) => Math.max(bpmRange[0], Math.min(bpmRange[1], v))
  return (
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
            title={t('transport.tapTempoTitle', { key: keyLabel('tapTempo', t) })}
            onClick={props.onTapTempo}
          >
            {bpm}
          </button>
          <button type="button" className="stat-step" aria-label={t('transport.faster')} onClick={() => props.onBpm(clampBpm(bpm + 5))}>
            +
          </button>
        </div>
        <span className="label stat-label">
          <span id="tempo-label">{t('transport.tempo')}</span>
          {/* The number does the same; this tells that it can */}
          <button type="button" className="stat-tap" tabIndex={-1} aria-hidden="true" title={t('transport.tapTempoTitle', { key: keyLabel('tapTempo', t) })} onClick={props.onTapTempo}>
            {t('transport.tap')}
          </button>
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
                  {keyName(pc, props.minor)}
                  {props.minor ? '−' : ''}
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
  )
}
