// Forms to start a new tune from, written in C.

import type { TranslationKey } from '../i18n'
import { textToChart } from '../formats/chartText'
import type { Chart, TimeSignature } from './chart'
import { emptyChart } from './edit'
import { transposeChart } from './transposeChart'

export interface TuneForm {
  id: string
  label: TranslationKey
  text: string
  chords?: boolean // comes with chords, which are in four
  minor?: boolean
}

const FOUR = '. | . | . | . '
const eight = (section: string, end: string) => `[${section}] ${FOUR}|\n${FOUR}${end}`

export const FORMS: TuneForm[] = [
  { id: 'empty', label: 'newTune.form.empty', text: `${FOUR}|\n${FOUR}|]` },
  { id: 'twelve', label: 'newTune.form.twelve', text: `${FOUR}|\n${FOUR}|\n${FOUR}|]` },
  { id: 'sixteen', label: 'newTune.form.sixteen', text: `${eight('A', '||')}\n${eight('B', '|]')}` },
  {
    id: 'aaba',
    label: 'newTune.form.aaba',
    text: `{ [A] ${FOUR}|\n. | . | 1. . | . }\n2. . | . ||\n${eight('B', '||')}\n${eight('A', '|]')}`,
  },
  { id: 'abac', label: 'newTune.form.abac', text: `${eight('A', '||')}\n${eight('B', '||')}\n${eight('A', '||')}\n${eight('C', '|]')}` },
  {
    id: 'blues',
    label: 'newTune.form.blues',
    text: 'C7 | F7 | C7 | G-7 C7 |\nF7 | F#o7 | C7 | E-7 A7b9 |\nD-7 | G7 | C7 A7b9 | D-7 G7 |]',
    chords: true,
  },
  {
    id: 'minorBlues',
    label: 'newTune.form.minorBlues',
    text: 'C-7 | F-7 | C-7 | C7alt |\nF-7 | F-7 | C-7 | C-7 |\nAb7 | G7alt | C-7 | Dø7 G7alt |]',
    chords: true,
    minor: true,
  },
  {
    id: 'rhythm',
    label: 'newTune.form.rhythm',
    text: '{ [A] C6 A-7 | D-7 G7 | E-7 A7 | D-7 G7 |\nG-7 C7 | F6 F#o7 | 1. E-7 A7 | D-7 G7 }\n2. D-7 G7 | C6 ||\n[B] E7 | E7 | A7 | A7 |\nD7 | D7 | G7 | G7 ||\n[A] C6 A-7 | D-7 G7 | E-7 A7 | D-7 G7 |\nG-7 C7 | F6 F#o7 | D-7 G7 | C6 |]',
    chords: true,
  },
]

export interface NewTune {
  title: string
  composer?: string
  style: string
  bpm: number
  key: number
  minor: boolean
  time: TimeSignature
  form: string
}

export function newChart({ form: id, key, minor, time, title, composer, style, bpm }: NewTune): Chart {
  const form = FORMS.find((f) => f.id === id) ?? FORMS[0]
  const written = textToChart(form.text, { ...emptyChart(), time: form.chords ? [4, 4] : time }).chart
  const chart = form.chords && key ? transposeChart(written, key) : written
  const { minor: _, ...rest } = chart
  return { ...rest, title, ...(composer ? { composer } : {}), style, bpm, key, ...(form.minor || (minor && !form.chords) ? { minor: true } : {}) }
}
