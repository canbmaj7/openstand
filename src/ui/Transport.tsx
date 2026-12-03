import { useRef, type ReactNode } from 'react'
import { useT, type TranslationKey } from '../i18n'
import { keyPrefersFlats, noteName } from '../music/chords'
import { INSTRUMENTS, type InstrumentId } from '../music/instrument'
import { createTapTempo, type TapTempo } from '../music/tapTempo'
import { STYLES } from '../styles'

const RING = 2 * Math.PI * 27 // circumference of the loading ring

const INSTRUMENT_KEYS: Record<InstrumentId, TranslationKey> = {
  C: 'transport.instrument.C',
  Bb: 'transport.instrument.Bb',
  Eb: 'transport.instrument.Eb',
}

export type Readiness = { kind: 'loading'; progress: number } | { kind: 'ready' } | { kind: 'error'; message: string }
export type ModeOption = 'original' | 'major' | 'minor'

interface TransportProps {
  readiness: Readiness
  playing: boolean
  onToggle: () => void
  position: string
  setlistStatus?: string | null
  notice?: string | null
  styleId: string
  extraStyles?: { id: string; name: string }[] // e.g. the style being made in the style lab
  onStyle: (id: string) => void
  keyPc: number
  onKey: (pc: number) => void
  mode: ModeOption
  originalMinor?: boolean
  onMode: (mode: ModeOption) => void
  instrument: InstrumentId
  onInstrument: (id: InstrumentId) => void
  bpm: number
  bpmRange: [number, number]
  onBpm: (bpm: number) => void
  onTapTempo?: () => void
  choruses: number
  maxChoruses: number
  onChoruses: (n: number) => void
  hasTuneSettings?: boolean
  onResetTune?: () => void
  onExitFullscreen?: () => void
  children?: ReactNode
}

export function Transport(props: TransportProps) {
  const t = useT()
  const { readiness, playing, bpm, bpmRange, choruses } = props
  const loading = readiness.kind === 'loading'
  const clampBpm = (v: number) => Math.max(bpmRange[0], Math.min(bpmRange[1], v))
  const concertKey = noteName(props.keyPc, keyPrefersFlats(props.keyPc))
  const tapTempoRef = useRef<TapTempo | null>(null)
  const handleTapTempo = () => {
    if (props.onTapTempo) {
      props.onTapTempo()
      return
    }
    tapTempoRef.current ??= createTapTempo()
    const next = tapTempoRef.current.tap()
    if (next !== null) props.onBpm(clampBpm(next))
  }

  return (
    <section className="transport" aria-label={t('transport.playbackAria')}>
      <div className="transport-main">
        <button
          className="play"
          disabled={readiness.kind !== 'ready'}
          onClick={props.onToggle}
          aria-label={loading ? t('transport.loadingSoundsAria') : playing ? t('transport.stop') : t('transport.play')}
          title={readiness.kind === 'ready' ? t('transport.playTitle') : undefined}
        >
          {loading && (
            <svg className="play-ring" viewBox="0 0 60 60" aria-hidden="true">
              <circle cx="30" cy="30" r="27" />
              <circle cx="30" cy="30" r="27" className="play-ring-fill" strokeDasharray={RING} strokeDashoffset={RING * (1 - readiness.progress)} />
            </svg>
          )}
          <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <rect x="6" y="6" width="12" height="12" rx="1.5" /> : <path d="M8 5.5v13l10.5-6.5z" />}
          </svg>
        </button>

        <div className="readout">
          {readiness.kind === 'loading' && t('transport.loadingSounds', { percent: Math.round(readiness.progress * 100) })}
          {readiness.kind === 'error' ? (
            <span className="readout-error">{readiness.message}</span>
          ) : props.notice ? (
            <span className="readout-error">{props.notice}</span>
          ) : (
            readiness.kind === 'ready' && (
              <>
                <span>{props.position}</span>
                {props.setlistStatus && <span className="readout-setlist">{props.setlistStatus}</span>}
              </>
            )
          )}
        </div>
      </div>

      <div className="controls">
      <label className="control">
        <span className="label">{t('transport.style')}</span>
        <select className="select" value={props.styleId} onChange={(e) => props.onStyle(e.target.value)}>
          {[...STYLES, ...(props.extraStyles ?? [])].map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      <label className="control control-key">
        <span className="label">{t('transport.key')}</span>
        <select className="select" value={props.keyPc} onChange={(e) => props.onKey(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, pc) => (
            <option key={pc} value={pc}>
              {noteName(pc, keyPrefersFlats(pc))}
            </option>
          ))}
        </select>
        {props.instrument !== 'C' && <span className="control-hint">{t('transport.bandPlaysIn', { key: concertKey })}</span>}
      </label>

      <label className="control">
        <span className="label">{t('transport.mode')}</span>
        <select
          className="select"
          value={props.mode}
          onChange={(e) => props.onMode(e.target.value as ModeOption)}
        >
          <option value="original">{t('transport.mode.original')}</option>
          <option value="major">{props.originalMinor ? t('transport.mode.major') : t('transport.mode.majorOriginal')}</option>
          <option value="minor">{props.originalMinor ? t('transport.mode.minorOriginal') : t('transport.mode.minor')}</option>
        </select>
      </label>

      <label className="control">
        <span className="label">{t('transport.readsIn')}</span>
        <select
          className="select"
          value={props.instrument}
          onChange={(e) => props.onInstrument(e.target.value as InstrumentId)}
        >
          {INSTRUMENTS.map((i) => (
            <option key={i.id} value={i.id}>
              {t(INSTRUMENT_KEYS[i.id])}
            </option>
          ))}
        </select>
      </label>

      <div className="control control-tempo">
        <span className="label" id="tempo-label">
          {t('transport.tempo')}
        </span>
        <div className="stepper">
          <button aria-label={t('transport.slower')} onClick={() => props.onBpm(clampBpm(bpm - 5))}>
            −
          </button>
          <input
            type="range"
            aria-labelledby="tempo-label"
            min={bpmRange[0]}
            max={bpmRange[1]}
            value={bpm}
            onChange={(e) => props.onBpm(Number(e.target.value))}
          />
          <button aria-label={t('transport.faster')} onClick={() => props.onBpm(clampBpm(bpm + 5))}>
            +
          </button>
          <button
            type="button"
            className="stepper-value"
            aria-label={t('transport.tapTempoAria', { bpm })}
            title={t('transport.tapTempoTitle')}
            onClick={handleTapTempo}
          >
            {bpm}
          </button>
        </div>
      </div>

      <div className="control">
        <span className="label" id="chorus-label">
          {t('transport.choruses')}
        </span>
        <div className="stepper" role="group" aria-labelledby="chorus-label">
          <button aria-label={t('transport.fewerChoruses')} disabled={choruses <= 1} onClick={() => props.onChoruses(choruses - 1)}>
            −
          </button>
          <output className="stepper-value">{choruses}</output>
          <button aria-label={t('transport.moreChoruses')} disabled={choruses >= props.maxChoruses} onClick={() => props.onChoruses(choruses + 1)}>
            +
          </button>
        </div>
      </div>

      {props.hasTuneSettings && props.onResetTune && (
        <button
          type="button"
          className="chip control-reset"
          aria-label={t('transport.resetTune')}
          title={t('transport.resetTune')}
          onClick={props.onResetTune}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4.8 11.2a4.5 4.5 0 1 0-1.3-4.2" />
            <path d="M2.5 4.2v3h3" />
          </svg>
        </button>
      )}
      </div>

      <div className="transport-band">{props.children}</div>

      {props.onExitFullscreen && (
        <button
          type="button"
          className="transport-exit-fullscreen"
          aria-label={t('transport.exitFullscreenAria')}
          title={t('transport.exitFullscreenTitle')}
          onClick={props.onExitFullscreen}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.5 2.5v3h-3M10.5 2.5v3h3M5.5 13.5v-3h-3M10.5 13.5v-3h3" />
          </svg>
          <span className="transport-exit-label">{t('transport.exit')}</span>
        </button>
      )}
    </section>
  )
}
