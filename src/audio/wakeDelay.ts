// A Bluetooth speaker sleeps when nothing plays, and swallows the first beats while it wakes up. The player
// can ask for a moment of sound too quiet to hear before the count-in.

const KEY = 'openstand:wake-delay'

export const WAKE_DELAYS = [0, 500, 1000, 1500, 2000, 3000] as const // ms

export const parseWakeDelay = (value: string | null): number => WAKE_DELAYS.find((ms) => String(ms) === value) ?? 0

export function loadWakeDelay(): number {
  try {
    return parseWakeDelay(localStorage.getItem(KEY))
  } catch {
    return 0
  }
}

export function saveWakeDelay(ms: number): void {
  try {
    localStorage.setItem(KEY, String(ms))
  } catch {
    // Storage may be disabled in private browsing
  }
}

/** Noise at -66 dB for a while: silence alone does not wake every speaker. */
export function wakeSpeaker(ctx: AudioContext, ms: number): void {
  const buffer = new AudioBuffer({ length: Math.ceil((ctx.sampleRate * ms) / 1000), sampleRate: ctx.sampleRate })
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.0005
  const noise = new AudioBufferSourceNode(ctx, { buffer })
  noise.connect(ctx.destination)
  noise.start()
}
