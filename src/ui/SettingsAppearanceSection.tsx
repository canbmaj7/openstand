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
    <>
      <section className="settings-section" data-section="appearance">
        <h3 className="settings-group-title">{t('settings.group.appearance')}</h3>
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
            <div className="settings-row-label">{t('look.playMark')}</div>
            <div className="settings-row-hint">{t('look.playMarkHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('look.playMark')} aria-checked={look.playMark} onClick={() => onLook({ ...look, playMark: !look.playMark })} />
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.sections')}</div>
            <div className="settings-row-hint">{t('look.sectionsHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('look.sections')} aria-checked={look.sections === 'filled'} onClick={() => onLook({ ...look, sections: look.sections === 'filled' ? 'framed' : 'filled' })} />
        </div>
      </section>

      <section className="settings-section" data-section="chart">
        <h3 className="settings-group-title">{t('settings.group.chart')}</h3>
        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.chordFont')}</div>
            <div className="settings-row-hint">{t('settings.chordFontHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('display.chordFont')} value={chordFont} onChange={(e) => onChordFont(e.target.value as ChordFont)}>
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.chordNames')}</div>
            <div className="settings-row-hint">{t('settings.chordNamesHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('display.chordNames')} value={chordNames} onChange={(e) => onChordNames(e.target.value as ChordNames)}>
            {NAME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <label className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.symbols')}</div>
            <div className="settings-row-hint">{t('look.symbolsHint')}</div>
          </div>
          <select className="settings-select" aria-label={t('look.symbols')} value={look.symbols} onChange={(e) => onLook({ ...look, symbols: e.target.value === 'letters' ? 'letters' : 'signs' })}>
            <option value="signs">C−7, C△7</option>
            <option value="letters">Cm7, Cmaj7</option>
          </select>
        </label>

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

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.lyrics')}</div>
            <div className="settings-row-hint">{t('settings.lyricsHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('display.lyrics')} aria-checked={showLyrics} onClick={() => onShowLyrics(!showLyrics)} />
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('display.melody')}</div>
            <div className="settings-row-hint">{t('settings.melodyHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('display.melody')} aria-checked={showMelody} onClick={() => onShowMelody(!showMelody)} />
        </div>

        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('look.repeatSign')}</div>
            <div className="settings-row-hint">{t('look.repeatSignHint')}</div>
          </div>
          <button type="button" role="switch" className="settings-switch" aria-label={t('look.repeatSign')} aria-checked={look.repeatSign} onClick={() => onLook({ ...look, repeatSign: !look.repeatSign })} />
        </div>
      </section>
    </>
  )
}
