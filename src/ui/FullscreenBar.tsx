import { useT } from '../i18n'
import type { Readiness } from './playbackTypes'

interface FullscreenBarProps {
  readiness: Readiness
  playing: boolean
  onToggle: () => void
  position: string
  setlistStatus?: string | null
  notice?: string | null
  bpm: number
  onTapTempo: () => void
  onExitFullscreen: () => void
}

export function FullscreenBar({
  readiness,
  playing,
  onToggle,
  position,
  setlistStatus,
  notice,
  bpm,
  onTapTempo,
  onExitFullscreen,
}: FullscreenBarProps) {
  const t = useT()
  const loading = readiness.kind === 'loading'

  return (
    <section className="transport fullscreen-bar" aria-label={t('transport.playbackAria')}>
      <div className="transport-main">
        <div className="panel-play-pair">
          <button
            type="button"
            className={playing ? 'panel-stop panel-stop-active' : 'panel-stop'}
            disabled={!playing}
            aria-hidden={!playing || undefined}
            tabIndex={playing ? 0 : -1}
            aria-label={playing ? t('transport.stop') : undefined}
            onClick={onToggle}
          >
            <span className="panel-stop-square" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="panel-play"
            disabled={readiness.kind !== 'ready' || playing}
            aria-label={
              loading ? t('transport.loadingSoundsAria') : playing ? t('transport.playing') : t('transport.play')
            }
            title={readiness.kind === 'ready' && !playing ? t('transport.playTitle') : undefined}
            onClick={onToggle}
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

        <div className="readout fullscreen-readout">
          {loading && <span>{t('transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}</span>}
          {readiness.kind === 'error' ? (
            <span className="readout-error">{readiness.message}</span>
          ) : notice ? (
            <span className="readout-error">{notice}</span>
          ) : (
            readiness.kind === 'ready' && (
              <>
                <span>{position}</span>
                {setlistStatus && <span className="readout-setlist">{setlistStatus}</span>}
              </>
            )
          )}
        </div>
      </div>

      <div className="controls">
        <div className="control control-tempo">
          <button
            type="button"
            className="stepper-value"
            aria-label={t('transport.tapTempoAria', { bpm })}
            title={t('transport.tapTempoTitle')}
            onClick={onTapTempo}
          >
            {bpm}
          </button>
        </div>
      </div>

      <button
        type="button"
        className="transport-exit-fullscreen"
        aria-label={t('transport.exitFullscreenAria')}
        title={t('transport.exitFullscreenTitle')}
        onClick={onExitFullscreen}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5.5 2.5v3h-3M10.5 2.5v3h3M5.5 13.5v-3h-3M10.5 13.5v-3h3" />
        </svg>
        <span className="transport-exit-label">{t('transport.exit')}</span>
      </button>
    </section>
  )
}
