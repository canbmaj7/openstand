// The sound bank comes in a few files, so a tune waits only for the instruments it plays.
// scripts/split-soundbank.mjs cuts the bank along these lines; every preset is in exactly one file.

export interface SoundFile {
  name: string
  programs: number[] // General MIDI programs
  kits: number[] // GS drum kits
}

export const SOUND_FILES: SoundFile[] = [
  { name: 'piano', programs: [0], kits: [] },
  { name: 'double-bass', programs: [32], kits: [] },
  { name: 'drums', programs: [], kits: [0, 32] },
  { name: 'keys', programs: [1, 2, 3, 4, 5, 6, 7, 11, 16, 17, 18, 19, 21], kits: [] },
  { name: 'nylon-guitar', programs: [24], kits: [] },
  { name: 'guitars', programs: [25, 26, 27, 28, 29, 30, 31], kits: [] },
  { name: 'basses', programs: [33, 34, 35, 36, 37, 38, 39], kits: [] },
  { name: 'ensemble', programs: [48, 49, 52, 56, 61, 65, 66, 89], kits: [] },
  { name: 'more-drums', programs: [], kits: [8, 16, 24, 25, 40, 48] },
]

// A small file that lets a new visitor hear a swing trio within a few seconds: the same recordings, each note
// at the one dynamic it is played at most, and the drums a jazz drummer sits at. The full files take over
// between songs as soon as they are in; someone who has those already never uses this one.
export const OPENING = 'opening'
export const OPENING_PROGRAMS = [0, 32]
export const OPENING_KITS = [0, 32]
// Kick, cross-stick, snare, hi-hat, toms, crash, ride, and the metronome's two pitches
export const OPENING_DRUM_NOTES = [33, 34, 36, 37, 38, 42, 44, 45, 46, 47, 49, 50, 51]

// Not used here: public/soundfonts/openstand.sf3, the single file of the versions before these. Browsers that
// kept such a version still ask for it, so no published file is ever removed.
