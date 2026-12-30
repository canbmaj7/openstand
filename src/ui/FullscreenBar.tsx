import { useT } from '../i18n'
import { Notice, type NoticeProps } from './Notice'
import { PlayPair } from './PlayPair'
import type { Readiness } from './playbackTypes'
import { keyLabel } from './ownKeys'

interface FullscreenBarProps extends NoticeProps {
  readiness: Readiness
  playing: boolean
  paused: boolean
  onToggle: () => void
  onStop: () => void
  onPause: () => void
  position: string
  setlistStatus?: string | null
  bpm: number
  onTapTempo: () => void
  onExitFullscreen: () => void
}

export function FullscreenBar({
  readiness,
  playing,
  paused,
  onToggle,
  onStop,
  onPause,
  position,
  setlistStatus,
  notice,
  noticeIsNews,
  onNoticeUndo,
  bpm,
  onTapTempo,
  onExitFullscreen,
}: FullscreenBarProps) {
  const t = useT()
  const loading = readiness.kind === 'loading'

  return (
    <section className="transport fullscreen-bar" aria-label={t('transport.playbackAria')}>
      <div className="transport-main">
        <PlayPair readiness={readiness} playing={playing} paused={paused} onToggle={onToggle} onStop={onStop} onPause={onPause} />

        <div className="readout fullscreen-readout">
          {loading && <span>{t(readiness.queued ? 'transport.startsWhenLoaded' : 'transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}</span>}
          {readiness.kind === 'error' ? (
            <span className="readout-error">{readiness.message}</span>
          ) : notice ? (
            <Notice notice={notice} noticeIsNews={noticeIsNews} onNoticeUndo={onNoticeUndo} />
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
            title={t('transport.tapTempoTitle', { key: keyLabel('tapTempo', t) })}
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
