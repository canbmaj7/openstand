import { DEFAULT_VOLUMES } from '../audio/mixerState'
import { DEFAULT_REVERB } from '../audio/reverb'
import type { Part } from '../engine/arrange'
import type { PlayPanelMixerProps } from './PlayPanelMixer'

/** Whether there is anything to put back. */
export function isMixerChanged(
  parts: readonly Part[],
  { muted, volumes, master, masterMuted, reverb }: Pick<PlayPanelMixerProps, 'muted' | 'volumes' | 'master' | 'masterMuted' | 'reverb'>,
): boolean {
  return parts.some((p) => muted[p] || volumes[p] !== DEFAULT_VOLUMES[p]) || masterMuted || master !== 100 || reverb !== DEFAULT_REVERB
}
