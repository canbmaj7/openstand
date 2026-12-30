import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { StyleOptions } from './StyleOptions'
import { hasMelody } from '../music/melody'
import { useT } from '../i18n'
import { keyName } from '../music/chords'
import { BarLengthControl } from './BarLengthControl'
import type { PlayPanelProps } from './PlayPanel'
import { PlayPanelMixer } from './PlayPanelMixer'
import { PlayPanelPractice } from './PlayPanelPractice'
import { ResetTune } from './ResetTune'
import { keyLabel } from './ownKeys'

export type PhoneSheetTab = 'tune' | 'mixer' | 'practice' | 'chords'

interface PhoneSheetProps {
  tab: PhoneSheetTab
  onSelectTab: (tab: PhoneSheetTab) => void
  onClose: () => void
  playProps: PlayPanelProps
  chordsPanel: ReactNode
  onStyleLab: () => void
}

const pctStyle = (value: number, max: number): CSSProperties =>
  ({ '--slider-pct': `${Math.max(0, Math.min(100, (value / max) * 100))}%` }) as CSSProperties

export function PhoneSheet({ tab, onSelectTab, onClose, playProps, chordsPanel, onStyleLab }: PhoneSheetProps) {
  const t = useT()
  const { bpm, bpmRange, choruses, maxChoruses, chart, practice, mixer } = playProps
  const clampBpm = (v: number) => Math.max(bpmRange[0], Math.min(bpmRange[1], v))
  const concertKey = keyName(playProps.keyPc, playProps.minor)
  const hasSubs = chart.bars.some((b) => b.chords.some((c) => Boolean(c.alt)))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const tabs: { id: PhoneSheetTab; label: string }[] = [
    { id: 'tune', label: t('phone.sheet.tune') },
    { id: 'mixer', label: t('mixer.button') },
    { id: 'practice', label: t('practice.button') },
    { id: 'chords', label: t('chords.button') },
  ]

  return (
    <div className="phone-sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className="phone-sheet" role="dialog" aria-label={t('phone.sheet.aria')}>
        <div className="phone-sheet-head">
          <div className="phone-sheet-tabs" role="tablist" aria-label={t('phone.sheet.aria')}>
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                className={tab === item.id ? 'phone-sheet-tab phone-sheet-tab-active' : 'phone-sheet-tab'}
                aria-selected={tab === item.id}
                onClick={() => onSelectTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="phone-sheet-play"
            disabled={playProps.readiness.kind !== 'ready'}
            aria-label={t(playProps.playing ? 'transport.pause' : playProps.paused ? 'transport.resume' : 'transport.play')}
            onClick={playProps.playing ? playProps.onPause : playProps.onToggle}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={playProps.playing ? 'M6 5h4.2v14H6zM13.8 5H18v14h-4.2z' : 'M7 4.5v15l13-7.5z'} />
            </svg>
          </button>
          <button type="button" className="phone-sheet-close" aria-label={t('common.close')} onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="phone-sheet-body">
          {tab === 'tune' && (
            <div className="phone-sheet-tune">
              <div className="panel-stats">
                <div className="control control-tempo stat-block">
                  <div className="stat-row">
                    <button type="button" className="stat-step" aria-label={t('transport.slower')} onClick={() => playProps.onBpm(clampBpm(bpm - 5))}>
                      −
                    </button>
                    <button
                      type="button"
                      className="stepper-value stat-value"
                      aria-label={t('transport.tapTempoAria', { bpm })}
                      title={t('transport.tapTempoTitle', { key: keyLabel('tapTempo', t) })}
                      onClick={playProps.onTapTempo}
                    >
                      {bpm}
                    </button>
                    <button type="button" className="stat-step" aria-label={t('transport.faster')} onClick={() => playProps.onBpm(clampBpm(bpm + 5))}>
                      +
                    </button>
                  </div>
                  <span className="label stat-label" id="sheet-tempo-label">
                    {t('transport.tempo')}
                  </span>
                </div>

                <div className="control stat-block" role="group" aria-labelledby="sheet-chorus-label">
                  <div className="stat-row">
                    <button
                      type="button"
                      className="stat-step"
                      aria-label={t('transport.fewerChoruses')}
                      disabled={practice.endless || choruses <= 1}
                      onClick={() => playProps.onChoruses(choruses - 1)}
                    >
                      −
                    </button>
                    <output className="stepper-value stat-value">{practice.endless ? '∞' : choruses}</output>
                    <button
                      type="button"
                      className="stat-step"
                      aria-label={t('transport.moreChoruses')}
                      disabled={practice.endless || choruses >= maxChoruses}
                      onClick={() => playProps.onChoruses(choruses + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="label stat-label" id="sheet-chorus-label">
                    {t('transport.choruses')}
                  </span>
                </div>

                <div className="stat-block">
                  <div className="stat-row">
                    <button type="button" className="stat-step" aria-label={t('transport.transposeDown')} onClick={() => playProps.onTransposeStep(-1)}>
                      −
                    </button>
                    <span className="control control-key">
                      <select className="stat-select" aria-labelledby="sheet-key-label" value={playProps.keyPc} onChange={(e) => playProps.onKey(Number(e.target.value))}>
                        {Array.from({ length: 12 }, (_, pc) => (
                          <option key={pc} value={pc}>
                            {keyName(pc, playProps.minor)}
                            {playProps.minor ? '−' : ''}
                          </option>
                        ))}
                      </select>
                    </span>
                    <button type="button" className="stat-step" aria-label={t('transport.transposeUp')} onClick={() => playProps.onTransposeStep(1)}>
                      +
                    </button>
                  </div>
                  <span className="label stat-label" id="sheet-key-label">
                    {t('transport.key')}
                  </span>
                </div>
              </div>

              <input
                type="range"
                className="panel-slider panel-bpm-slider"
                aria-labelledby="sheet-tempo-label"
                min={bpmRange[0]}
                max={bpmRange[1]}
                style={pctStyle(bpm - bpmRange[0], bpmRange[1] - bpmRange[0])}
                value={bpm}
                onChange={(e) => playProps.onBpm(Number(e.target.value))}
              />

              {playProps.instrument !== 'C' && <div className="panel-hint-line">{t('transport.bandPlaysIn', { key: concertKey })}</div>}

              <div className="panel-style-row">
                <label className="control control-style">
                  <select className="panel-style-select" value={playProps.styleId} onChange={(e) => playProps.onStyle(e.target.value)}>
                    <StyleOptions extra={playProps.extraStyles} />
                  </select>
                  <span className="label stat-label">{t('transport.style')}</span>
                </label>
                <button type="button" className="chip panel-style-edit" aria-label={`${t('topbar.edit')}: ${t('topbar.styleLab')}`} onClick={onStyleLab}>
                  {t('topbar.edit')}
                </button>
                <ResetTune hasTuneSettings={playProps.hasTuneSettings} onResetTune={playProps.onResetTune} onUndoReset={playProps.onUndoReset} />
              </div>

              <div className="panel-bar-length">
                <span className="panel-bar-length-label">{t('practice.barLength')}</span>
                <BarLengthControl value={playProps.barLength} onChange={playProps.onBarLength} />
              </div>
            </div>
          )}

          {tab === 'mixer' && (
            <PlayPanelMixer
              {...mixer}
              hasMelody={hasMelody(chart)}
              hasPad={Boolean(practice.pad)}
              hasSecond={playProps.hasSecond}
              hasSubs={hasSubs}
              subs={practice.subs}
              onSubsChange={(subs) => playProps.onPracticeChange({ ...practice, subs })}
            />
          )}

          {tab === 'practice' && (
            <PlayPanelPractice
              chart={chart}
              practice={practice}
              onPracticeChange={playProps.onPracticeChange}
              onPickLoop={() => {
                onClose()
                playProps.onPickLoop()
              }}
              hideChords={playProps.hideChords}
              onHideChords={playProps.onHideChords}
              canPlayInTwo={playProps.canPlayInTwo}
              bossaGuitar={playProps.bossaGuitar}
              mode={playProps.mode}
              originalMinor={playProps.originalMinor}
              onMode={playProps.onMode}
              takes={playProps.takes}
            />
          )}

          {tab === 'chords' && chordsPanel}
        </div>
      </section>
    </div>
  )
}
