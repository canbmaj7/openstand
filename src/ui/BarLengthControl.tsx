import type { BarLength } from '../engine/timeline'
import { useT, type TranslationKey } from '../i18n'

const BAR_LENGTH_OPTIONS: readonly { value: BarLength; labelKey: TranslationKey }[] = [
  { value: 'half', labelKey: 'practice.barLength.half' },
  { value: 'normal', labelKey: 'practice.barLength.normal' },
  { value: 'double', labelKey: 'practice.barLength.double' },
]

interface BarLengthControlProps {
  value: BarLength
  onChange: (next: BarLength) => void
}

/** Frameless three-way Bar length selector (Half / Normal / Double). */
export function BarLengthControl({ value, onChange }: BarLengthControlProps) {
  const t = useT()

  return (
    <div className="bar-length-group" role="group" aria-label={t('practice.barLength')}>
      {BAR_LENGTH_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className="bar-length-btn"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {t(opt.labelKey)}
        </button>
      ))}
    </div>
  )
}
