/** The GS kit played with brushes. */
export const BRUSH_KIT = 40

// Readable drum names used in style files, mapped to General MIDI notes
export const DRUM_NOTES = {
  kick: 36,
  sidestick: 37,
  snare: 38,
  clap: 39,
  snare2: 40,
  brushSwirl: 40, // on the brush kit only: the wires going round on the snare, for as long as the note
  tomLow: 45,
  hhClosed: 42,
  hhPedal: 44,
  hhOpen: 46,
  tomMid: 47,
  tomHigh: 50,
  crash: 49,
  ride: 51,
  rideBell: 53,
  tambourine: 54,
  cowbell: 56,
  bongoHigh: 60,
  bongoLow: 61,
  congaMute: 62,
  congaHigh: 63,
  congaLow: 64,
  timbaleHigh: 65,
  timbaleLow: 66,
  agogoHigh: 67,
  agogoLow: 68,
  cabasa: 69,
  shaker: 70,
  guiroShort: 73,
  guiroLong: 74,
  claves: 75,
  triangleMute: 80,
  triangleOpen: 81,
} as const

export type DrumName = keyof typeof DRUM_NOTES
