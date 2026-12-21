// Puts recorded instruments in place of the sound bank's own, for the parts heard most: a plucked double
// bass (GM program 32) and the drum kit (GS kits 0 and 32: kick, snare, hi-hat, toms, ride, crash).
// Everything else in those presets, and every other preset, stays as it was.
//
// The recordings are public domain (CC0): Meatbass by Karoryfer Samples, and Virtuosity Drums by Versilian
// Studios and Karoryfer Samples. Their addresses are in soundbank-src/recordings.txt; missing files are downloaded.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import { BasicInstrument, BasicSample, SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core'

const DIR = 'soundbank-src/recordings'
const RATE = 44100
const MONO = 1

// SF2 generator numbers
const PAN = 17
const RELEASE = 38
const CHOKE_GROUP = 57
const ROOT_KEY = 58
const SCALE_TUNING = 56

const timecents = (seconds) => Math.round(1200 * Math.log2(seconds))

// ---- The drum kit: files by velocity layer (soft to hard), each a list of takes that alternate ----

const layers = (prefix, list, takes = 2) =>
  list.map((vl) => Array.from({ length: takes }, (_, i) => `${prefix}_vl${vl}_rr${i + 1}`))
const singles = (prefix, list) => list.map((pair) => pair.map((vl) => `${prefix}_vl${vl}`))

const KIT = [
  { keys: [36], take: layers('kick_snoff', [1, 2, 3, 4]), mics: { kickmic: 1, oh: 0.6, room: 0.35 }, seconds: 0.9 },
  { keys: [38], take: singles('snare_center', [[4, 5], [12, 13], [20, 21], [28, 29], [34, 35]]), mics: { snaremic: 0.8, oh: 0.9, room: 0.4 }, seconds: 0.9 },
  { keys: [40], take: singles('snare_rimshot', [[3, 4], [7, 8], [11, 12]]), mics: { snaremic: 0.8, oh: 0.9, room: 0.4 }, seconds: 0.9 },
  { keys: [37], take: singles('snare_crossstick', [[3, 4], [8, 9], [14, 15]]), mics: { snaremic: 0.6, oh: 1, room: 0.4 }, seconds: 0.5 },
  { keys: [42], take: layers('hh_closed', [1, 2, 3, 4]), mics: { oh: 1, room: 0.3 }, seconds: 0.45, pan: -120, choke: 1 },
  { keys: [44], take: layers('hh_pedal', [1, 2, 3]), mics: { oh: 1, room: 0.3 }, seconds: 0.45, pan: -120, choke: 1 },
  { keys: [46], take: layers('hh_open', [1, 2, 3, 4], 1), mics: { oh: 1, room: 0.3 }, seconds: 2.5, pan: -120, choke: 1 },
  { keys: [51], take: layers('ride_ride', [1, 2, 3]), mics: { oh: 1, room: 0.35 }, seconds: 4, pan: 130 },
  { keys: [53], take: layers('ride_bell', [1, 2, 3], 1), mics: { oh: 1, room: 0.35 }, seconds: 3.5, pan: 130 },
  { keys: [49], take: layers('crash_crash', [1, 2, 3], 1), mics: { oh: 1, room: 0.4 }, seconds: 4.5, pan: -60 },
  { keys: [47, 50], root: 48, take: singles('htom_center', [[4], [9], [14]]), mics: { oh: 1, room: 0.4 }, seconds: 1.6, pan: 60 },
  { keys: [45], take: singles('ltom_center', [[4], [9], [14]]), mics: { oh: 1, room: 0.4 }, seconds: 1.8, pan: 110 },
]

// ---- The bass: every third semitone, three dynamics ----

const BASS_NOTES = { a1: 33, c2: 36, eb2: 39, gb2: 42, a2: 45, c3: 48, eb3: 51, gb3: 54, a3: 57, c4: 60, c1: 24, eb1: 27, gb1: 30 }
const BASS_LAYERS = [1, 2, 3]
const BASS_SECONDS = 3.6

function download() {
  mkdirSync(DIR, { recursive: true })
  for (const url of readFileSync('soundbank-src/recordings.txt', 'utf8').split('\n').filter(Boolean)) {
    const file = `${DIR}/${url.split('/').pop()}`
    if (existsSync(file)) continue
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', `${file}.part`, url])
    renameSync(`${file}.part`, file) // never leave half a file behind
  }
}

function decode(files, seconds) {
  const inputs = files.flatMap(([file]) => ['-i', `${DIR}/${file}`])
  const mix =
    files.map(([, level], i) => `[${i}:a]aformat=sample_rates=${RATE}:channel_layouts=mono,volume=${level}[m${i}]`).join(';') +
    `;${files.map((_, i) => `[m${i}]`).join('')}amix=inputs=${files.length}:normalize=0[o]`
  const out = execFileSync('ffmpeg', ['-v', 'error', '-xerror', ...inputs, '-filter_complex', mix, '-map', '[o]', '-f', 'f32le', '-'], {
    maxBuffer: 1 << 28,
  })
  const all = new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength))
  // Start at the attack, with a millisecond of lead-in
  const peak = all.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  let start = all.findIndex((v) => Math.abs(v) > peak * 0.02)
  start = Math.max(0, start - Math.round(RATE * 0.001))
  const data = all.slice(start, start + Math.round(seconds * RATE))
  const fade = Math.round(Math.min(0.8, seconds / 3) * RATE)
  for (let i = Math.max(0, data.length - fade); i < data.length; i++) data[i] *= ((data.length - i) / fade) ** 2
  return data
}

const rms = (data, from = 0, seconds = 0.3) => {
  const end = Math.min(data.length, from + Math.round(seconds * RATE))
  let sum = 0
  for (let i = from; i < end; i++) sum += data[i] * data[i]
  return Math.sqrt(sum / Math.max(1, end - from))
}

const scale = (data, gain) => data.map((v) => v * gain)

// How far a note is from its pitch, in cents, from the period of its steady part
function centsOff(data, key) {
  const f = 440 * 2 ** ((key - 69) / 12)
  const from = Math.round(0.25 * RATE)
  const size = Math.round(0.5 * RATE)
  const periods = Math.max(1, Math.floor(f * 0.08)) // several periods apart: finer than one
  const centre = (RATE / f) * periods
  const at = (lag) => {
    let sum = 0
    for (let i = from; i < from + size; i++) sum += data[i] * data[i + lag]
    return sum
  }
  let best = 0
  let top = -Infinity
  const span = centre * (2 ** (60 / 1200) - 1)
  for (let lag = Math.floor(centre - span); lag <= centre + span; lag++) {
    const v = at(lag)
    if (v > top) [top, best] = [v, lag]
  }
  const [a, b, c] = [at(best - 1), top, at(best + 1)]
  const lag = best + (a - c) / (2 * (a - 2 * b + c))
  return 1200 * Math.log2(centre / lag)
}

// Splits 1-127 between the layers; inside a layer, takes alternate every few velocities, so that the
// engine's small changes of velocity also change the take (SF2 has no round robin)
function velocityZones(list, bounds) {
  const zones = []
  let low = 1
  list.forEach((takes, i) => {
    const high = i === list.length - 1 ? 127 : bounds[i]
    const step = takes.length > 1 ? 5 : 127
    for (let v = low, n = 0; v <= high; v += step, n++) zones.push({ min: v, max: Math.min(high, v + step - 1), sample: takes[n % takes.length] })
    low = high + 1
  })
  return zones
}

const evenBounds = (n) => Array.from({ length: n - 1 }, (_, i) => Math.round(40 + ((i + 1) * 80) / n))

function addSample(bank, name, data, key, cents = 0) {
  const sample = new BasicSample(name.slice(0, 20), RATE, key, Math.round(-cents), MONO, 0, 0)
  sample.setAudioData(data, RATE)
  bank.samples.push(sample)
  return sample
}

function zone(instrument, sample, [keyMin, keyMax], { min, max }, generators) {
  const z = instrument.createZone(sample)
  z.keyRange = { min: keyMin, max: keyMax }
  z.velRange = { min, max }
  for (const [type, value] of generators) z.setGenerator(type, value)
}

function buildBass(bank, gainFor) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Bass'
  bank.instruments.push(instrument)
  const notes = Object.entries(BASS_NOTES).sort((a, b) => a[1] - b[1])
  notes.forEach(([name, key], i) => {
    const range = [i === 0 ? 0 : key - 1, i === notes.length - 1 ? 127 : key + 1]
    const list = BASS_LAYERS.map((vl) =>
      // The middle dynamic is played most: two takes of it
      (vl === 2 ? [1, 2] : [1]).map((rr) => {
        const data = decode([[`${name}_vl${vl}_rr${rr}.wav`, 1]], BASS_SECONDS)
        // A few notes have a hard pluck and little body: those stay a bit softer rather than jump out
        const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
        const gain = Math.min((0.09 / rms(data)) * gainFor(key), 1.2 / peak)
        return addSample(bank, `bass ${name} ${vl}${rr}`, scale(data, gain), key, centsOff(data, key))
      }),
    )
    for (const z of velocityZones(list, [66, 100])) zone(instrument, z.sample, range, z, [[RELEASE, timecents(0.12)]])
  })
  return instrument
}

function buildKit(bank, gainFor) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Kit'
  bank.instruments.push(instrument)
  for (const piece of KIT) {
    const list = piece.take.map((takes) =>
      takes.map((take) => {
        const data = decode(Object.entries(piece.mics).map(([mic, level]) => [`${mic}_${take}.flac`, level]), piece.seconds)
        // Layers are brought to one level: velocity decides how loud, the layer only the tone
        return addSample(bank, take, scale(data, (0.1 / rms(data, 0, 0.12)) * gainFor(piece.keys[0])), piece.root ?? piece.keys[0])
      }),
    )
    for (const key of piece.keys) {
      for (const z of velocityZones(list, evenBounds(list.length))) {
        zone(instrument, z.sample, [key, key], z, [
          [RELEASE, timecents(4)], // drums ring out whatever the note length
          ...(piece.pan ? [[PAN, piece.pan]] : []),
          ...(piece.choke ? [[CHOKE_GROUP, piece.choke]] : []),
          ...(piece.root ? [[ROOT_KEY, piece.root]] : [[SCALE_TUNING, 0]]),
        ])
      }
    }
  }
  return instrument
}

// Plays the preset's old zones everywhere except on these keys
function silenceKeys(preset, keys) {
  const sorted = [...keys].sort((a, b) => a - b)
  for (const old of [...preset.zones]) {
    const lo = Math.max(0, old.keyRange.min)
    const hi = old.keyRange.max
    const parts = []
    let from = lo
    for (const key of sorted.filter((k) => k >= lo && k <= hi)) {
      if (key > from) parts.push([from, key - 1])
      from = key + 1
    }
    if (from <= hi) parts.push([from, hi])
    if (parts.length === 1 && parts[0][0] === lo && parts[0][1] === hi) continue
    for (const [min, max] of parts) {
      const sounds = old.instrument.zones.some((z) => Math.max(0, z.keyRange.min) <= max && z.keyRange.max >= min)
      if (!sounds) continue
      const part = preset.createZone(old.instrument)
      part.copyFrom(old)
      part.keyRange = { min, max }
    }
    preset.deleteZone(preset.zones.indexOf(old))
  }
}

const isKit = (p) => p.isGMGSDrum && (p.program === 0 || p.program === 32)
const isBass = (p) => !p.isGMGSDrum && p.bankMSB === 0 && p.bankLSB === 0 && p.program === 32

function install(bank, gains) {
  const kit = buildKit(bank, (key) => gains?.kit[key] ?? 1)
  const keys = KIT.flatMap((p) => p.keys)
  for (const preset of bank.presets.filter(isKit)) {
    silenceKeys(preset, keys)
    preset.createZone(kit)
  }
  const bass = buildBass(bank, () => gains?.bass ?? 1)
  for (const preset of bank.presets.filter(isBass)) {
    while (preset.zones.length) preset.deleteZone(0)
    preset.globalZone.generators.length = 0
    preset.createZone(bass)
  }
}

// ---- Loudness: the new sounds sit in the mix where the old ones did ----

async function loudness(buffer) {
  const synth = new SpessaSynthProcessor(RATE)
  await synth.ready
  synth.soundBankManager.addSoundBank(SoundBankLoader.fromArrayBuffer(buffer), 'main')
  const play = (channel, key, velocity) => {
    synth.stopAllChannels?.(true)
    const left = new Float32Array(RATE)
    const right = new Float32Array(RATE)
    synth.noteOn(channel, key, velocity)
    for (let i = 0; i < 17640; i += 128) synth.process(left, right, i, Math.min(128, 17640 - i))
    synth.noteOff(channel, key)
    // Let it die away before the next one
    const rest = new Float32Array(RATE * 5)
    for (let i = 0; i < rest.length; i += 128) synth.process(rest, rest, i, Math.min(128, rest.length - i))
    return Math.hypot(rms(left, 0, 0.35), rms(right, 0, 0.35))
  }
  synth.programChange(9, 32)
  synth.programChange(0, 32)
  const kit = {}
  for (const { keys } of KIT) kit[keys[0]] = play(9, keys[0], 90)
  const bass = [31, 34, 38, 41, 45, 48].map((key) => play(0, key, 90))
  synth.destroy?.()
  return { kit, bass: Math.exp(bass.reduce((sum, v) => sum + Math.log(v), 0) / bass.length) }
}

/** Replaces the bass and drums of a bank; `source` is the untouched bank as a file. */
export async function addRecordedSounds(bank, source) {
  download()
  const before = await loudness(source)
  const trial = SoundBankLoader.fromArrayBuffer(source.slice(0))
  install(trial, null)
  const after = await loudness(trial.writeSF2())
  const gains = { bass: before.bass / after.bass, kit: {} }
  for (const key of Object.keys(before.kit)) gains.kit[key] = before.kit[key] / after.kit[key]
  console.log('gains', gains.bass.toFixed(2), Object.entries(gains.kit).map(([k, g]) => `${k}:${g.toFixed(2)}`).join(' '))
  install(bank, gains)
}
