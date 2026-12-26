// Puts recorded instruments in place of the sound bank's own, for the parts heard most: a plucked double
// bass (GM program 32), the drum kit (GS kits 0 and 32: kick, snare, hi-hat, toms, ride, crash), a concert
// grand (program 0), a nylon-string, a steel-string and an archtop guitar (programs 24, 25 and 26), a Rhodes
// (program 4), a vibraphone (program 11) and brushes on a snare drum (GS kit 40). The drawbar organ (program 16)
// is recorded from setBfree, a model of a tonewheel organ and its rotating speaker, not from the real thing.
// Everything else in those presets, and every other preset, stays as it was.
//
// The recordings are public domain (CC0): Meatbass by Karoryfer Samples, Virtuosity Drums by Versilian
// Studios and Karoryfer Samples, Shinyguitar and Big Rusty Drums by Karoryfer Samples, Meta Nylon and Steel
// Guitar, the vibraphone of the Versilian Community Sample Library, and the organ of the FreePats project; the piano is the Salamander Grand by Alexander Holm (CC BY 3.0) and the Rhodes jRhodes3d by Jeff Learman
// (CC BY 4.0), both credited in the README. Their addresses are in soundbank-src/recordings.txt, with a name of our
// own where theirs is taken; missing files are downloaded.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import { BasicInstrument, BasicSample, SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core'

const DIR = 'soundbank-src/recordings'
const RATE = 44100
const MONO = 1

// SF2 generator numbers
const PAN = 17
const ATTACK = 34
const RELEASE = 38
const CHOKE_GROUP = 57
const ROOT_KEY = 58
const SCALE_TUNING = 56
const SAMPLE_MODES = 54
const LOOPED = 1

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
const META = 'https://github.com/facebookincubator/Meta-open-sound/releases/download'
const GUITAR_ZIP = `${META}/meta-nylon-guitar-v1.0.0/meta-open-sound-meta-nylon-guitar-wav.zip`
const STEEL_ZIP = `${META}/meta-steel-guitar-v1.0.1/meta-open-sound-meta-steel-guitar-wav.zip`
const guitarFile = (key, layer) =>
  `INSGuitarNylon_String${STRINGS.find(([open]) => open <= key)[1]}_Vel${layer}_${NAMES[key % 12].replace('#', 's')}${octaveOf(key)}_01.wav`

const STEEL_LAYERS = ['01', '02', '03']
const steelFile = (key, layer) => guitarFile(key, layer).replace('Nylon', 'Steel')

// ---- The archtop: pickup and microphone of the same stroke, for some air and wood ----

const FLATS = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
const ARCHTOP_KEYS = [40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75]
const archtopFiles = (key, layer) =>
  [1, 2].map((take) => {
    const name = `${FLATS[key % 12]}${octaveOf(key)}_vl${layer}_rr${take}`
    return [[`${name}_2.wav`, 1], [`${name}_1.wav`, 0.56]]
  })

// ---- The Rhodes: 5 is the softest stroke, and the high keys were recorded at fewer strengths ----

const RHODES_KEYS = [35, 40, 45, 50, 55, 59, 62, 65, 71, 76, 81, 86]
const rhodesFiles = (key) =>
  (key < 71 ? [5, 4, 3, 2] : [5, 4, 4, 2]).map((layer) => `A_${String(key).padStart(3, '0')}__${encodeURIComponent(NAMES[key % 12])}${octaveOf(key)}_${layer}.flac`)

// ---- The vibraphone: soft mallets, then hard ones. The files are named an octave below what sounds ----

const VIBES = { A2: 57, C3: 60, E3: 64, G3: 67, B3: 71, D4: 74, F4: 77, A4: 81, C5: 84, E5: 88 }
const vibesFiles = (key) => {
  const [name] = Object.entries(VIBES).find(([, sounds]) => sounds === key)
  return ['soft_v2', 'hard_v2', 'hard_v3'].map((layer) => `Vibes_${layer.replace('_', `_${name}_`)}_rr1_Main.wav`)
}

// ---- The organ: every fourth semitone, held for some turns of the speaker and then looped. The rock organ of
// the same project was tried and left out: its speaker turns so fast that the notes lose their pitch ----

const ORGAN_RANGE = [36, 84]
const ORGAN_FOLDER = 'DrawbarOrganEmulation'
const ORGAN_VERSION = '20190712'
const ORGAN = `${ORGAN_FOLDER}-SFZ-${ORGAN_VERSION}`
const ORGAN_URL = `https://freepats.zenvoid.org/Organ/${ORGAN_FOLDER}/${ORGAN}.tar.xz`

// ---- The brushes: taps from soft to hard, and the wires going round on the head ----

const BRUSH_KIT = 40
const TAP = 38
const SWIRL = 40
const TAPS = [2, 4, 6, 8].map((vl) => [1, 2, 3].map((rr) => Object.entries({ oh: 1, top: 0.6, btm: 0.5 }).map(([mic, level]) => [`brush_${mic}_vl${vl}_rr${rr}.flac`, level])))
const SWIRLS = [1, 2, 3, 4].map((rr) => [[`stir_top_rr${rr}.wav`, 1], [`stir_oh_rr${rr}.wav`, 0.7]])
const TAP_TONE = 'highpass=f=90,equalizer=f=3500:t=q:w=0.7:g=3,highshelf=f=7000:g=9'
const SWIRL_TONE = 'highpass=f=180,equalizer=f=1500:t=q:w=0.9:g=-3,highshelf=f=5000:g=6'

// The guitars come as large archives; only the notes used are kept
function downloadGuitar(archive, url, fileOf, layers) {
  const files = GUITAR_KEYS.flatMap((key) => layers.map((layer) => fileOf(key, layer)))
  if (files.every((file) => existsSync(`${DIR}/${file}`))) return
  const zip = `${DIR}/${archive}.zip`
  if (!existsSync(zip)) execFileSync('curl', ['-sfL', '--retry', '3', '-o', zip, url])
  execFileSync('unzip', ['-ojq', zip, ...files.map((file) => `*${file}`), '-d', DIR])
}

function download() {
  mkdirSync(DIR, { recursive: true })
  for (const line of readFileSync('soundbank-src/recordings.txt', 'utf8').split('\n').filter(Boolean)) {
    const [url, name = url.split('/').pop()] = line.split(' ')
    const file = `${DIR}/${name}`
    if (existsSync(file)) continue
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', `${file}.part`, url])
    renameSync(`${file}.part`, file) // never leave half a file behind
  }
  downloadGuitar('nylon-guitar', GUITAR_ZIP, guitarFile, GUITAR_LAYERS)
  downloadGuitar('steel-guitar', STEEL_ZIP, steelFile, STEEL_LAYERS)
  if (!existsSync(`${DIR}/${ORGAN}`)) {
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', `${DIR}/${ORGAN}.tar.xz`, ORGAN_URL])
    execFileSync('tar', ['xf', `${DIR}/${ORGAN}.tar.xz`, '-C', DIR])
  }
}

function decode(files, seconds, tone = 'anull') {
  const inputs = files.flatMap(([file]) => ['-i', `${DIR}/${file}`])
  const mix =
    files.map(([, level], i) => `[${i}:a]aformat=sample_rates=${RATE}:channel_layouts=mono,volume=${level}[m${i}]`).join(';') +
    `;${files.map((_, i) => `[m${i}]`).join('')}amix=inputs=${files.length}:normalize=0,${tone}[o]`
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
    // A layer is one recording, or several takes that alternate, each from one microphone or more
    const list = files(key).map((layer, l) =>
      (typeof layer === 'string' ? [[[layer, 1]]] : layer).map((mics, take) => {
        const data = decode(mics, seconds(key))
        return addSample(bank, `${name.slice(9)} ${key} ${l}${take || ''}`, scale(data, (0.09 / rms(data)) * gain), key, centsOff(data, key))
      }),
    )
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

const buildSteel = (bank, gain) =>
  buildStrings(bank, 'Recorded Steel', {
    keys: GUITAR_KEYS,
    files: (key) => STEEL_LAYERS.map((layer) => steelFile(key, layer)),
    bounds: [64, 92],
    seconds: () => 3.2,
    release: 0.2,
    gain,
  })

const buildArchtop = (bank, gain) =>
  buildStrings(bank, 'Recorded Archtop', {
    keys: ARCHTOP_KEYS,
    files: (key) => [1, 2, 3].map((layer) => archtopFiles(key, layer)),
    bounds: [60, 88],
    seconds: () => 3,
    release: 0.15,
    gain,
  })

const buildRhodes = (bank, gain) =>
  buildStrings(bank, 'Recorded Rhodes', {
    keys: RHODES_KEYS,
    files: rhodesFiles,
    bounds: [48, 68, 92],
    seconds: (key) => (key > 74 ? 2.5 : 4),
    release: 0.25,
    gain,
  })

const buildVibes = (bank, gain) =>
  buildStrings(bank, 'Recorded Vibes', {
    keys: Object.values(VIBES),
    files: vibesFiles,
    bounds: [64, 96],
    seconds: (key) => (key > 80 ? 3 : 4.5),
    release: 0.3,
    gain,
  })

// The notes of the organ and where each one loops, from the map that comes with them
function organNotes() {
  const map = readFileSync(`${DIR}/${ORGAN}/${ORGAN_FOLDER}-${ORGAN_VERSION}.sfz`, 'utf8')
  return map
    .split('<region>')
    .slice(1)
    .map((region) => {
      const read = (name) => region.match(new RegExp(`${name}=(\\S+)`))[1]
      return { file: read('sample'), key: Number(read('pitch_keycenter')), from: Number(read('loop_start')), to: Number(read('loop_end')) }
    })
    .filter(({ key }) => key >= ORGAN_RANGE[0] && key <= ORGAN_RANGE[1])
}

function buildOrgan(bank, gain) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Organ'
  bank.instruments.push(instrument)
  const notes = organNotes()
  notes.forEach(({ file, key, from, to }, i) => {
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', `${DIR}/${ORGAN}/${file}`, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 })
    const data = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
    // Level over whole turns of the speaker, not over the moment it happens to face the microphone
    const sample = addSample(bank, `Organ ${key}`, scale(data, (0.09 / rms(data.subarray(from, to), 0, 60)) * gain), key)
    sample.loopStart = from
    sample.loopEnd = to + 1 // the map names the last sample of the loop, a sound bank the one after it
    const low = i === 0 ? 0 : Math.floor((notes[i - 1].key + key) / 2) + 1
    const high = i === notes.length - 1 ? 127 : Math.floor((key + notes[i + 1].key) / 2)
    zone(instrument, sample, [low, high], { min: 1, max: 127 }, [[SAMPLE_MODES, LOOPED], [RELEASE, timecents(0.08)]])
  })
  return instrument
}

function buildBrushes(bank, gains) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Brushes'
  bank.instruments.push(instrument)
  const taps = TAPS.map((takes, layer) =>
    takes.map((mics, take) => {
      const data = decode(mics, 0.6, TAP_TONE)
      return addSample(bank, `brush tap ${layer}${take}`, scale(data, (0.1 / rms(data, 0, 0.12)) * gains.tap), TAP)
    }),
  )
  for (const z of velocityZones(taps, [40, 56, 76])) zone(instrument, z.sample, [TAP, TAP], z, [[RELEASE, timecents(4)], [SCALE_TUNING, 0]])
  // The brush never leaves the head: every stroke swells out of the last one and sinks into the next
  const swirls = SWIRLS.map((mics, take) => {
    const data = unsqueak(decode(mics, 5, SWIRL_TONE).slice(Math.round(0.3 * RATE)))
    return addSample(bank, `brush swirl ${take}`, scale(data, (0.05 / rms(data, 0, 4)) * gains.swirl), SWIRL)
  })
  for (const z of velocityZones([swirls], [])) {
    zone(instrument, z.sample, [SWIRL, SWIRL], z, [[ATTACK, timecents(0.22)], [RELEASE, timecents(0.9)], [SCALE_TUNING, 0]])
  }
  return instrument
}

// A brush now and then catches on the head and whistles. Wire on a drum is noise, so a partial that stands far
// above its neighbours is brought down to them.
function unsqueak(data) {
  const size = 1024
  const hop = size / 2
  const window = Float64Array.from({ length: size }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / size))
  const out = new Float32Array(data.length)
  const lowest = Math.round((2000 * size) / RATE)
  for (let from = -hop; from < data.length; from += hop) {
    const re = Float64Array.from({ length: size }, (_, i) => (data[from + i] ?? 0) * window[i])
    const im = new Float64Array(size)
    transform(re, im)
    const level = re.map((v, k) => Math.hypot(v, im[k]))
    for (let k = lowest; k < size / 2; k++) {
      const near = [...level.subarray(k - 12, Math.min(size / 2, k + 13))].sort((a, b) => a - b)
      const most = near[near.length >> 1] * 3
      if (level[k] <= most) continue
      for (const bin of [k, size - k]) {
        re[bin] *= most / level[k]
        im[bin] *= most / level[k]
      }
    }
    transform(im, re) // backwards, by swapping the parts
    for (let i = 0; i < size; i++) if (from + i >= 0 && from + i < out.length) out[from + i] += (re[i] / size) * window[i]
  }
  return out
}

// Fourier transform in place, for a power of two
function transform(re, im) {
  const n = re.length
  if (n === 1) return
  const half = n / 2
  const parts = [0, 1].map((odd) => [re, im].map((x) => Float64Array.from({ length: half }, (_, i) => x[2 * i + odd])))
  for (const [r, i] of parts) transform(r, i)
  const [[er, ei], [or, oi]] = parts
  for (let k = 0; k < half; k++) {
    const c = Math.cos((2 * Math.PI * k) / n)
    const s = -Math.sin((2 * Math.PI * k) / n)
    const r = or[k] * c - oi[k] * s
    const i = or[k] * s + oi[k] * c
    re[k] = er[k] + r
    im[k] = ei[k] + i
    re[k + half] = er[k] - r
    im[k + half] = ei[k] - i
  }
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
const MELODIC = [0, 4, 11, 16, 24, 25, 26, 32]
const isProgram = (program) => (p) => !p.isGMGSDrum && p.bankMSB === 0 && p.bankLSB === 0 && p.program === program

function install(bank, gains) {
  const kit = buildKit(bank, (key) => gains?.kit[key] ?? 1)
  const keys = KIT.flatMap((p) => p.keys)
  for (const preset of bank.presets.filter(isKit)) {
    silenceKeys(preset, keys)
    preset.createZone(kit)
  }
  const brushes = buildBrushes(bank, gains?.brushes ?? { tap: 1, swirl: 1 })
  for (const preset of bank.presets.filter((p) => p.isGMGSDrum && p.program === BRUSH_KIT)) {
    silenceKeys(preset, keys)
    preset.createZone(kit) // the rest of the drums are the same
    silenceKeys(preset, [TAP, SWIRL])
    preset.createZone(brushes)
  }
  const melodic = {
    32: buildBass(bank, () => gains?.[32] ?? 1),
    0: buildPiano(bank, gains?.[0] ?? 1),
    4: buildRhodes(bank, gains?.[4] ?? 1),
    11: buildVibes(bank, gains?.[11] ?? 1),
    16: buildOrgan(bank, gains?.[16] ?? 1),
    24: buildGuitar(bank, gains?.[24] ?? 1),
    25: buildSteel(bank, gains?.[25] ?? 1),
    26: buildArchtop(bank, gains?.[26] ?? 1),
  }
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
  const levels = { 32: level(32, [31, 34, 38, 41, 45, 48], 90), 0: level(0, [52, 57, 62, 67, 72], 70) }
  for (const program of [4, 11, 16, 24, 25, 26]) levels[program] = level(program, [50, 55, 60, 65, 70], 80)
  synth.programChange(9, BRUSH_KIT)
  levels.tap = play(9, TAP, 56)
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
  // Played as they are in the styles, these come out softer than one note says
  const inStyles = { 16: 1.29, 25: 1.38, 26: 1.12 }
  for (const program of MELODIC) gains[program] = (before[program] / after[program]) * (inStyles[program] ?? 1)
  for (const key of Object.keys(before.kit)) gains.kit[key] = before.kit[key] / after.kit[key]
  gains.brushes = { tap: before.tap / after.tap, swirl: before.tap / after.tap }
  console.log('gains', gains.brushes.tap.toFixed(2), ...MELODIC.map((p) => `${p}:${gains[p].toFixed(2)}`), Object.entries(gains.kit).map(([k, g]) => `${k}:${g.toFixed(2)}`).join(' '))
  install(bank, gains)
}
