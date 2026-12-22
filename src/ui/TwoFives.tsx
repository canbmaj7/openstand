import { useT } from '../i18n'
import { guideTones } from '../engine/guideTones'
import { chordSpellLabel, chordToneData, type Chord } from '../music/chords'
import type { TwoFive } from '../music/findChords'

interface TwoFivesProps {
  twoFives: TwoFive[]
  keyPc: number
  loop: [number, number] | null
  onLoop: (loop: [number, number] | null) => void
}

// The third and seventh of each chord, in the order that moves least: F C, F B, E B
function guideNotes(chords: Chord[], keyPc: number): string {
  let prev: number[] = []
  return chords
    .map((chord) => {
      prev = guideTones(chord, prev)
      const { tones, toneNames } = chordToneData(chord, keyPc)
      return prev.map((note) => toneNames[tones.findIndex((tone) => (chord.root + tone - note) % 12 === 0)]).join(' ')
    })
    .join(' → ')
}

/** The tune's ii-V-Is; a tap loops the bars of one, another tap plays the whole tune again. */
export function TwoFives({ twoFives, keyPc, loop, onLoop }: TwoFivesProps) {
  const t = useT()
  if (twoFives.length === 0) return null
  return (
    <section className="chords-two-fives" aria-labelledby="chords-two-fives-title">
      <h3 id="chords-two-fives-title" className="chords-two-fives-title">
        {t('chords.twoFives')} <span>{t('chords.twoFivesHint')}</span>
      </h3>
      <div className="chords-two-fives-list">
        {twoFives.map(({ chords, from, to }, i) => {
          const on = loop?.[0] === from && loop[1] === to
          return (
            <button key={i} type="button" className="chords-two-five" aria-pressed={on} onClick={() => onLoop(on ? null : [from, to])}>
              <span className="chords-two-five-chords">
                {chords.map((c) => chordSpellLabel(c, keyPc)).join('  ')}
                <span className="chords-two-five-guide">{t('chords.guide', { notes: guideNotes(chords, keyPc) })}</span>
              </span>
              <span className="chords-two-five-bars">
                {from === to ? t('practice.barSingle', { n: from + 1 }) : t('practice.barRange', { from: from + 1, to: to + 1 })}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
