// Finds out whether the microphone hears the band: plays a short chord and looks for it in what comes in.

export type Heard = 'clear' | 'leaks' | 'silent' // silent: nothing at all comes from the microphone

const TONES = [660, 990, 1485]
const SECONDS = 1.6
const WINDOW = 32768 // samples looked at, about three quarters of a second
const LOUDER = 4 // times as loud as the room at the same pitch (12 dB)
const FAINTEST = 3e-4 // below this (about -70 dB) the band is lost under any instrument

/** How loud one pitch is in the samples (its amplitude). */
export function toneLevel(samples: Float32Array, sampleRate: number, hz: number): number {
  const step = (2 * Math.PI * hz) / sampleRate
  let re = 0
  let im = 0
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / samples.length)) // a window, against spill from other pitches
    re += v * Math.cos(step * i)
    im += v * Math.sin(step * i)
  }
  return (4 * Math.hypot(re, im)) / samples.length
}

/** Compares the room before the chord with the room during it. */
export function judge(before: Float32Array, during: Float32Array, sampleRate: number): Heard {
  if (![before, during].some((part) => part.some((v) => Math.abs(v) > 1e-6))) return 'silent'
  const heard = TONES.filter((hz) => {
    const level = toneLevel(during, sampleRate, hz)
    return level > FAINTEST && level > LOUDER * toneLevel(before, sampleRate, hz)
  })
  // Two of the three, so that one hummed or played note doesn't count
  return heard.length >= 2 ? 'leaks' : 'clear'
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Plays the chord into `out` and listens. Takes about two and a half seconds. */
export async function checkHeadphones(ctx: AudioContext, mic: MediaStream, out: AudioNode): Promise<Heard> {
  await ctx.resume()
  const source = new MediaStreamAudioSourceNode(ctx, { mediaStream: mic })
  const ear = new AnalyserNode(ctx, { fftSize: WINDOW })
  // Some browsers only run what leads to the speaker; nothing is heard of it
  const mute = new GainNode(ctx, { gain: 0 })
  source.connect(ear).connect(mute).connect(ctx.destination)
  const listen = () => {
    const samples = new Float32Array(WINDOW)
    ear.getFloatTimeDomainData(samples)
    return samples
  }
  const full = (WINDOW / ctx.sampleRate) * 1000 + 100
  const chord = new GainNode(ctx, { gain: 0 })
  try {
    await wait(full)
    const before = listen()
    const start = ctx.currentTime + 0.02
    chord.gain.setValueAtTime(0, start)
    chord.gain.linearRampToValueAtTime(0.06, start + 0.04)
    chord.gain.setValueAtTime(0.06, start + SECONDS - 0.06)
    chord.gain.linearRampToValueAtTime(0, start + SECONDS)
    chord.connect(out)
    for (const frequency of TONES) {
      const tone = new OscillatorNode(ctx, { frequency })
      tone.connect(chord)
      tone.start(start)
      tone.stop(start + SECONDS)
    }
    // As late as the chord lasts, so that a slow Bluetooth output has begun by then
    await wait(SECONDS * 1000 - 60)
    return judge(before, listen(), ctx.sampleRate)
  } finally {
    source.disconnect()
    ear.disconnect()
    mute.disconnect()
    setTimeout(() => chord.disconnect(), 200)
  }
}
