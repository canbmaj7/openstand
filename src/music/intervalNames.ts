// Notes named by what they are to the root: the seventh of C is Bb, never A#.

const LETTERS = 'CDEFGAB'
const NATURALS = [0, 2, 4, 5, 7, 9, 11]
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/** The note some semitones above the root, on the letter `steps` above the root's. A double flat or sharp is written as the plain note. */
export function noteAbove(root: string, semitones: number, steps: number): string {
  const letter = LETTERS.indexOf(root[0])
  const accidental = [...root.slice(1)].reduce((sum, c) => sum + (c === '#' ? 1 : c === 'b' ? -1 : 0), 0)
  const pc = (((NATURALS[letter] + accidental + semitones) % 12) + 12) % 12
  const to = (letter + steps) % 7
  const off = ((pc - NATURALS[to] + 18) % 12) - 6
  if (Math.abs(off) > 1) return (off < 0 || accidental < 0 ? FLATS : SHARPS)[pc]
  return LETTERS[to] + (off === 1 ? '#' : off === -1 ? 'b' : '')
}

//                     R b9 9 b3 3 4 b5 5 b6 6 b7 7
const STEPS_FLAT = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]

/** Names for a scale's notes. A scale of seven has every letter once; others go by the intervals. */
export function scaleSpelling(root: string, intervals: readonly number[]): string[] {
  const has = (n: number) => intervals.includes(n)
  return intervals.map((semitones, i) => {
    let steps = STEPS_FLAT[semitones % 12]
    if (intervals.length === 7) steps = i
    else if (semitones === 6 && !has(5)) steps = 3 // #11
    else if (semitones === 8 && !has(7) && has(4) && !has(3)) steps = 4 // #5
    return noteAbove(root, semitones, steps)
  })
}

/** Names for chord tones, given in semitones above the root (9 and up from the octave: 14 is the ninth). */
export function toneSpelling(root: string, tones: readonly number[], sharpFive: boolean): string[] {
  return tones.map((tone) => {
    const steps = tone === 15 ? 1 : tone === 18 ? 3 : tone % 12 === 8 && sharpFive ? 4 : STEPS_FLAT[tone % 12]
    return noteAbove(root, tone, steps)
  })
}
