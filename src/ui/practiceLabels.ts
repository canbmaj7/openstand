import type { TranslationKey } from '../i18n'
import type { InstrumentId } from '../music/instrument'
import type { SwingFeelId } from '../music/swingFeel'

export const KEY_STEP_KEYS: Record<string | number, TranslationKey> = {
  0: 'practice.keyStep.0',
  5: 'practice.keyStep.5',
  7: 'practice.keyStep.7',
  1: 'practice.keyStep.1',
  11: 'practice.keyStep.11',
  2: 'practice.keyStep.2',
  3: 'practice.keyStep.3',
  4: 'practice.keyStep.4',
  random: 'practice.keyStep.random',
}

export const INTERVAL_KEYS: Record<number, TranslationKey> = {
  1: 'practice.interval.1',
  2: 'practice.interval.2',
  3: 'practice.interval.3',
  4: 'practice.interval.4',
}

export const SWING_FEEL_KEYS: Record<SwingFeelId, TranslationKey> = {
  straight: 'practice.swing.straight',
  light: 'practice.swing.light',
  medium: 'practice.swing.medium',
  heavy: 'practice.swing.heavy',
}

export const INSTRUMENT_KEYS: Record<InstrumentId, TranslationKey> = {
  C: 'transport.instrument.C',
  Bb: 'transport.instrument.Bb',
  Eb: 'transport.instrument.Eb',
  F: 'transport.instrument.F',
  G: 'transport.instrument.G',
}
