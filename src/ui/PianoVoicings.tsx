import { useT } from '../i18n'
import type { Chord } from '../music/chords'
import { voicingNames, type PianoHands } from '../music/pianoVoicings'
import { PianoKeyboard } from './ChordHelperDiagrams'

const NO_SCALE = new Set<number>()

interface PianoVoicingsProps {
  chord: Chord
  label: string
  rootName: string
  voicings: PianoHands[]
  canAudition: boolean
  onHear: (notes: number[]) => void
}

/** Each voicing on its own keyboard, with the notes of each hand by name. */
export function PianoVoicings({ chord, label, rootName, voicings, canAudition, onHear }: PianoVoicingsProps) {
  const t = useT()
  return (
    <div className="piano-voicings">
      {voicings.map(({ left, right }, i) => {
        const notes = [...left, ...right]
        const from = Math.floor(Math.min(...notes) / 12) * 12
        const octaves = Math.max(2, Math.ceil((Math.max(...notes) + 1 - from) / 12))
        const names = (hand: number[]) => voicingNames(chord, rootName, hand).join(' ')
        const keys = (hand: number[]) => new Set(hand.map((n) => n - from))
        return (
          <div key={i} className="piano-voicing">
            <p className="piano-voicing-notes">
              <span>
                {t('chords.leftHand')} <b>{names(left)}</b>
              </span>
              {right.length > 0 && (
                <span>
                  {t('chords.rightHand')} <b>{names(right)}</b>
                </span>
              )}
              <button type="button" className="chords-hear" aria-label={t('chords.hearVoicing', { n: i + 1 })} disabled={!canAudition} onClick={() => onHear(notes)}>
                <span aria-hidden="true">▶</span> {t('chords.hear')}
              </button>
            </p>
            <PianoKeyboard label={label} toneNames={voicingNames(chord, rootName, notes)} chordKeys={keys(notes)} scaleKeys={NO_SCALE} otherHand={right.length ? keys(left) : undefined} octaves={octaves} />
          </div>
        )
      })}
    </div>
  )
}
