import { useT } from '../i18n'
import { GUITAR_INSTRUMENT, UKULELE_INSTRUMENT } from '../music/fretboard'

const FRETS = 12
const FRET_W = 21
const STRING_H = 14
const LEFT = 18
const TOP = 10
const INLAYS = [3, 5, 7, 9, 12]

interface NeckDiagramProps {
  instrument: 'guitar' | 'ukulele'
  label: string
  scaleName: string
  root: number
  chordPcs: ReadonlySet<number>
  scalePcs: ReadonlySet<number>
  leftHanded?: boolean
}

/** The whole neck, lowest string at the bottom as in tablature: arpeggio notes filled, the scale's other notes open. */
export function NeckDiagram({ instrument, label, scaleName, root, chordPcs, scalePcs, leftHanded = false }: NeckDiagramProps) {
  const t = useT()
  const { tuning } = instrument === 'guitar' ? GUITAR_INSTRUMENT : UKULELE_INSTRUMENT
  const strings = [...tuning].reverse()
  const width = LEFT + FRETS * FRET_W + 6
  const bottom = TOP + (strings.length - 1) * STRING_H
  const x = (at: number) => (leftHanded ? width - at : at)
  // Notes sit between two frets; open strings outside the nut
  const noteX = (fret: number) => x(fret === 0 ? LEFT - 9 : LEFT + (fret - 0.5) * FRET_W)

  return (
    <svg
      className="chords-neck"
      viewBox={`0 0 ${width} ${bottom + 20}`}
      role="img"
      aria-label={t('chords.neckAria', { chord: label, scale: scaleName })}
    >
      {strings.map((_, s) => (
        <line key={s} x1={x(LEFT)} x2={x(LEFT + FRETS * FRET_W)} y1={TOP + s * STRING_H} y2={TOP + s * STRING_H} className="guitar-string" />
      ))}
      {Array.from({ length: FRETS + 1 }, (_, fret) => (
        <line key={fret} x1={x(LEFT + fret * FRET_W)} x2={x(LEFT + fret * FRET_W)} y1={TOP} y2={bottom} className={fret === 0 ? 'guitar-nut' : 'guitar-grid'} />
      ))}
      {INLAYS.map((fret) => (
        <text key={fret} x={noteX(fret)} y={bottom + 16} textAnchor="middle" className="neck-fret-num">
          {fret}
        </text>
      ))}
      {strings.flatMap((open, s) =>
        Array.from({ length: FRETS + 1 }, (_, fret) => {
          const pc = (open + fret) % 12
          const inChord = chordPcs.has(pc)
          if (!inChord && !scalePcs.has(pc)) return null
          const kind = pc === root ? 'neck-root' : inChord ? 'neck-chord' : 'neck-scale'
          return <circle key={`${s}-${fret}`} cx={noteX(fret)} cy={TOP + s * STRING_H} r={inChord ? 4.8 : 3.4} className={kind} />
        }),
      )}
    </svg>
  )
}
