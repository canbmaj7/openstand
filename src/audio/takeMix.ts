// A take made with headphones keeps the player and the band apart, so their loudness and timing can be set afterwards.

export interface TakeMix {
  balance: number // dB: above zero the player is louder than the band, below it the band is
  shift: number // ms: above zero the player is moved earlier
}

export const NO_MIX: TakeMix = { balance: 0, shift: 0 }
export const BALANCE_RANGE = 18
export const SHIFT_RANGE = 250

export const isMixed = ({ balance, shift }: TakeMix) => balance !== 0 || shift !== 0

type Channels = readonly Float32Array[]

/** Left and right of the two together; turned down as a whole if they would clip. */
export function mixParts(player: Channels, band: Channels, rate: number, { balance, shift }: TakeMix): [Float32Array, Float32Array] {
  const ahead = Math.round((shift / 1000) * rate)
  const length = Math.max(band[0].length, player[0].length - ahead)
  const gain = (dB: number) => 10 ** (dB / 20)
  const [you, them] = [gain(balance / 2), gain(-balance / 2)]
  let peak = 0
  const sides = [0, 1].map((side) => {
    const out = new Float32Array(length)
    const p = player[side] ?? player[0]
    const b = band[side] ?? band[0]
    for (let i = 0; i < length; i++) {
      out[i] = (p[i + ahead] ?? 0) * you + (b[i] ?? 0) * them
      peak = Math.max(peak, Math.abs(out[i]))
    }
    return out
  })
  if (peak > 0.99) for (const side of sides) for (let i = 0; i < length; i++) side[i] *= 0.99 / peak
  return [sides[0], sides[1]]
}

/** 16-bit stereo WAV. */
export function encodeWav([left, right]: [Float32Array, Float32Array], rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + left.length * 4)
  const view = new DataView(bytes.buffer)
  const text = (at: number, s: string) => [...s].forEach((c, i) => (bytes[at + i] = c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, bytes.length - 8, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, left.length * 4, true)
  const sample = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)
  for (let i = 0; i < left.length; i++) {
    view.setInt16(44 + i * 4, sample(left[i]), true)
    view.setInt16(46 + i * 4, sample(right[i]), true)
  }
  return bytes
}

const RATE = 44100

/** Decodes the two parts once and gives back a function that mixes them. */
export async function openParts(parts: { player: Blob; band: Blob }): Promise<(mix: TakeMix) => Blob> {
  const ctx = new OfflineAudioContext(2, 1, RATE)
  const read = async (blob: Blob) => {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
    return Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i))
  }
  const [player, band] = await Promise.all([read(parts.player), read(parts.band)])
  return (mix) => new Blob([encodeWav(mixParts(player, band, RATE, mix), RATE)], { type: 'audio/wav' })
}
