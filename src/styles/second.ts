// A second harmony instrument for the styles that are never played with one: an organ under the
// guitar in reggae, a scratching guitar next to the electric piano in soul and funk. It stays in the
// background and has a volume of its own.

import type { ByChordLength, CompHit, CompPart } from './types'

const held: ByChordLength<CompHit[]> = { '4': [[[0, 3.85]]], '3': [[[0, 2.85]]], '2': [[[0, 1.85]]], '1': [[[0, 0.85]]] }
const backbeat: ByChordLength<CompHit[]> = { '4': [[[1, 0.18], [3, 0.18]]], '3': [[[1, 0.18], [2, 0.18]]], '2': [[[1, 0.18]]], '1': [[[0.5, 0.18]]] }
const offbeats: ByChordLength<CompHit[]> = { '4': [[[0.5, 0.2], [1.5, 0.2], [2.5, 0.2], [3.5, 0.2]]], '2': [[[0.5, 0.2], [1.5, 0.2]]], '1': [[[0.5, 0.2]]] }

const organ: CompPart = { program: 16, voicing: 'close', velocity: [48, 56], rhythms: held }
const rockOrgan: CompPart = { ...organ, program: 18, velocity: [42, 50] }
const scratch: CompPart = { program: 27, voicing: 'guitar', velocity: [58, 70], rhythms: backbeat }

export const SECOND: Record<string, CompPart> = {
  // The bubble: the organ answers itself between the guitar's off-beats
  reggae: {
    ...organ,
    rhythms: {
      '4': [[0.5, 1.5, 2.5, 3.5].flatMap((at): CompHit[] => [[at, 0.2], [at + 0.25, 0.15, 40]])],
      '2': [[0.5, 1.5].flatMap((at): CompHit[] => [[at, 0.2], [at + 0.25, 0.15, 40]])],
      '1': [[[0.5, 0.2], [0.75, 0.15, 40]]],
    },
  },
  ska: { ...scratch, voicing: 'close', rhythms: offbeats },
  funk: {
    ...scratch,
    voicing: 'close',
    rhythms: {
      '4': [
        [[0.5, 0.12], [0.75, 0.12, 50], [1.5, 0.12], [2.25, 0.12, 50], [2.5, 0.12], [3.5, 0.12]],
        [[0.75, 0.12], [1.5, 0.12], [1.75, 0.12, 50], [2.75, 0.12], [3.25, 0.12, 50], [3.5, 0.12]],
      ],
      '2': [[[0.5, 0.12], [0.75, 0.12, 50], [1.5, 0.12]]],
      '1': [[[0.5, 0.12]]],
    },
  },
  soul: scratch,
  'pop-rock': {
    ...scratch,
    program: 25,
    rhythms: {
      '4': [[[0, 0.9], [1, 0.45], [1.5, 0.45, 52], [2.5, 0.45, 54], [3, 0.45], [3.5, 0.45, 52]]],
      '2': [[[0, 0.9], [1, 0.45], [1.5, 0.45, 52]]],
      '1': [[[0, 0.45], [0.5, 0.45, 52]]],
    },
  },
  country: { program: 0, voicing: 'close', velocity: [48, 58], rhythms: backbeat },
  disco: { ...organ, program: 48, velocity: [44, 52] },
  rock: rockOrgan,
  'slow-rock': organ,
  'rock-12-8': rockOrgan,
  shuffle: rockOrgan,
  'slow-blues': organ,
  gospel: organ,
  'long-notes': { ...organ, program: 48, velocity: [30, 36] },
}
