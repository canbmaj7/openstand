import type { Clef, ScaleNote } from '../music/scaleStaff'

const GLYPH = { treble: '\ue050', bass: '\ue062', filled: '\ue0a4', open: '\ue0a3' }
const ACCIDENTAL = { '-1': '\ue260', '0': '\ue261', '1': '\ue262' }
const LEAD = 4.6
const COLUMN = 3.6

interface ScaleStaffProps {
  notes: ScaleNote[]
  chordTones: boolean[] // filled heads; the notes in between are open
  clef: Clef
}

/** A scale in notation with its note names. Lengths are in staff spaces. */
export function ScaleStaff({ notes, chordTones, clef }: ScaleStaffProps) {
  const y = (step: number) => (8 - step) / 2
  const top = Math.min(-1.6, y(Math.max(...notes.map((n) => n.step))) - 1.2)
  const names = Math.max(5.4, y(Math.min(...notes.map((n) => n.step))) + 1) + 1.7
  const width = LEAD + notes.length * COLUMN
  const height = names + 0.6 - top
  return (
    <svg className="scale-staff" viewBox={`0 ${top} ${width} ${height}`} style={{ width: `${width}em` }} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((line) => (
        <line key={line} x1={0} x2={width} y1={line} y2={line} className="scale-staff-line" />
      ))}
      <text x={0.4} y={clef === 'treble' ? 3 : 1}>
        {GLYPH[clef]}
      </text>
      {notes.map(({ name, step, accidental }, i) => {
        const x = LEAD + i * COLUMN
        const ledgers: number[] = []
        for (let s = 10; s <= step; s += 2) ledgers.push(s)
        for (let s = -2; s >= step; s -= 2) ledgers.push(s)
        return (
          <g key={i}>
            {ledgers.map((s) => (
              <line key={s} x1={x - 0.4} x2={x + 1.5} y1={y(s)} y2={y(s)} className="scale-staff-ledger" />
            ))}
            {accidental !== null && (
              <text x={x - 1.25} y={y(step)}>
                {ACCIDENTAL[`${accidental}`]}
              </text>
            )}
            <text x={x} y={y(step)}>
              {chordTones[i] ? GLYPH.filled : GLYPH.open}
            </text>
            <text x={x + 0.54} y={names} className={chordTones[i] ? 'scale-staff-name scale-staff-tone' : 'scale-staff-name'}>
              {name.replace('b', '♭').replace('#', '♯')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
