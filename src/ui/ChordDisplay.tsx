import { useT, type Lang, type TranslationKey } from '../i18n'
import type { ChordFont } from '../music/chordText'
import type { ChordNames } from '../music/degrees'
import { Popover } from './Popover'

interface ChordDisplayProps {
  chordFont: ChordFont
  onChordFont: (font: ChordFont) => void
  chordNames: ChordNames
  onChordNames: (names: ChordNames) => void
  showLyrics: boolean
  onShowLyrics: (show: boolean) => void
  lang: Lang
  onLang: (lang: Lang) => void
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

const LANG_OPTIONS: readonly { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'tr', label: 'Türkçe' },
]

export function ChordDisplay({
  chordFont,
  onChordFont,
  chordNames,
  onChordNames,
  showLyrics,
  onShowLyrics,
  lang,
  onLang,
}: ChordDisplayProps) {
  const t = useT()
  const menuLabel = t('display.menuAria')

  return (
    <Popover
      id="chord-display"
      className="share chord-display"
      label="Aa"
      ariaLabel={menuLabel}
      title={menuLabel}
    >
      {() => (
        <div className="chord-display-panel">
          <div className="chord-display-row">
            <span className="label" id="chord-font-label">
              {t('display.chordFont')}
            </span>
            <div className="chord-display-options" role="group" aria-labelledby="chord-font-label">
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="chip"
                  aria-pressed={chordFont === opt.value}
                  onClick={() => onChordFont(opt.value)}
                >
                  {t(opt.labelKey)}
                </button>
              ))}
            </div>
          </div>
          <div className="chord-display-row">
            <span className="label" id="chord-names-label">
              {t('display.chordNames')}
            </span>
            <div className="chord-display-options" role="group" aria-labelledby="chord-names-label">
              {NAME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="chip"
                  aria-pressed={chordNames === opt.value}
                  onClick={() => onChordNames(opt.value)}
                >
                  {t(opt.labelKey)}
                </button>
              ))}
            </div>
          </div>
          <div className="chord-display-row">
            <span className="label" id="lyrics-label">
              {t('display.lyrics')}
            </span>
            <div className="chord-display-options" role="group" aria-labelledby="lyrics-label">
              {[true, false].map((show) => (
                <button
                  key={String(show)}
                  type="button"
                  className="chip"
                  aria-pressed={showLyrics === show}
                  onClick={() => onShowLyrics(show)}
                >
                  {show ? t('display.lyrics.show') : t('display.lyrics.hide')}
                </button>
              ))}
            </div>
          </div>
          <div className="chord-display-row">
            <span className="label" id="language-label">
              {t('display.language')}
            </span>
            <div className="chord-display-options" role="group" aria-labelledby="language-label">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="chip"
                  aria-pressed={lang === opt.value}
                  onClick={() => onLang(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Popover>
  )
}
