// Chords to write with one tap: those that belong to the key, and those the tune already has.

import type { Chart } from './chart'
import { keyPrefersFlats, noteName, parseChord } from './chords'
import { barToInput } from './notation'

const MAJOR: [number, string][] = [[0, '^7'], [2, '-7'], [4, '-7'], [5, '^7'], [7, '7'], [9, '-7'], [11, 'h7']]
// The five chord is a dominant, as it is nearly always played
const MINOR: [number, string][] = [[0, '-7'], [2, 'h7'], [3, '^7'], [5, '-7'], [7, '7'], [8, '^7'], [10, '7']]

const LETTERS = 'CDEFGAB'
const NATURAL = [0, 2, 4, 5, 7, 9, 11]

/** A note of a scale by its place in it, so that each has a letter of its own: Cb in Gb, not B. */
function spelled(tonic: string, place: number, pc: number): string {
  const letter = (LETTERS.indexOf(tonic[0]) + place) % 7
  const off = ((pc - NATURAL[letter] + 18) % 12) - 6
  return LETTERS[letter] + (off < 0 ? 'b' : '#').repeat(Math.abs(off))
}

const written = (symbol: string) => barToInput([{ symbol, beats: 4 }], [4, 4])

export function chordsOfKey({ key, minor }: Pick<Chart, 'key' | 'minor'>): string[] {
  const flats = keyPrefersFlats(minor ? (key + 3) % 12 : key)
  const tonic = noteName(key, flats)
  return (minor ? MINOR : MAJOR).map(([step, quality], i) => written(spelled(tonic, i, (key + step) % 12) + quality))
}

/** The chords of the tune that are not of its key, the most used first. */
export function chordsOfTune(chart: Chart, most = 8): string[] {
  const count = new Map<string, number>()
  for (const { chords } of chart.bars) {
    for (const { symbol } of chords) if (symbol && parseChord(symbol)) count.set(symbol, (count.get(symbol) ?? 0) + 1)
  }
  const ofKey = new Set(chordsOfKey(chart))
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([symbol]) => written(symbol))
    .filter((name) => !ofKey.has(name))
    .slice(0, most)
}
