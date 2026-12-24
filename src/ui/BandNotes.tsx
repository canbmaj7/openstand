import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import type { Heard } from './bandHeard'
import { PianoKeyboard } from './ChordHelperDiagrams'

const NONE = new Set<number>()
const LOWEST = 24 // the C below the bass's low E
const OCTAVES = 5
const PCS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const nameOf = (midi: number) => PCS[midi % 12]

/** The notes the bass and the chords are playing at this moment, on a keyboard. */
export function BandNotes({ read }: { read: () => Heard | null }) {
  const t = useT()
  const [heard, setHeard] = useState<Heard | null>(null)

  useEffect(() => {
    let frame = 0
    let shown: string | null = null
    const tick = () => {
      const now = read()
      const id = now ? `${now.chords.join(' ')}/${now.bass.join(' ')}` : ''
      if (id !== shown) {
        shown = id
        setHeard(now)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [read])

  const { chords = [], bass = [] } = heard ?? {}
  const keys = (notes: number[]) => new Set(notes.map((n) => n - LOWEST))
  return (
    <section className="band-notes" aria-label={t('chords.bandNotes')}>
      <p className="piano-voicing-notes">
        <span>
          {t('mixer.part.bass')} <b>{bass.map(nameOf).join(' ') || '·'}</b>
        </span>
        <span>
          {t('chords.bandChords')} <b>{chords.map(nameOf).join(' ') || '·'}</b>
        </span>
      </p>
      <PianoKeyboard label={t('chords.bandNotes')} toneNames={[...bass, ...chords].map(nameOf)} chordKeys={keys([...bass, ...chords])} scaleKeys={NONE} otherHand={keys(bass)} octaves={OCTAVES} />
    </section>
  )
}
