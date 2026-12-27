import { useT } from '../i18n'
import { SOUND_OPTIONS, type SoundChoice, type SoundPart } from '../styles/sounds'
import { SOUND_LABEL_KEYS, SOUND_OPTION_KEYS } from './soundLabels'

interface SoundSelectProps {
  part: SoundPart
  sounds: SoundChoice
  onSound: (part: SoundPart, program: number | null) => void
  className?: string
}

/** The instrument that plays a part: the style's own, or one the player prefers. */
export function SoundSelect({ part, sounds, onSound, className }: SoundSelectProps) {
  const t = useT()
  return (
    <select
      className={className}
      aria-label={t(SOUND_LABEL_KEYS[part])}
      value={sounds[part] === null ? '' : String(sounds[part])}
      onChange={(e) => onSound(part, e.target.value === '' ? null : Number(e.target.value))}
    >
      <option value="">{t('mixer.sound.styleDefault')}</option>
      {SOUND_OPTIONS[part].map((opt) => {
        const optKey = SOUND_OPTION_KEYS[part][opt.program]
        return (
          <option key={opt.program} value={opt.program}>
            {optKey ? t(optKey) : opt.label}
          </option>
        )
      })}
    </select>
  )
}
