import type { CSSProperties, ReactNode } from 'react'
import type { MelodyNote } from '../music/chart'
import { accidentals, beamGroups, BOTTOM_LINE, MIDDLE_LINE as MIDDLE, staffHeight, TOP_LINE, signatureSteps, spellNote, staffItems, tripletGroups, type StaffItem, type StaffRange } from '../music/melody'

// Lengths are in staff spaces (1em = one space), across the bar in percent of its width

const G = {
  clef: '\ue050',
  heads: { 4: '\ue0a2', 2: '\ue0a3', 1: '\ue0a4' } as Record<number, string>,
  rests: { 4: '\ue4e3', 2: '\ue4e4', 1: '\ue4e5', 0.5: '\ue4e6', 0.25: '\ue4e7', 0.125: '\ue4e8' } as Record<number, string>,
  flags: { 0.5: ['\ue240', '\ue241'], 0.25: ['\ue242', '\ue243'], 0.125: ['\ue244', '\ue245'] } as Record<number, [string, string]>,
  accidentals: { '-2': '\ue264', '-1': '\ue260', '0': '\ue261', '1': '\ue262', '2': '\ue263' } as Record<string, string>,
  dot: '\ue1e7',
  three: '\ue883',
}
const HEAD = 1.08 // width of a notehead
const STEM = 3.4

const em = (n: number) => `${Math.round(n * 1000) / 1000}em`

function Glyph({ x = 0, y, children, size = 4 }: { x?: number; y: number; children: string; size?: number }) {
  return (
    <text x={em(x / size)} y={em(y / size)} style={{ fontSize: `${size}em` }}>
      {children}
    </text>
  )
}

/** Moves what is inside to a moment of the bar, and by some spaces from there. */
function At({ pct, dx = 0, children }: { pct: number; dx?: number; children: ReactNode }) {
  return (
    <svg x={`${pct}%`} overflow="visible">
      {dx ? (
        <svg x={em(dx)} overflow="visible">
          {children}
        </svg>
      ) : (
        children
      )}
    </svg>
  )
}

interface MelodyStaffProps {
  notes: readonly MelodyNote[]
  barBeats: number
  pulse: number
  signature: number
  range: StaffRange
  lead: boolean // starts a row: clef and key signature
  tieIn: boolean
  tieOut: boolean
}

export function MelodyStaff({ notes, barBeats, pulse, signature, range, lead, tieIn, tieOut }: MelodyStaffProps) {
  const yOf = (step: number) => range.above + (TOP_LINE - step) / 2
  const items = staffItems(notes, barBeats)
  const accs = accidentals(items, signature)
  const pct = (item: StaffItem) => (item.at / barBeats) * 100
  const stepOf = (item: StaffItem) => spellNote(item.note!.pitch, item.note!.fifths).step

  // Beamed notes share a stem direction and a level beam
  const beams = beamGroups(items, pulse).map((group) => {
    const steps = group.map((i) => stepOf(items[i]))
    const up = steps.reduce((a, b) => a + b, 0) / steps.length < MIDDLE
    const y = up ? yOf(Math.max(...steps)) - STEM : yOf(Math.min(...steps)) + STEM
    return { group, up, y }
  })
  const beamOf = new Map(beams.flatMap((beam) => beam.group.map((i) => [i, beam] as const)))

  const ties: { from: number; to: number; y: number; under: boolean }[] = []
  items.forEach((item, i) => {
    if (!item.note || !item.tied) return
    const step = stepOf(item)
    const under = step < MIDDLE
    const y = yOf(step) + (under ? 0.75 : -0.75)
    if (i > 0 && items[i - 1].note) ties.push({ from: pct(items[i - 1]), to: pct(item), y, under })
    else if (i === 0 && tieIn) ties.push({ from: -7, to: 0, y, under })
  })
  const last = items[items.length - 1]
  if (tieOut && last?.note) {
    const step = stepOf(last)
    ties.push({ from: pct(last), to: 103, y: yOf(step) + (step < MIDDLE ? 0.75 : -0.75), under: step < MIDDLE })
  }

  return (
    <span className="melody" style={{ '--staff-h': staffHeight(range) } as CSSProperties} aria-hidden="true">
      <svg className="melody-lines" width="100%" height="100%">
        {[0, 1, 2, 3, 4].map((l) => (
          <line key={l} x1="0" x2="100%" y1={em(range.above + l)} y2={em(range.above + l)} />
        ))}
        {lead && (
          <>
            <Glyph x={0.4} y={range.above + 3}>
              {G.clef}
            </Glyph>
            {signatureSteps(signature).map((step, i) => (
              <Glyph key={i} x={2.9 + i * 0.95} y={yOf(step)}>
                {G.accidentals[String(Math.sign(signature))]}
              </Glyph>
            ))}
          </>
        )}
      </svg>
      <svg className="melody-notes" width="100%" height="100%" overflow="visible">
        {items.map((item, i) => {
          const { base, dots } = item.value
          if (!item.note) {
            const whole = item.beats >= barBeats - 0.02
            return (
              <At key={i} pct={whole ? 45 : pct(item)}>
                <Glyph y={range.above + (whole || base === 4 ? 1 : 2)}>{G.rests[whole ? 4 : base]}</Glyph>
                {dots > 0 && !whole && (
                  <Glyph x={1.2} y={range.above + 1.5}>
                    {G.dot}
                  </Glyph>
                )}
              </At>
            )
          }
          const step = stepOf(item)
          const y = yOf(step)
          const beam = beamOf.get(i)
          const up = beam?.up ?? step < MIDDLE
          const tip = beam?.y ?? (up ? y - STEM : y + STEM)
          const ledgers: number[] = []
          for (let s = TOP_LINE + 2; s <= step; s += 2) ledgers.push(s)
          for (let s = BOTTOM_LINE - 2; s >= step; s -= 2) ledgers.push(s)
          const acc = accs[i]
          return (
            <At key={i} pct={pct(item)}>
              {ledgers.map((s) => (
                <line key={s} x1={em(-0.35)} x2={em(HEAD + 0.35)} y1={em(yOf(s))} y2={em(yOf(s))} />
              ))}
              {acc !== null && (
                <Glyph x={acc === 1 ? -1.35 : acc === -2 ? -1.4 : -0.95} y={y}>
                  {G.accidentals[String(acc)] ?? ''}
                </Glyph>
              )}
              <Glyph y={y}>{G.heads[base] ?? G.heads[1]}</Glyph>
              {dots > 0 && (
                <Glyph x={HEAD + 0.3} y={step % 2 === 0 ? y - 0.5 : y}>
                  {G.dot}
                </Glyph>
              )}
              {base < 4 && <line className="melody-stem" x1={em(up ? HEAD - 0.06 : 0.06)} x2={em(up ? HEAD - 0.06 : 0.06)} y1={em(y + (up ? -0.15 : 0.15))} y2={em(tip)} />}
              {!beam && G.flags[base] && (
                <Glyph x={up ? HEAD - 0.1 : 0} y={tip}>
                  {G.flags[base][up ? 0 : 1]}
                </Glyph>
              )}
            </At>
          )
        })}
        {beams.map(({ group, up, y }, b) => {
          const levels = [0.5, 0.25, 0.125]
          const x = (i: number) => `${pct(items[i])}%`
          return (
            <svg key={b} x={em(up ? HEAD - 0.06 : 0.06)} overflow="visible" className="melody-beams">
              {levels.flatMap((level, l) => {
                const dy = y + (up ? 1 : -1) * (0.25 + l * 0.75)
                const on = (k: number) => group[k] !== undefined && items[group[k]].value.base <= level
                return group.map((i, k) => {
                  if (!on(k)) return null
                  if (on(k + 1)) return <line key={`${l}-${k}`} x1={x(i)} x2={x(group[k + 1])} y1={em(dy)} y2={em(dy)} />
                  if (on(k - 1)) return null
                  // Alone at this level: a stub towards its neighbour
                  return (
                    <svg key={`${l}-${k}`} x={x(i)} overflow="visible">
                      <line x1="0" x2={em(k > 0 ? -1 : 1)} y1={em(dy)} y2={em(dy)} />
                    </svg>
                  )
                })
              })}
            </svg>
          )
        })}
        {tripletGroups(items).map((group, g) => {
          const first = items[group[0]]
          const end = items[group[group.length - 1]]
          const beam = beamOf.get(group[0])
          const notesIn = group.filter((i) => items[i].note).map((i) => yOf(stepOf(items[i])))
          const top = Math.min(range.above, ...notesIn.map((y) => y - (beam && !beam.up ? 0.9 : STEM + 0.3)))
          return (
            <At key={g} pct={(pct(first) + pct(end)) / 2}>
              <Glyph y={beam && !beam.up ? beam.y + 1.7 : top - 0.2} size={3.2}>
                {G.three}
              </Glyph>
            </At>
          )
        })}
        {ties.map(({ from, to, y, under }, i) => (
          <svg key={i} x={`${from}%`} y={em(under ? y : y - 0.8)} width={`${to - from}%`} height={em(0.8)} viewBox="0 0 100 10" preserveAspectRatio="none" overflow="visible">
            <path className="melody-tie" vectorEffect="non-scaling-stroke" d={under ? 'M12 0Q55 18 100 0' : 'M12 10Q55 -8 100 10'} />
          </svg>
        ))}
      </svg>
    </span>
  )
}
