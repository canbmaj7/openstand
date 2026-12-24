// The parts of a tune: rehearsal letters and names, numbered or not. A bar keeps a letter as it is ("A", "A2"),
// iReal's two names as its letters ("i", "v") and every other name in English ("Chorus", "Verse 2").

import type { TranslationKey } from '../i18n'

export const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
export const SECTION_WORDS = ['Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Solo', 'Interlude', 'Outro'] as const
type Word = (typeof SECTION_WORDS)[number]

const LABELS: Record<Word, TranslationKey> = {
  Intro: 'chart.section.intro',
  Verse: 'chart.section.verse',
  'Pre-Chorus': 'chart.section.preChorus',
  Chorus: 'chart.section.chorus',
  Bridge: 'chart.section.bridge',
  Solo: 'chart.section.solo',
  Interlude: 'chart.section.interlude',
  Outro: 'chart.section.outro',
}
const SHORT: Partial<Record<Word, string>> = { Intro: 'i', Verse: 'v' }
const LONG: Record<string, string> = { i: 'Intro', v: 'Verse' }

/** How a section iReal has no letter for travels in its links: as text at the highest place over the bar. */
export const SECTION_TEXT = '*74'

const wordOf = (text: string): Word | undefined => {
  const plain = text.toLowerCase().replace(/[^a-z]/g, '')
  if (plain === 'refrain') return 'Chorus'
  return SECTION_WORDS.find((word) => word.toLowerCase().replace('-', '') === plain)
}

/** Section and number apart: "Verse 2" is Verse and 2, "A1" is A and 1. */
export function splitSection(section: string): { base: string; number: number | null } {
  const name = LONG[section] ?? section
  const m = /^(.*?\D)\s*(\d{1,2})$/.exec(name)
  return m ? { base: m[1].trim(), number: Number(m[2]) } : { base: name, number: null }
}

/** What a bar keeps for a letter or word, with or without a number. */
export function joinSection(base: string, number: number | null): string {
  if (number === null) return SHORT[base as Word] ?? base
  return /^\w$/.test(base) ? `${base}${number}` : `${base} ${number}`
}

/** A section from the way people write it ("verse 2", "CHORUS", "a1"), or undefined. */
export function readSection(label: string): string | undefined {
  const text = label.trim()
  if (/^\w$/.test(text)) return text
  const { base, number } = splitSection(text)
  if (/^[a-z]$/i.test(base)) return joinSection(base.toUpperCase(), number)
  const word = wordOf(base)
  return word && joinSection(word, number)
}

/** The English name, as files write it. */
export const sectionName = (section: string): string => LONG[section] ?? section

/** The name in the language of the app. */
export function sectionLabel(section: string, t: (key: TranslationKey) => string): string {
  const { base, number } = splitSection(section)
  const key = LABELS[base as Word]
  return key ? `${t(key)}${number === null ? '' : ` ${number}`}` : section
}
