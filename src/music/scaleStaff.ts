// Where the notes of a scale sit on a staff, one octave up to the root again.

export type Clef = 'treble' | 'bass'

export interface ScaleNote {
  name: string
  step: number // letter steps above the bottom line; 8 is the top line
  accidental: -1 | 0 | 1 | null // null: nothing is written
}

const LETTERS = 'CDEFGAB'
const NATURALS = [0, 2, 4, 5, 7, 9, 11]
const BOTTOM: Record<Clef, number> = { treble: 30, bass: 18 } // E4 and G2, in letter steps
const LOWEST_ROOT: Record<Clef, number> = { treble: 57, bass: 40 } // A3 and E2: at most two ledger lines

export function scaleOnStaff(root: number, intervals: readonly number[], names: readonly string[], clef: Clef): ScaleNote[] {
  const lowest = LOWEST_ROOT[clef]
  const from = lowest + ((((root - lowest) % 12) + 12) % 12)
  const written = new Map<number, number>() // the last accidental on each line and space
  return [...intervals, 12].map((interval, i) => {
    const name = names[i] ?? names[0]
    const letter = LETTERS.indexOf(name[0])
    const alter = (name.endsWith('#') ? 1 : name.length > 1 ? -1 : 0) as -1 | 0 | 1
    const step = Math.round((from + interval - alter - NATURALS[letter]) / 12 - 1) * 7 + letter - BOTTOM[clef]
    const accidental = (written.get(step) ?? 0) === alter ? null : alter
    written.set(step, alter)
    return { name, step, accidental }
  })
}
