import { useMemo, useState } from 'react'
import { useT, type TranslationKey } from '../i18n'
import { chordKey, keyPrefersFlats, noteName, type Chord } from '../music/chords'
import { chordsOfScale } from '../music/chordsOfScale'
import { SCALES } from '../music/scales'

interface ScaleChordsProps {
  root: number // of the chord that is open, to begin with
  scaleId: string
  onPick: (chord: Chord) => void
}

const rootName = (pc: number) => noteName(pc, keyPrefersFlats(pc))

/** The other way round: a scale, and the chords it can be played over. */
export function ScaleChords({ root, scaleId, onPick }: ScaleChordsProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<{ root: number; scaleId: string }>({ root, scaleId })
  const degrees = useMemo(() => (open ? chordsOfScale(picked.root, picked.scaleId, rootName(picked.root)) : []), [open, picked])

  return (
    <div className="scale-chords">
      <button
        type="button"
        className="scale-chords-toggle"
        aria-expanded={open}
        onClick={() => {
          if (!open) setPicked({ root, scaleId })
          setOpen(!open)
        }}
      >
        <span aria-hidden="true">{open ? '▾' : '▸'}</span> {t('chords.fromScale')}
      </button>
      {open && (
        <>
          <div className="scale-chords-pick">
            <select className="select" aria-label={t('chords.scaleRoot')} value={picked.root} onChange={(e) => setPicked({ ...picked, root: Number(e.target.value) })}>
              {Array.from({ length: 12 }, (_, pc) => (
                <option key={pc} value={pc}>
                  {rootName(pc)}
                </option>
              ))}
            </select>
            <select className="select" aria-label={t('chords.scales')} value={picked.scaleId} onChange={(e) => setPicked({ ...picked, scaleId: e.target.value })}>
              {Object.values(SCALES).map(({ id }) => (
                <option key={id} value={id}>
                  {t(`chords.scale.${id}.name` as TranslationKey)}
                </option>
              ))}
            </select>
          </div>
          <ul className="scale-chords-list" aria-label={t('chords.fromScale')}>
            {degrees.map(({ root: pc, name, chords }) => (
              <li key={pc}>
                <span className="scale-chords-degree">{name}</span>
                {chords.map((chord) => (
                  <button key={chordKey(chord)} type="button" className="chip" onClick={() => onPick(chord)}>
                    {name}
                    {chord.suffix}
                  </button>
                ))}
                {!chords.length && <span aria-hidden="true">–</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
