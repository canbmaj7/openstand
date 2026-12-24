// Cuts soundbank-src/openstand.sf3 into the files the app downloads (src/audio/soundFiles.ts).
// The samples are copied as they are, not encoded again. `npm run soundbank` runs this at the end;
// run it alone after changing which file an instrument is in.

import { readFileSync, writeFileSync } from 'node:fs'
import { SoundBankLoader } from 'spessasynth_core'
import { OPENING, OPENING_DRUM_NOTES, OPENING_KITS, OPENING_PROGRAMS, SOUND_FILES } from '../src/audio/soundFiles.ts'

const whole = readFileSync('soundbank-src/openstand.sf3')
const read = () => SoundBankLoader.fromArrayBuffer(new Uint8Array(whole).buffer)
const holds = (file, preset) => (preset.isGMGSDrum ? file.kits : file.programs).includes(preset.program)

const homeless = read().presets.filter((p) => SOUND_FILES.filter((f) => holds(f, p)).length !== 1)
if (homeless.length) throw new Error(`Not in exactly one file: ${homeless.map((p) => p.name).join(', ')}`)

for (const file of SOUND_FILES) {
  const bank = read()
  for (const preset of [...bank.presets]) if (!holds(file, preset)) bank.deletePreset(preset)
  bank.removeUnusedElements()
  const binary = Buffer.from(bank.writeSF3({ software: 'OpenStand' }))
  writeFileSync(`public/soundfonts/${file.name}.sf3`, binary)
  console.log(`${file.name}: ${bank.presets.length} presets, ${(binary.length / 1e6).toFixed(2)} MB`)
}

// ---- The opening file: a thinned copy of the piano, the double bass and the jazz drums ----

// What each note keeps: the recordings by the start of their names, and up to which velocity each one plays
const KEEP = {
  36: [['kick_snoff_vl1_rr1', 70], ['kick_snoff_vl3_rr1', 127]],
  37: [['snare_crossstick_vl8', 127]],
  38: [['snare_center_vl4', 60], ['snare_center_vl20', 127]],
  42: [['hh_closed_vl2_rr1', 127]],
  44: [['hh_pedal_vl2_rr1', 127]],
  45: [['ltom_center_vl9', 127]],
  46: [['hh_open_vl2_rr1', 127]],
  47: [['htom_center_vl9', 127]],
  49: [['crash_crash_vl2_rr1', 127]],
  50: [['htom_center_vl9', 127]],
  51: [['ride_ride_vl2_rr1', 84], ['ride_ride_vl2_rr2', 127]],
}
const PIANO_KEYS = [42, 81]
const BASS_KEYS = [27, 57]

function thin(instrument, keep) {
  for (const zone of [...instrument.zones]) {
    const range = keep(zone.sample, zone)
    if (!range) instrument.deleteZone(instrument.zones.indexOf(zone), true) // even if both kits use it
    else Object.assign(zone, range)
  }
}

// One layer of a strung instrument, its lowest and highest notes stretched over the rest of the keyboard
function oneLayer(layer, [from, to]) {
  const kept = new Set() // a recording fills several velocity ranges; once is enough
  return (sample, zone) => {
    const key = sample.originalKey
    if (!sample.name.endsWith(layer) || key < from || key > to || kept.has(key)) return null
    kept.add(key)
    return {
      velRange: { min: 0, max: 127 },
      keyRange: { min: key === from ? 0 : zone.keyRange.min, max: key === to ? 127 : zone.keyRange.max },
    }
  }
}

const opening = read()
for (const preset of [...opening.presets]) {
  if (!(preset.isGMGSDrum ? OPENING_KITS : OPENING_PROGRAMS).includes(preset.program)) opening.deletePreset(preset)
}
opening.removeUnusedElements()
for (const instrument of opening.instruments) {
  if (instrument.name === 'Recorded Piano') thin(instrument, oneLayer(' 1', PIANO_KEYS))
  else if (instrument.name === 'Recorded Bass') thin(instrument, oneLayer(' 21', BASS_KEYS))
  else if (instrument.name === 'Recorded Kit') {
    const kept = new Set()
    thin(instrument, (sample, zone) => {
      const key = zone.keyRange.min
      const list = KEEP[key]
      const at = list?.findIndex(([name]) => name === sample.name) ?? -1
      if (at < 0 || kept.has(`${key} ${at}`)) return null
      kept.add(`${key} ${at}`)
      return { velRange: { min: at ? list[at - 1][1] + 1 : 0, max: list[at][1] } }
    })
  }
}
// The old sounds of the kits: only the notes the app counts on, which are the metronome's
for (const preset of opening.presets.filter((p) => p.isGMGSDrum)) {
  for (const zone of [...preset.zones]) {
    if (zone.instrument.name === 'Recorded Kit') continue
    const { min, max } = zone.keyRange
    if (!OPENING_DRUM_NOTES.some((note) => note >= Math.max(0, min) && note <= max)) preset.deleteZone(preset.zones.indexOf(zone))
  }
}
opening.removeUnusedElements()
for (const instrument of opening.instruments) {
  if (/^Recorded/.test(instrument.name)) continue
  thin(instrument, (_, { keyRange: { min, max } }) => (OPENING_DRUM_NOTES.some((note) => note >= Math.max(0, min) && note <= max) ? {} : null))
}
opening.removeUnusedElements()
const small = Buffer.from(opening.writeSF3({ software: 'OpenStand' }))
writeFileSync(`public/soundfonts/${OPENING}.sf3`, small)
console.log(`${OPENING}: ${opening.samples.length} samples, ${(small.length / 1e6).toFixed(2)} MB`)
