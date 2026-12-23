import { existsSync, readFileSync } from 'node:fs'
import { SoundBankLoader } from 'spessasynth_core'
import { expect, test } from 'vitest'
import { soundFilesFor } from '../src/audio/soundBank'
import { SOUND_FILES } from '../src/audio/soundFiles'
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
