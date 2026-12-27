import { useT } from '../i18n'
import type { Readiness } from './playbackTypes'

interface PhoneNowPlayingProps {
  title: string
  styleName: string
  keyName: string
  bpm: number
  playing: boolean
  chorusNum?: number
  totalChoruses: number | string
  barNum?: number
  readiness: Readiness
  onOpenStand: () => void
  onTogglePlay: () => void
}

export function PhoneNowPlaying({
  title,
  styleName,
  keyName,
  bpm,
  playing,
  chorusNum,
  totalChoruses,
  barNum,
  readiness,
  onOpenStand,
  onTogglePlay,
}: PhoneNowPlayingProps) {
  const t = useT()
  const loading = readiness.kind === 'loading'
  const meta =
    playing && chorusNum && barNum
      ? t('phone.nowPlayingActive', { chorus: chorusNum, total: totalChoruses, bar: barNum, bpm })
      : t('phone.nowPlayingIdle', { style: styleName, key: keyName, bpm })

  return (
    <div className="phone-now-playing">
      <button
        type="button"
        className="phone-now-open"
        aria-label={t('phone.nowPlayingAria', { title })}
        onClick={onOpenStand}
      >
        <span className="phone-now-title">{title}</span>
        <span className="phone-now-meta">{meta}</span>
      </button>
      <button
        type="button"
        className={playing ? 'phone-now-btn phone-now-stop' : 'phone-now-btn'}
        disabled={readiness.kind === 'error'}
        aria-pressed={loading ? Boolean(readiness.queued) : undefined}
        aria-label={loading ? t('transport.loadingSoundsAria') : playing ? t('transport.stop') : t('transport.play')}
        onClick={onTogglePlay}
      >
        {loading ? (
          <span className="panel-loading-pct">{Math.round(readiness.progress * 100)}%</span>
        ) : playing ? (
          <span className="panel-stop-square" aria-hidden="true" />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4.5v15l13-7.5z" />
          </svg>
        )}
      </button>
    </div>
  )
}
