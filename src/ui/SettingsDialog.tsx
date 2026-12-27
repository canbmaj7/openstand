import { useEffect, useRef, useState } from 'react'
import type { ClickBeats, ClickSound } from '../engine/click'
import { SettingsPedalSection } from './SettingsPedalSection'
import type { MidiPedal } from './useMidiPedal'
import type { CountInMode } from '../engine/timeline'
import { LANGUAGES, useT, type Lang } from '../i18n'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { ChordFont } from '../music/chordText'
import type { ChordNames } from '../music/degrees'
import { INSTRUMENTS, type InstrumentId } from '../music/instrument'
import { PLAYERS, type PlayerInstrument } from '../music/player'
import { parseCountIn } from '../music/practice'
import { closestSwingFeel, SWING_FEELS, swingRatioForId } from '../music/swingFeel'
import type { SoundChoice, SoundPart } from '../styles/sounds'
import { CLICK_SOUNDS, parseClickSound } from '../audio/clickSound'
import { InstallRow } from './InstallRow'
import { COUNT_IN_SOUNDS, parseCountInSound, type CountInSound } from '../audio/countInSound'
import type { ChartLook } from './chartLook'
import type { ChartScale } from './chartScale'
import { useBackdropClose } from './backdropClose'
import { INSTRUMENT_KEYS, SWING_FEEL_KEYS } from './practiceLabels'
import { SettingsAppearanceSection } from './SettingsAppearanceSection'
import { loadLastBackup } from './lastBackup'
import { SettingsSoundsSection } from './SettingsSoundsSection'
import { EDITOR_SHORTCUTS, PRACTICE_SHORTCUTS } from './shortcuts'
import type { AccentColor, ThemeMode } from './themeSetting'
import './settings.css'

export interface SettingsDialogProps {
  onClose: () => void
  at?: 'shortcuts' | 'player' // opened to look one thing up
  theme: ThemeMode
  onTheme: (t: ThemeMode) => void
  accent: AccentColor
  onAccent: (a: AccentColor) => void
  chartScale: ChartScale
  onChartScale: (s: ChartScale) => void
  chordFont: ChordFont
  onChordFont: (f: ChordFont) => void
  chordNames: ChordNames
  onChordNames: (n: ChordNames) => void
  look: ChartLook
  onLook: (look: ChartLook) => void
  countInSound: CountInSound
  countInVolume: number
  onCountInVolume: (volume: number) => void
  onCountInSound: (sound: CountInSound) => void
  onOutput: (id: string) => Promise<boolean>
  showLyrics: boolean
  onShowLyrics: (show: boolean) => void
  showMelody: boolean
  onShowMelody: (show: boolean) => void
  player: PlayerInstrument | null
  onPlayer: (player: PlayerInstrument) => void
  instrument: InstrumentId
  onInstrument: (id: InstrumentId) => void
  keyPc: number
  swing: number | undefined
  styleSwing: number
  swingDisabled?: boolean
  onSwing: (ratio: number | undefined) => void
  countIn: CountInMode
  onCountIn: (c: CountInMode) => void
  pedal: MidiPedal
  clickBeats: ClickBeats
  clickSound: ClickSound
  onClickSound: (sound: ClickSound) => void
  onClickBeats: (beats: ClickBeats) => void
  clickMuted: boolean
  clickVolume: number
  onToggleClick: () => void
  onClickVolume: (v: number) => void
  sounds: SoundChoice
  onSound: (part: SoundPart, program: number | null) => void
  tuning: number
  onTuning: (hz: number) => void
  sync: number
  onSync: (ms: number) => void
  wakeDelay: number
  onWakeDelay: (ms: number) => void
  lang: Lang
  onLang: (lang: Lang) => void
  onBackup: () => void
  onResetAll: () => void
}

export function SettingsDialog(props: SettingsDialogProps) {
  const t = useT()
  const { at } = props
  const ref = useRef<HTMLDialogElement>(null)
  const [lastBackup, setLastBackup] = useState(loadLastBackup)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    if (at === 'shortcuts') dialog.querySelector('.settings-shortcuts')?.scrollIntoView()
    if (at === 'player') dialog.querySelector<HTMLElement>('.settings-player')?.focus()
  }, [at])

  const backdrop = useBackdropClose(ref, props.onClose)
  const concertKey = noteName(props.keyPc, keyPrefersFlats(props.keyPc))
  const styleSwingText = props.styleSwing === 0.5 ? t('practice.swing.straightLower') : `${Math.round(props.styleSwing * 100)}%`

  return (
    <dialog
      ref={ref}
      className="dialog settings-dialog"
      aria-labelledby="settings-title"
      onClose={props.onClose}
      {...backdrop}
    >
      <div className="settings-head">
        <h1 id="settings-title" className="settings-title">
          {t('settings.title')}
        </h1>
        <button type="button" className="settings-close" aria-label={t('common.close')} onClick={props.onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <SettingsAppearanceSection
        theme={props.theme}
        onTheme={props.onTheme}
        accent={props.accent}
        onAccent={props.onAccent}
        chartScale={props.chartScale}
        onChartScale={props.onChartScale}
        chordFont={props.chordFont}
        onChordFont={props.onChordFont}
        chordNames={props.chordNames}
        onChordNames={props.onChordNames}
        look={props.look}
        onLook={props.onLook}
        showLyrics={props.showLyrics}
        onShowLyrics={props.onShowLyrics}
        showMelody={props.showMelody}
        onShowMelody={props.onShowMelody}
      />

      <section className="settings-section">
        <h2 className="settings-group-title">{t('settings.group.playback')}</h2>
        <div className="settings-card">
          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.iPlay')}</div>
              <div className="settings-row-hint">{t('settings.iPlayHint')}</div>
            </div>
            <select className="settings-select settings-player" aria-label={t('settings.iPlay')} value={props.player ?? ''} onChange={(e) => props.onPlayer(e.target.value as PlayerInstrument)}>
              <option value="" disabled>
                {t('settings.iPlayChoose')}
              </option>
              {PLAYERS.map((p) => (
                <option key={p} value={p}>
                  {t(`player.${p}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('transport.readsIn')}</div>
              <div className="settings-row-hint">{props.instrument !== 'C' ? t('transport.bandPlaysIn', { key: concertKey }) : t('settings.readsInHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('transport.readsIn')} value={props.instrument} onChange={(e) => props.onInstrument(e.target.value as InstrumentId)}>
              {INSTRUMENTS.map((i) => (
                <option key={i.id} value={i.id}>
                  {t(INSTRUMENT_KEYS[i.id])}
                </option>
              ))}
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('practice.swing')}</div>
              <div className="settings-row-hint">{t('settings.swingHint')}</div>
            </div>
            <select
              className="settings-select"
              aria-label={t('practice.swing')}
              disabled={props.swingDisabled}
              value={props.swing !== undefined ? closestSwingFeel(props.swing).id : ''}
              onChange={(e) => props.onSwing(swingRatioForId(e.target.value))}
            >
              <option value="">{t('practice.swing.styleDefault', { value: styleSwingText })}</option>
              {SWING_FEELS.map((f) => {
                const label = t(SWING_FEEL_KEYS[f.id])
                return (
                  <option key={f.id} value={f.id}>
                    {f.id === 'straight' ? label : t('practice.swing.feelWithRatio', { label, percent: Math.round(f.ratio * 100) })}
                  </option>
                )
              })}
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('practice.countIn')}</div>
              <div className="settings-row-hint">{t('settings.countInHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('practice.countIn')} value={String(props.countIn)} onChange={(e) => props.onCountIn(parseCountIn(e.target.value))}>
              <option value="auto">{t('practice.countIn.auto')}</option>
              <option value="off">{t('practice.countIn.off')}</option>
              <option value="1">{t('practice.countIn.1')}</option>
              <option value="2">{t('practice.countIn.2')}</option>
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.countInSound')}</div>
              <div className="settings-row-hint">{t('settings.countInSoundHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('settings.countInSound')} value={props.countInSound} disabled={props.countIn === 'off'} onChange={(e) => props.onCountInSound(parseCountInSound(e.target.value))}>
              {COUNT_IN_SOUNDS.map((sound) => (
                <option key={sound} value={sound}>
                  {t(`countInSound.${sound}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.countInVolume')}</div>
              <div className="settings-row-hint">{t('settings.countInVolumeHint')}</div>
            </div>
            <input
              type="range"
              className="settings-range"
              min={0}
              max={127}
              value={props.countInVolume}
              disabled={props.countIn === 'off'}
              aria-label={t('settings.countInVolume')}
              onChange={(e) => props.onCountInVolume(Number(e.target.value))}
            />
          </label>

          <div className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.click')}</div>
              <div className="settings-row-hint">{t('settings.clickHint')}</div>
            </div>
            <div className="settings-click-controls">
              <input
                type="range"
                className="settings-range"
                min={0}
                max={127}
                value={props.clickVolume}
                disabled={props.clickMuted}
                aria-label={t('mixer.partVolumeAria', { part: t('mixer.part.click') })}
                onChange={(e) => props.onClickVolume(Number(e.target.value))}
              />
              <button type="button" role="switch" className="settings-switch" aria-label={t('settings.click')} aria-checked={!props.clickMuted} onClick={props.onToggleClick}>
                <span className="settings-switch-knob" />
              </button>
            </div>
          </div>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.clickBeats')}</div>
              <div className="settings-row-hint">{t('settings.clickBeatsHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('settings.clickBeats')} value={props.clickBeats} disabled={props.clickMuted} onChange={(e) => props.onClickBeats(e.target.value as ClickBeats)}>
              <option value="all">{t('settings.clickBeats.all')}</option>
              <option value="backbeat">{t('settings.clickBeats.backbeat')}</option>
            </select>
          </label>

          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.clickSound')}</div>
              <div className="settings-row-hint">{t('settings.clickSoundHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('settings.clickSound')} value={props.clickSound} disabled={props.clickMuted} onChange={(e) => props.onClickSound(parseClickSound(e.target.value))}>
              {CLICK_SOUNDS.map((sound) => (
                <option key={sound} value={sound}>
                  {t(`countInSound.${sound as 'metronome' | CountInSound}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <SettingsSoundsSection
        sounds={props.sounds}
        onSound={props.onSound}
        tuning={props.tuning}
        onTuning={props.onTuning}
        sync={props.sync}
        onSync={props.onSync}
        wakeDelay={props.wakeDelay}
        onWakeDelay={props.onWakeDelay}
        onOutput={props.onOutput}
      />

      <SettingsPedalSection pedal={props.pedal} />

      <section className="settings-section">
        <h2 className="settings-group-title">{t('settings.group.library')}</h2>
        <div className="settings-card">
          <InstallRow />
          <label className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('display.language')}</div>
              <div className="settings-row-hint">{t('settings.languageHint')}</div>
            </div>
            <select className="settings-select" aria-label={t('display.language')} value={props.lang} onChange={(e) => props.onLang(e.target.value as Lang)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} lang={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          <div className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.backup')}</div>
              <div className="settings-row-hint">{t('settings.backupHint')} · {lastBackup ? t('settings.lastBackup', { date: lastBackup.toLocaleDateString(props.lang) }) : t('settings.neverBackedUp')}</div>
            </div>
            <button type="button" className="settings-action" onClick={() => { props.onBackup(); setLastBackup(loadLastBackup()) }}>
              {t('settings.backupAction')}
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.reset')}</div>
              <div className="settings-row-hint">{confirmReset ? t('settings.resetConfirm') : t('settings.resetHint')}</div>
            </div>
            {confirmReset ? (
              <div className="settings-confirm-actions">
                <button type="button" className="settings-action settings-action-danger" onClick={() => { props.onResetAll(); setConfirmReset(false) }}>
                  {t('common.yes')}
                </button>
                <button type="button" className="settings-action" onClick={() => setConfirmReset(false)}>
                  {t('common.no')}
                </button>
              </div>
            ) : (
              <button type="button" className="settings-action settings-action-danger" onClick={() => setConfirmReset(true)}>
                {t('settings.resetAction')}
              </button>
            )}
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t('settings.privacy')}</div>
              <div className="settings-row-hint">{t('settings.privacyHint')}</div>
            </div>
            <a className="settings-action" href={`/privacy/index.html${props.lang === 'tr' ? '#tr' : ''}`} target="_blank" rel="noopener">
              {t('settings.privacyAction')}
            </a>
          </div>
        </div>
      </section>

      <section className="settings-section settings-shortcuts">
        <h2 className="settings-group-title">{t('settings.shortcuts')}</h2>
        <dl className="settings-card">
          {[...PRACTICE_SHORTCUTS, ...EDITOR_SHORTCUTS].map((s) => (
            <div key={s.label} className="settings-row">
              <dt className="settings-row-label">{t(s.label)}</dt>
              <dd>
                <kbd>{s.keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </dialog>
  )
}
