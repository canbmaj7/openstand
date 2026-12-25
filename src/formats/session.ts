// A practice session in a share link: how a tune is to be played, for a student or a band.

import { isPadSound } from '../engine/pad'
import { parseTrade } from '../engine/trade'
import { sanitizeTuneSettings, type TuneSettings } from '../library/tuneSettings'
import { KEY_STEPS, parseSubstitutions, type PracticeSettings } from '../music/practice'

export interface Session extends TuneSettings {
  practice: Partial<PracticeSettings>
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const whole = (v: unknown, from: number, to: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= from && v <= to

/** What the player set, without what is only theirs (the count-in, a style kept in their browser). */
export function makeSession(settings: TuneSettings, practice: PracticeSettings): Session {
  const { countIn: _, ...rest } = practice
  const { style, ...tune } = settings
  return { ...tune, ...(style && !/^(my:|lab)/.test(style) ? { style } : {}), practice: rest }
}

/** Reads a session from a link; anything out of range is left out. */
export function parseSession(raw: unknown, bars: number): Session | null {
  if (!isRecord(raw)) return null
  const p = isRecord(raw.practice) ? raw.practice : {}
  const practice: Partial<PracticeSettings> = {}
  if (Array.isArray(p.loop) && p.loop.length === 2 && p.loop.every((b) => whole(b, 0, bars - 1)) && p.loop[0] <= p.loop[1]) {
    practice.loop = [p.loop[0], p.loop[1]]
  }
  if (KEY_STEPS.some((k) => k.step === p.keyStep)) practice.keyStep = p.keyStep as number
  if (isRecord(p.randomKeys) && whole(p.randomKeys.seed, 0, 0x7fffffff)) practice.randomKeys = { seed: p.randomKeys.seed }
  if (whole(p.keyEvery, 1, 4)) practice.keyEvery = p.keyEvery
  if (whole(p.ramp, -20, 20)) practice.ramp = p.ramp
  if (whole(p.rampEvery, 1, 4)) practice.rampEvery = p.rampEvery
  if (p.rampBack === true) practice.rampBack = true
  if (whole(p.rampTop, 40, 360)) practice.rampTop = p.rampTop
  const trade = parseTrade(p.trade)
  if (trade) practice.trade = trade
  if (trade && p.tradeWith === 'drums') practice.tradeWith = 'drums'
  if (p.silent === 1 || p.silent === 2 || p.silent === 4) practice.silent = p.silent
  if (p.longChords === true) practice.longChords = true
  if (p.comping === 'sparse' || p.comping === 'busy') practice.comping = p.comping
  if (p.bossaGuitar === 'free') practice.bossaGuitar = 'free'
  if (p.guideTones === true) practice.guideTones = true
  if (typeof p.build === 'boolean') practice.build = p.build
  if (isPadSound(p.pad)) practice.pad = p.pad
  if (p.intro === 4 || p.intro === 8) practice.intro = p.intro
  if (p.headInTwo === true) practice.headInTwo = true
  if (p.endless === true) practice.endless = true
  if (p.melody === 'head') practice.melody = 'head'
  if (p.subs !== undefined) practice.subs = parseSubstitutions(p.subs)
  return { ...sanitizeTuneSettings(raw), practice }
}
