import { useT, type TranslationKey } from '../i18n'
import { ACCIDENTALS, DIAGRAMS, type ChartLook } from './chartLook'
import type { ChordFont } from '../music/chordText'
import type { ChordNames } from '../music/degrees'
import { CHART_SCALES, stepScale, type ChartScale } from './chartScale'
import { ACCENT_COLORS, type AccentColor, type ThemeMode } from './themeSetting'

interface SettingsAppearanceSectionProps {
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
  showLyrics: boolean
  onShowLyrics: (show: boolean) => void
  showMelody: boolean
  onShowMelody: (show: boolean) => void
}

const THEME_OPTIONS: readonly { value: ThemeMode; labelKey: TranslationKey }[] = [
  { value: 'system', labelKey: 'settings.theme.system' },
  { value: 'paper', labelKey: 'settings.theme.paper' },
  { value: 'stage', labelKey: 'settings.theme.stage' },
]

const ACCENT_LABEL_KEYS: Record<AccentColor, TranslationKey> = {
  '#F2B84B': 'settings.accent.amber',
  '#FFDE3B': 'settings.accent.yellow',
  '#7CC4A4': 'settings.accent.mint',
  '#E58A6B': 'settings.accent.coral',
}

const FONT_OPTIONS: readonly { value: ChordFont; labelKey: TranslationKey }[] = [
  { value: 'Handwritten', labelKey: 'display.font.handwritten' },
  { value: 'Plain', labelKey: 'display.font.plain' },
]

const NAME_OPTIONS: readonly { value: ChordNames; labelKey: TranslationKey }[] = [
  { value: 'letters', labelKey: 'display.names.letters' },
  { value: 'roman', labelKey: 'display.names.roman' },
  { value: 'numbers', labelKey: 'display.names.numbers' },
]

export function SettingsAppearanceSection({
  theme,
  onTheme,
  accent,
  onAccent,
  chartScale,
  onChartScale,
  chordFont,
  onChordFont,
  chordNames,
  onChordNames,
  look,
  onLook,
  showLyrics,
  onShowLyrics,
  showMelody,
  onShowMelody,
}: SettingsAppearanceSectionProps) {
  const t = useT()

  return (
    <section className="settings-section">
      <h2 className="settings-group-title">{t('settings.group.appearance')}</h2>
      <div className="settings-card">
        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('settings.theme')}</div>
            <div className="settings-row-hint">{t('settings.themeHint')}</div>
          </div>
          <div className="settings-seg" role="group" aria-label={t('settings.theme')}>
            {THEME_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" className="settings-seg-btn" aria-pressed={theme === opt.value} onClick={() => onTheme(opt.value)}>
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('settings.accent')}</div>
            <div className="settings-row-hint">{t('settings.accentHint')}</div>
          </div>
          <div className="settings-swatches" role="group" aria-label={t('settings.accent')}>
            {ACCENT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className="settings-swatch"
                style={{ background: color }}
                aria-label={t(ACCENT_LABEL_KEYS[color])}
                aria-pressed={accent === color}
                onClick={() => onAccent(color)}
              />
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('settings.chartSize')}</div>
            <div className="settings-row-hint">{t('settings.chartSizeHint')}</div>
          </div>
          <div className="settings-stepper" role="group" aria-label={t('topbar.chartSizeAria')}>
            <button
              type="button"
              className="settings-step-btn"
              aria-label={t('topbar.smallerChart')}
              title={t('topbar.smallerChartTitle', { scale: chartScale })}
              disabled={chartScale <= CHART_SCALES[0]}
              onClick={() => onChartScale(stepScale(chartScale, -1))}
            >
              −
            </button>
            <output className="settings-step-val">{chartScale}%</output>
            <button
              type="button"
              className="settings-step-btn"
              aria-label={t('topbar.largerChart')}
              title={t('topbar.largerChartTitle', { scale: chartScale })}
              disabled={chartScale >= CHART_SCALES[CHART_SCALES.length - 1]}
              onClick={() => onChartScale(stepScale(chartScale, 1))}
            >
              +
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.chordFont')}</div>
            <div className="settings-row-hint">{t('settings.chordFontHint')}</div>
          </div>
          <div className="settings-seg" role="group" aria-label={t('display.chordFont')}>
            {FONT_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" className="settings-seg-btn" aria-pressed={chordFont === opt.value} onClick={() => onChordFont(opt.value)}>
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.chordNames')}</div>
            <div className="settings-row-hint">{t('settings.chordNamesHint')}</div>
          </div>
          <div className="settings-seg" role="group" aria-label={t('display.chordNames')}>
            {NAME_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" className="settings-seg-btn" aria-pressed={chordNames === opt.value} onClick={() => onChordNames(opt.value)}>
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.symbols')}</div>
            <div className="settings-row-hint">{t('look.symbolsHint')}</div>
          </div>
          <div className="settings-seg" role="group" aria-label={t('look.symbols')}>
            {(['signs', 'letters'] as const).map((symbols) => (
              <button key={symbols} type="button" className="settings-seg-btn" aria-pressed={look.symbols === symbols} onClick={() => onLook({ ...look, symbols })}>
                {symbols === 'signs' ? '−7  Δ' : 'm7  maj7'}
              </button>
            ))}
          </div>
        </div>

        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.accidentals')}</div>
            <div className="settings-row-hint">{t('look.accidentalsHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('look.accidentals')} value={look.accidentals} onChange={(e) => onLook({ ...look, accidentals: ACCIDENTALS.find((a) => a === e.target.value) ?? 'key' })}>
            {ACCIDENTALS.map((a) => (
              <option key={a} value={a}>
                {t(`look.accidentals.${a}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.diagrams')}</div>
            <div className="settings-row-hint">{t('look.diagramsHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('look.diagrams')} value={look.diagrams} onChange={(e) => onLook({ ...look, diagrams: DIAGRAMS.find((d) => d === e.target.value) ?? 'off' })}>
            {DIAGRAMS.map((d) => (
              <option key={d} value={d}>
                {t(`look.diagrams.${d}`)}
              </option>
            ))}
          </select>
        </label>

        {(
          [
            ['look.sections', look.sections === 'filled', { sections: look.sections === 'filled' ? 'framed' : 'filled' }],
            ['look.repeatSign', look.repeatSign, { repeatSign: !look.repeatSign }],
            ['look.playMark', look.playMark, { playMark: !look.playMark }],
          ] as [('look.sections' | 'look.repeatSign' | 'look.playMark'), boolean, Partial<ChartLook>][]
        ).map(([key, on, patch]) => (
          <div key={key} className="settings-row">
            <div className="settings-row-text">
              <div className="settings-row-label">{t(key)}</div>
              <div className="settings-row-hint">{t(`${key}Hint`)}</div>
            </div>
            <button type="button" role="switch" className="settings-switch" aria-label={t(key)} aria-checked={on} onClick={() => onLook({ ...look, ...patch })}>
              <span className="settings-switch-knob" />
            </button>
          </div>
        ))}

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.lyrics')}</div>
            <div className="settings-row-hint">{t('settings.lyricsHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('display.lyrics')} aria-checked={showLyrics} onClick={() => onShowLyrics(!showLyrics)}>
            <span className="settings-switch-knob" />
          </button>
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.melody')}</div>
            <div className="settings-row-hint">{t('settings.melodyHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('display.melody')} aria-checked={showMelody} onClick={() => onShowMelody(!showMelody)}>
            <span className="settings-switch-knob" />
          </button>
        </div>
      </div>
    </section>
  )
}
