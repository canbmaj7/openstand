import { existsSync, readFileSync } from 'node:fs'
import { SoundBankLoader } from 'spessasynth_core'
import { expect, test } from 'vitest'
import { coveredByOpening, soundFilesFor } from '../src/audio/soundBank'
import { OPENING_DRUM_NOTES, OPENING_KITS, OPENING_PROGRAMS, SOUND_FILES } from '../src/audio/soundFiles'
import { arrange } from '../src/engine/arrange'
import { warmUpMidi } from '../src/engine/warmup'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle, STYLES } from '../src/styles'
import { SOUND_OPTIONS } from '../src/styles/sounds'

const chart = chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0, bpm: 120 }, [['C^7'], ['G7']])

test('each file holds exactly the instruments it is listed with', () => {
  for (const { name, programs, kits } of SOUND_FILES) {
    expect(existsSync(`public/soundfonts/${name}.sf3`), name).toBe(true)
    const { presets } = SoundBankLoader.fromArrayBuffer(new Uint8Array(readFileSync(`public/soundfonts/${name}.sf3`)).buffer)
    const has = (drums: boolean) => presets.filter((p) => p.isGMGSDrum === drums).map((p) => p.program).sort((a, b) => a - b)
    expect(has(false), name).toEqual(programs)
    expect(has(true), name).toEqual(kits)
  }
})

test('a swing trio asks for three files, a bossa for its guitar', () => {
  expect(soundFilesFor(arrange(chart, getStyle('medium-swing'), 0, 1).midi)).toEqual(['piano', 'double-bass', 'drums'])
  expect(soundFilesFor(arrange(chart, getStyle('bossa-nova'), 0, 1).midi)).toContain('nylon-guitar')
  expect(soundFilesFor(arrange(chart, getStyle('medium-swing'), 0, 1, { pad: 'strings' }, 120, { click: true }).midi)).toEqual(['piano', 'double-bass', 'drums', 'ensemble'])
})

test('every instrument a style or the sound menu can ask for is in a file', () => {
  const programs = new Set(SOUND_FILES.flatMap((f) => f.programs))
  const kits = new Set(SOUND_FILES.flatMap((f) => f.kits))
  for (const style of STYLES) {
    expect(programs.has(style.bass.program) && programs.has(style.comp.program) && kits.has(style.drums.kit), style.id).toBe(true)
    if (style.second) expect(programs.has(style.second.program), style.id).toBe(true)
    expect(soundFilesFor(warmUpMidi(style)).length).toBeGreaterThan(1)
  }
  for (const { program } of [...SOUND_OPTIONS.bass, ...SOUND_OPTIONS.comp]) expect(programs.has(program)).toBe(true)
  for (const { program } of SOUND_OPTIONS.drums) expect(kits.has(program)).toBe(true)
})

test('the opening file plays a swing trio on its own, on every key and drum', () => {
  const data = readFileSync('public/soundfonts/opening.sf3')
  expect(data.length).toBeLessThan(1_000_000)
  const { presets } = SoundBankLoader.fromArrayBuffer(new Uint8Array(data).buffer)
  const find = (program: number, drums: boolean) => presets.find((p) => p.program === program && p.isGMGSDrum === drums)!
  for (const program of OPENING_PROGRAMS) {
    for (let key = 21; key <= 108; key++) for (const velocity of [1, 60, 127]) expect(find(program, false).getVoiceParameters(key, velocity).length, `${program} ${key}`).toBeGreaterThan(0)
  }
  for (const kit of OPENING_KITS) {
    for (const note of OPENING_DRUM_NOTES) for (const velocity of [1, 60, 127]) expect(find(kit, true).getVoiceParameters(note, velocity).length, `${kit} ${note}`).toBeGreaterThan(0)
  }
  const swing = getStyle('medium-swing')
  for (const midi of [warmUpMidi(swing), arrange(chart, swing, 0, 12, { build: 'choruses' }, 120, { click: true }).midi]) {
    expect(coveredByOpening(midi)).toEqual(['piano', 'double-bass', 'drums'])
  }
  expect(coveredByOpening(arrange(chart, getStyle('bossa-nova'), 0, 1).midi)).not.toContain('nylon-guitar')
})

// Someone coming back opens the version their browser kept, and it asks for the files it was made with
test('every sound file ever published is still there', () => {
  for (const name of ['openstand', 'guitars', 'more-drums', 'keys', 'opening', ...SOUND_FILES.map((f) => f.name)]) {
    expect(existsSync(`public/soundfonts/${name}.sf3`), name).toBe(true)
  }
})
