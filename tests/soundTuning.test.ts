import { readFileSync } from 'node:fs'
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core'
import { expect, test } from 'vitest'

const RATE = 44100

// How far the fundamental is from the key, in cents: the strongest frequency within 1.5 semitones
function centsOff(sound: Float32Array, key: number): number {
  const power = (cents: number) => {
    const w = (2 * Math.PI * 440 * 2 ** ((key - 69 + cents / 100) / 12)) / RATE
    let re = 0
    let im = 0
    for (let i = 0; i < sound.length; i += 2) {
      const v = sound[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / sound.length))
      re += v * Math.cos(w * i)
      im += v * Math.sin(w * i)
    }
    return re * re + im * im
  }
  let best = 0
  for (let c = -150; c <= 150; c += 5) if (power(c) > power(best)) best = c
  return best
}

// Tuning values once came out up to 60 cents wrong above F#4
test.each([
  ['piano', 0, [48, 60, 66, 69, 72, 75, 78, 81, 84, 90, 96]],
  ['nylon-guitar', 24, [60, 64, 67, 70, 73, 76]],
  ['steel-guitar', 25, [52, 58, 64, 67, 70, 73, 76]],
  ['jazz-guitar', 26, [54, 57, 60, 63, 66, 69, 72, 75]],
  ['electric-pianos', 4, [50, 55, 59, 62, 65, 68, 71, 76, 81]],
  ['vibraphone', 11, [55, 57, 60, 62, 65, 67, 69, 71, 74, 77, 79, 81, 84]],
  ['organs', 16, [48, 51, 55, 58, 60, 63, 67, 70, 72, 76]],
])('the recorded %s is in tune at every dynamic', async (file, program, keys) => {
  const synth = new SpessaSynthProcessor(RATE)
  await synth.ready
  synth.soundBankManager.addSoundBank(SoundBankLoader.fromArrayBuffer(new Uint8Array(readFileSync(`public/soundfonts/${file}.sf3`)).buffer), 'main')
  synth.programChange(0, program)
  const play = (samples: number) => {
    const left = new Float32Array(samples)
    const right = new Float32Array(samples)
    for (let i = 0; i < samples; i += 128) synth.process(left, right, i, Math.min(128, samples - i))
    return left
  }
  for (const key of keys) {
    for (const velocity of [45, 70, 115]) {
      synth.noteOn(0, key, velocity)
      const sound = play(RATE * 0.75).subarray(RATE * 0.15)
      synth.noteOff(0, key)
      play(RATE)
      expect(Math.abs(centsOff(sound, key)), `key ${key}, velocity ${velocity}`).toBeLessThanOrEqual(15)
    }
  }
  synth.destroy()
}, 60_000)
