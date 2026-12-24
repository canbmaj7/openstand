// Puts recorded instruments in place of the sound bank's own, for the parts heard most: a plucked double
// bass (GM program 32), the drum kit (GS kits 0 and 32: kick, snare, hi-hat, toms, ride, crash), a concert
// grand (program 0) and a nylon-string guitar (program 24).
// Everything else in those presets, and every other preset, stays as it was.
//
// The recordings are public domain (CC0): Meatbass by Karoryfer Samples, Virtuosity Drums by Versilian
// Studios and Karoryfer Samples, and Meta Nylon Guitar; the piano is the Salamander Grand by Alexander Holm
// (CC BY 3.0, credited in the README). Their addresses are in soundbank-src/recordings.txt; missing files are downloaded.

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

// ---- The piano: every third semitone where it is played most, three dynamics ----

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const octaveOf = (key) => Math.floor(key / 12) - 1
const PIANO_KEYS = [36, 42, ...Array.from({ length: 13 }, (_, i) => 48 + 3 * i), 90, 96]
const PIANO_LAYERS = [4, 7, 11]
const pianoFile = (key, layer) => `${encodeURIComponent(NAMES[key % 12])}${octaveOf(key)}v${layer}.flac`

// ---- The nylon guitar: fingers, then a light and a firm pick ----

const GUITAR_KEYS = Array.from({ length: 13 }, (_, i) => 40 + 3 * i)
const GUITAR_LAYERS = ['01Finger', '02Pick', '03Pick']
const STRINGS = [[64, 'HighE'], [59, 'B'], [55, 'G'], [50, 'D'], [45, 'A'], [40, 'LowE']]
const GUITAR_ZIP =
  'https://github.com/facebookincubator/Meta-open-sound/releases/download/meta-nylon-guitar-v1.0.0/meta-open-sound-meta-nylon-guitar-wav.zip'
const guitarFile = (key, layer) =>
  `INSGuitarNylon_String${STRINGS.find(([open]) => open <= key)[1]}_Vel${layer}_${NAMES[key % 12].replace('#', 's')}${octaveOf(key)}_01.wav`

// The guitar comes as one large archive; only the notes used are kept
function downloadGuitar() {
  const files = GUITAR_KEYS.flatMap((key) => GUITAR_LAYERS.map((layer) => guitarFile(key, layer)))
  if (files.every((file) => existsSync(`${DIR}/${file}`))) return
  const zip = `${DIR}/nylon-guitar.zip`
  if (!existsSync(zip)) execFileSync('curl', ['-sfL', '--retry', '3', '-o', zip, GUITAR_ZIP])
  execFileSync('unzip', ['-ojq', zip, ...files.map((file) => `*${file}`), '-d', DIR])
}

function download() {
  mkdirSync(DIR, { recursive: true })
  for (const url of readFileSync('soundbank-src/recordings.txt', 'utf8').split('\n').filter(Boolean)) {
    const file = `${DIR}/${url.split('/').pop()}`
    if (existsSync(file)) continue
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', `${file}.part`, url])
    renameSync(`${file}.part`, file) // never leave half a file behind
  }
  downloadGuitar()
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
export function centsOff(data, key) {
  const period = RATE / (440 * 2 ** ((key - 69) / 12))
  const from = Math.round(0.25 * RATE)
  const size = Math.round(0.5 * RATE)
  // Normalised, so that a note dying away doesn't favour the shorter lags
  const at = (lag) => {
    let sum = 0
    let energy = 0
    for (let i = from; i < from + size; i++) {
      sum += data[i] * data[i + lag]
      energy += data[i + lag] * data[i + lag]
    }
    return sum / Math.sqrt(energy || 1)
  }
  // The period, looked for `span` samples around `periods` times the expected one
  const measure = (expected, periods, span) => {
    const centre = expected * periods
    let best = 0
    let top = -Infinity
    for (let lag = Math.ceil(centre - span); lag <= centre + span; lag++) {
      const v = at(lag)
      if (v > top) [top, best] = [v, lag]
    }
    const [a, b, c] = [at(best - 1), top, at(best + 1)]
    return (best + (a - c) / (2 * (a - 2 * b + c))) / periods
  }
  // Several periods apart is finer than one, but the search must stay within half a period of the right
  // one, or it settles on a neighbour and the note comes out up to 60 cents off. So few periods first, then many.
  const many = Math.max(1, Math.floor(0.08 * (RATE / period)))
  const few = Math.min(many, 8)
  const rough = measure(period, few, period * few * (2 ** (60 / 1200) - 1))
  return 1200 * Math.log2(period / (many > few ? measure(rough, many, period * 0.4) : rough))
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

// A strung instrument: notes some semitones apart, each in layers brought to one level (velocity decides how loud)
function buildStrings(bank, name, { keys, files, bounds, seconds, release, gain }) {
  const instrument = new BasicInstrument()
  instrument.name = name
  bank.instruments.push(instrument)
  keys.forEach((key, i) => {
    const low = i === 0 ? 0 : Math.floor((keys[i - 1] + key) / 2) + 1
    const high = i === keys.length - 1 ? 127 : Math.floor((key + keys[i + 1]) / 2)
    const list = files(key).map((file, layer) => {
      const data = decode([[file, 1]], seconds(key))
      return [addSample(bank, `${name.slice(9)} ${key} ${layer}`, scale(data, (0.09 / rms(data)) * gain), key, centsOff(data, key))]
    })
    for (const z of velocityZones(list, bounds)) zone(instrument, z.sample, [low, high], z, [[RELEASE, timecents(release)]])
  })
  return instrument
}

const buildPiano = (bank, gain) =>
  buildStrings(bank, 'Recorded Piano', {
    keys: PIANO_KEYS,
    files: (key) => PIANO_LAYERS.map((layer) => pianoFile(key, layer)),
    bounds: [58, 82],
    seconds: (key) => (key > 80 ? 2 : 3.4),
    release: 0.35,
    gain,
  })

const buildGuitar = (bank, gain) =>
  buildStrings(bank, 'Recorded Guitar', {
    keys: GUITAR_KEYS,
    files: (key) => GUITAR_LAYERS.map((layer) => guitarFile(key, layer)),
    bounds: [80, 104],
    seconds: () => 3.2,
    release: 0.2,
    gain,
  })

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
const isProgram = (program) => (p) => !p.isGMGSDrum && p.bankMSB === 0 && p.bankLSB === 0 && p.program === program

function install(bank, gains) {
  const kit = buildKit(bank, (key) => gains?.kit[key] ?? 1)
  const keys = KIT.flatMap((p) => p.keys)
  for (const preset of bank.presets.filter(isKit)) {
    silenceKeys(preset, keys)
    preset.createZone(kit)
  }
  const melodic = { 32: buildBass(bank, () => gains?.[32] ?? 1), 0: buildPiano(bank, gains?.[0] ?? 1), 24: buildGuitar(bank, gains?.[24] ?? 1) }
  for (const [program, instrument] of Object.entries(melodic)) {
    for (const preset of bank.presets.filter(isProgram(Number(program)))) {
      while (preset.zones.length) preset.deleteZone(0)
      preset.globalZone.generators.length = 0
      preset.createZone(instrument)
    }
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
  const kit = {}
  for (const { keys } of KIT) kit[keys[0]] = play(9, keys[0], 90)
  const level = (program, keys, velocity) => {
    synth.programChange(0, program)
    return Math.exp(keys.reduce((sum, key) => sum + Math.log(play(0, key, velocity)), 0) / keys.length)
  }
  const levels = { 32: level(32, [31, 34, 38, 41, 45, 48], 90), 0: level(0, [52, 57, 62, 67, 72], 70), 24: level(24, [50, 55, 60, 65, 70], 80) }
  synth.destroy?.()
  return { kit, ...levels }
}

/** Replaces the bass and drums of a bank; `source` is the untouched bank as a file. */
export async function addRecordedSounds(bank, source) {
  download()
  const before = await loudness(source)
  const trial = SoundBankLoader.fromArrayBuffer(source.slice(0))
  install(trial, null)
  const after = await loudness(trial.writeSF2())
  const gains = { kit: {} }
  for (const program of [0, 24, 32]) gains[program] = before[program] / after[program]
  for (const key of Object.keys(before.kit)) gains.kit[key] = before.kit[key] / after.kit[key]
  console.log('gains', ...[32, 0, 24].map((p) => gains[p].toFixed(2)), Object.entries(gains.kit).map(([k, g]) => `${k}:${g.toFixed(2)}`).join(' '))
  install(bank, gains)
}
