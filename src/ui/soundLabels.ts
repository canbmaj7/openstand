import type { TranslationKey } from '../i18n'
import type { SoundPart } from '../styles/sounds'

export const SOUND_LABEL_KEYS: Record<SoundPart, TranslationKey> = {
  bass: 'mixer.sound.bass',
  comp: 'mixer.sound.comp',
  drums: 'mixer.sound.drums',
}

export const SOUND_OPTION_KEYS: Record<SoundPart, Record<number, TranslationKey>> = {
  bass: {
    32: 'mixer.soundOption.bass.32',
    33: 'mixer.soundOption.bass.33',
    34: 'mixer.soundOption.bass.34',
    35: 'mixer.soundOption.bass.35',
    38: 'mixer.soundOption.bass.38',
  },
  comp: {
    0: 'mixer.soundOption.comp.0',
    1: 'mixer.soundOption.comp.1',
    4: 'mixer.soundOption.comp.4',
    24: 'mixer.soundOption.comp.24',
    26: 'mixer.soundOption.comp.26',
    27: 'mixer.soundOption.comp.27',
    16: 'mixer.soundOption.comp.16',
    18: 'mixer.soundOption.comp.18',
    11: 'mixer.soundOption.comp.11',
  },
  drums: {
    0: 'mixer.soundOption.drums.0',
    8: 'mixer.soundOption.drums.8',
    16: 'mixer.soundOption.drums.16',
    32: 'mixer.soundOption.drums.32',
    40: 'mixer.soundOption.drums.40',
  },
}
