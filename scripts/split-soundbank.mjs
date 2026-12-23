// Cuts soundbank-src/openstand.sf3 into the files the app downloads (src/audio/soundFiles.ts).
// The samples are copied as they are, not encoded again. `npm run soundbank` runs this at the end;
// run it alone after changing which file an instrument is in.

import { readFileSync, writeFileSync } from 'node:fs'
import { SoundBankLoader } from 'spessasynth_core'
import { SOUND_FILES } from '../src/audio/soundFiles.ts'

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
