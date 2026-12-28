import { useT } from '../i18n'
import type { Readiness } from './playbackTypes'
import { keyLabel } from './ownKeys'

export interface PlayPairProps {
  readiness: Readiness
  playing: boolean
  paused: boolean
  onToggle: () => void // play, or go on from where it was paused
  onStop: () => void
  onPause: () => void
  phone?: boolean
}

/** Stop and play, side by side; while the band plays, play is pause. */
export function PlayPair({ readiness, playing, paused, onToggle, onStop, onPause, phone = false }: PlayPairProps) {
  const t = useT()
  const loading = readiness.kind === 'loading'
  const canStop = playing || paused
  const label = loading ? t('transport.loadingSoundsAria') : playing ? t('transport.pause') : paused ? t('transport.resume') : t('transport.play')
  return (
    <div className={phone ? 'panel-play-pair phone-play-pair' : 'panel-play-pair'}>
      <button
        type="button"
        className={['panel-stop', canStop && 'panel-stop-active', phone && 'phone-stop'].filter(Boolean).join(' ')}
        disabled={!canStop}
        aria-hidden={!canStop || undefined}
        tabIndex={canStop ? 0 : -1}
        aria-label={canStop ? t('transport.stop') : undefined}
        onClick={onStop}
      >
        <span className="panel-stop-square" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={phone ? 'panel-play phone-play-btn' : 'panel-play'}
        disabled={readiness.kind === 'error'}
        aria-pressed={loading ? Boolean(readiness.queued) : undefined}
        aria-label={label}
        title={loading ? t('transport.loadingSoundsTitle') : readiness.kind === 'ready' && !playing ? t('transport.playTitle', { key: keyLabel('toggle', t) }) : undefined}
        onClick={playing ? onPause : onToggle}
      >
        {loading ? (
          <span className="panel-loading-pct">{Math.round(readiness.progress * 100)}%</span>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M6 5h4.2v14H6zM13.8 5H18v14h-4.2z' : 'M7 4.5v15l13-7.5z'} />
          </svg>
        )}
      </button>
    </div>
  )
}
