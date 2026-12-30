// The style lab's model: a style's grooves laid out on a grid of sixteenth notes
// (of triplets for a style that is written in them), so they can be edited cell by cell and turned back into a style.
// Drums: groove A, an optional variation B (the band switches between them) and an optional
// fill for the last bar of the form. Bass and chords: one bar each, with an optional variation B.
// Everything the grid doesn't show (count-in, ending, patterns for shorter chords)
// comes from the style the lab started from. So does a whole part (drums, bass, chords) nobody
// has touched: it plays on with all its variety. A part that was changed plays what is on the grid.

import type { DrumName } from './drums'
import { getStyle } from './index'
import type { BassNote, BassPart, BassTone, CompHit, CompPart, DrumHit, DrumPart, Groove, StyleDefinition } from './types'

export const STEPS_PER_BEAT = 4
export const MAX_NAME = 60

export interface DrumCell {
  vel: number
  chance?: number // below 1: the hit plays only sometimes
  dur?: number // ring length in beats, for cymbals
}

// One drum part on the grid: a row of cells per drum
export type DrumLayer = Partial<Record<DrumName, (DrumCell | null)[]>>

export interface LabStyle {
  id?: string // of a saved style; the name can change, this stays (see library/myStyles.ts)
  base: string // id of the style the lab started from
  name: string
  swing: number
  beats: 3 | 4 // beats per bar
  bars: 1 | 2 // length of grooves A and B
  grid?: 3 // steps to a beat when it is triplets; none: sixteenths
  fills: boolean // a crash on the first bar of every chorus
  ownFills?: false // the drummer adds no fills
  drums: DrumLayer // groove A
  drumsB?: DrumLayer | null // variation B, same length as A
  fill?: DrumLayer | null // the last bar of the form, one bar long
  bass: { walking: boolean; steps: (BassTone | null)[] } // one bar
  bassB?: (BassTone | null)[] | null // a second bass bar; the band switches between the two
  comp: boolean[] // one bar
  compB?: boolean[] | null // a second comping rhythm
}

// Drum rows offered in the grid, top to bottom
export const DRUM_ROWS: DrumName[] = [
  'crash',
  'ride',
  'rideBell',
  'hhOpen',
  'hhClosed',
  'hhPedal',
  'tomHigh',
  'tomMid',
  'tomLow',
  'snare',
  'brushSwirl',
  'sidestick',
  'clap',
  'kick',
  'tambourine',
  'triangleOpen',
  'triangleMute',
  'shaker',
  'cabasa',
  'cowbell',
  'claves',
  'bongoHigh',
  'bongoLow',
  'congaHigh',
  'congaMute',
  'congaLow',
  'timbaleHigh',
  'timbaleLow',
  'agogoHigh',
  'agogoLow',
  'guiroShort',
  'guiroLong',
]

// Bass tones, high to low, as rows of the bass grid
export const BASS_ROWS: BassTone[] = ['8', '7', '6', '5', '3', 'R', '5-', 'app', 'next']

const empty = <T>(n: number): (T | null)[] => Array.from({ length: n }, () => null)
export const stepsPerBeat = (lab: Pick<LabStyle, 'grid'>) => lab.grid ?? STEPS_PER_BEAT
export const drumSteps = (lab: LabStyle) => lab.bars * barSteps(lab)
export const barSteps = (lab: LabStyle) => lab.beats * stepsPerBeat(lab)

// Triplets when every hit falls on them and many miss the sixteenths, as in a slow blues
function gridOf(grooves: Groove[]): 3 | undefined {
  const misses = (per: number) => grooves.flatMap((g) => g.hits).filter(([at]) => Math.abs(at * per - Math.round(at * per)) > 0.05).length
  return misses(STEPS_PER_BEAT) > 0 && misses(3) === 0 ? 3 : undefined
}

function layerFromHits(hits: DrumHit[], steps: number, stepOf: (at: number) => number): DrumLayer {
  const layer: DrumLayer = {}
  for (const [at, drum, vel, chance, dur] of hits) {
    const i = stepOf(at)
    if (i < 0 || i >= steps) continue
    const row = (layer[drum] ??= empty<DrumCell>(steps))
    const cell: DrumCell = { vel }
    if (chance !== undefined && chance < 1) cell.chance = chance
    if (dur !== undefined) cell.dur = dur
    row[i] = cell
  }
  return layer
}

function hitsFromLayer(layer: DrumLayer, perBeat: number, until = Infinity): DrumHit[] {
  const hits: DrumHit[] = []
  for (const drum of DRUM_ROWS) {
    layer[drum]?.forEach((cell, i) => {
      if (!cell || i >= until) return
      const hit: DrumHit = [round(i / perBeat), drum, cell.vel]
      if (cell.chance !== undefined || cell.dur !== undefined) hit.push(cell.chance ?? 1)
      if (cell.dur !== undefined) hit.push(cell.dur)
      hits.push(hit)
    })
  }
  return hits
}

export function labFromStyle(style: StyleDefinition): LabStyle {
  const { middle, last } = style.drums.grooves
  const groove = middle[0]
  const beats: 3 | 4 = (groove?.beats ?? 4) === 3 ? 3 : 4
  const bars = groove?.bars ?? 1
  const grid = gridOf(middle)
  const perBeat = stepsPerBeat({ grid })
  const stepOf = (at: number) => Math.round(at * perBeat)
  const steps = bars * beats * perBeat
  const sameShape = (g?: Groove) => !!g && g.bars === bars && (g.beats ?? 4) === beats

  const drums = layerFromHits(groove?.hits ?? [], steps, stepOf)
  const drumsB = sameShape(middle[1]) ? layerFromHits(middle[1].hits, steps, stepOf) : null
  const lastBar = last?.[0]
  const fill = lastBar && lastBar.bars === 1 && (lastBar.beats ?? 4) === beats ? layerFromHits(lastBar.hits, beats * perBeat, stepOf) : null

  const one = beats * perBeat
  const walking = style.bass.mode === 'walking'
  const patterns = style.bass.mode === 'pattern' ? style.bass.patterns[String(beats) as '3' | '4'] : undefined
  const bassBar = (pattern: BassNote[]) => {
    const steps = empty<BassTone>(one)
    for (const n of pattern) if (stepOf(n.at) >= 0 && stepOf(n.at) < one) steps[stepOf(n.at)] = n.tone
    return steps
  }
  const bassSteps = patterns?.[0] ? bassBar(patterns[0]) : empty<BassTone>(one)
  const bassB = patterns?.[1] ? bassBar(patterns[1]) : null
  if (!patterns?.[0]) {
    // A starting point for a walking-bass style switched to a pattern: root on one, fifth on three
    bassSteps[0] = 'R'
    if (beats === 4) bassSteps[2 * perBeat] = '5'
  }

  const rhythms = style.comp.rhythms[String(beats) as '3' | '4']
  const compBar = (rhythm: CompHit[]) => {
    const on = Array.from({ length: one }, () => false)
    for (const [at] of rhythm) if (stepOf(at) >= 0 && stepOf(at) < one) on[stepOf(at)] = true
    return on
  }
  const comp = compBar(rhythms?.[0] ?? [])
  const compB = rhythms?.[1] ? compBar(rhythms[1]) : null

  return {
    base: style.id,
    name: `My ${style.name}`,
    swing: style.swing,
    beats,
    bars: bars === 2 ? 2 : 1,
    ...(grid ? { grid } : {}),
    fills: !!style.drums.grooves.first,
    drums,
    drumsB,
    fill,
    bass: { walking, steps: bassSteps },
    bassB,
    comp,
    compB,
  }
}

// Ids are made from the name: "My Bossa" -> "my-bossa"
export function labId(lab: LabStyle): string {
  return (
    lab.name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-') || 'my-style'
  )
}

// Notes last until the next one (a little less, so they don't run together)
function lengths(onsets: number[], end: number, max: number, perBeat: number): number[] {
  return onsets.map((step, i) => {
    const next = onsets[i + 1] ?? end
    return Math.min(max, ((next - step) / perBeat) * 0.9)
  })
}

const round = (n: number) => Math.round(n * 1000) / 1000

const openedFrom = new Map<string, LabStyle>()
/** The lab as it opened on the style this one was made from. */
function opened(lab: LabStyle): LabStyle {
  if (!openedFrom.has(lab.base)) openedFrom.set(lab.base, labFromStyle(getStyle(lab.base)))
  return openedFrom.get(lab.base)!
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const played = (layer?: DrumLayer | null) => layer && DRUM_ROWS.map((drum) => (layer[drum]?.some(Boolean) ? layer[drum] : null))

/** Which parts were changed since the lab opened on the style: those play what is on the grid. */
export function changedParts(lab: LabStyle): { drums: boolean; bass: boolean; chords: boolean; feel: boolean } {
  const was = opened(lab)
  const reshaped = lab.beats !== was.beats || lab.grid !== was.grid
  const drumsOf = (l: LabStyle) => [l.bars, l.fills, played(l.drums), played(l.drumsB), played(l.fill)]
  return {
    drums: reshaped || !same(drumsOf(lab), drumsOf(was)),
    bass: reshaped || !same([lab.bass, lab.bassB ?? null], [was.bass, was.bassB ?? null]),
    chords: reshaped || !same([lab.comp, lab.compB ?? null], [was.comp, was.compB ?? null]),
    feel: lab.swing !== was.swing,
  }
}

const shapeOf = (lab: LabStyle, bars: 1 | 2) => ({ bars, ...(lab.beats === 3 ? { beats: 3 } : {}) })
const beatsKey = (lab: LabStyle) => String(lab.beats) as '3' | '4'

function drawnDrums(lab: LabStyle, base: DrumPart): DrumPart {
  const hits = (layer: DrumLayer, until?: number) => hitsFromLayer(layer, stepsPerBeat(lab), until)
  const middle: Groove[] = [{ ...shapeOf(lab, lab.bars), hits: hits(lab.drums) }]
  if (lab.drumsB) middle.push({ ...shapeOf(lab, lab.bars), hits: hits(lab.drumsB) })
  // The top of each chorus: groove A's first bar with a crash on one
  const first: Groove[] | undefined = lab.fills
    ? [{ ...shapeOf(lab, 1), hits: [...hits(lab.drums, barSteps(lab)).filter((h) => h[1] !== 'crash'), [0, 'crash', 100, 1, 2]] }]
    : undefined
  const last: Groove[] | undefined = lab.fill ? [{ ...shapeOf(lab, 1), hits: hits(lab.fill) }] : undefined
  return { ...base, asDrawn: true, grooves: { middle, ...(first ? { first } : {}), ...(last ? { last } : {}) } }
}

// The visible pattern is the whole story: the engine fits it to shorter chords (#154). An empty one rests.
function drawnBass(lab: LabStyle, { program, range }: BassPart, lines = [lab.bass.steps, lab.bassB]): BassPart {
  if (lab.bass.walking) return { mode: 'walking', program, range }
  const perBeat = stepsPerBeat(lab)
  const patterns = lines.flatMap((steps): BassNote[][] => {
    if (!steps) return []
    const onsets = steps.flatMap((t, i) => (t ? [i] : []))
    const durs = lengths(onsets, barSteps(lab), 2, perBeat)
    return [onsets.map((i, j) => ({ at: round(i / perBeat), dur: round(durs[j]), tone: steps[i]! }))]
  })
  return { mode: 'pattern', program, range, asDrawn: true, patterns: { [beatsKey(lab)]: patterns.some((p) => p.length) ? patterns.filter((p) => p.length) : [[]] } }
}

// Izgara bir stilin ilk iki bas kalıbını gösterir; ötekiler yazılmadan duyulmasın
// The grid shows a style's first two bass patterns; the others must not be heard unwritten
function onGrid(part: BassPart, key: '3' | '4'): BassPart {
  if (part.mode !== 'pattern' || !part.patterns[key]) return part
  return { ...part, patterns: { ...part.patterns, [key]: part.patterns[key].slice(0, 2) } }
}

function drawnComp(lab: LabStyle, base: CompPart, bars = [lab.comp, lab.compB]): CompPart {
  const perBeat = stepsPerBeat(lab)
  const rhythms = bars.flatMap((on): CompHit[][] => {
    if (!on) return []
    const onsets = on.flatMap((x, i) => (x ? [i] : []))
    const durs = lengths(onsets, barSteps(lab), 2.5, perBeat)
    return [onsets.map((i, j): CompHit => [round(i / perBeat), round(durs[j])])]
  })
  // The base style's own figures would play over the ones that are drawn
  const { phrases: _phrases, twoBar: _twoBar, steady: _steady, anticipation: _early, ...sound } = base
  return { ...sound, asDrawn: true, rhythms: { [beatsKey(lab)]: rhythms.some((r) => r.length) ? rhythms.filter((r) => r.length) : [[]] } }
}

export function styleFromLab(lab: LabStyle): StyleDefinition {
  const base = getStyle(lab.base)
  const changed = changedParts(lab)
  const named = { ...base, id: labId(lab), name: lab.name.trim() || 'My style', ...(lab.ownFills === false ? { noFills: true as const } : {}) }
  if (!Object.values(changed).some(Boolean)) return named

  // One feel for the whole tune, the one on the grid
  const { contrast: _contrast, firstChorus, ...style } = named
  const first = {
    ...(!changed.bass && firstChorus?.bass ? { bass: firstChorus.bass } : {}),
    ...(!changed.drums && firstChorus?.drums ? { drums: firstChorus.drums } : {}),
    ...(!changed.chords && firstChorus?.comp ? { comp: firstChorus.comp } : {}),
  }
  return {
    ...style,
    swing: lab.swing,
    ...(changed.feel ? { swingChosen: true as const } : {}),
    bass: changed.bass ? drawnBass(lab, base.bass) : onGrid(base.bass, beatsKey(lab)),
    comp: changed.chords ? drawnComp(lab, base.comp) : base.comp,
    drums: changed.drums ? drawnDrums(lab, base.drums) : base.drums,
    ...(Object.keys(first).length ? { firstChorus: first } : {}),
  }
}

export type LabPart = 'drums' | 'bass' | 'chords'
export type LabLayer = 'A' | 'B' | 'fill'

/** One part alone, going round what is on the grid. A fill is heard after a bar of the groove. */
export function soloFromLab(lab: LabStyle, part: LabPart, layer: LabLayer): StyleDefinition {
  const { contrast: _contrast, firstChorus: _first, second: _second, ...style } = styleFromLab(lab)
  const key = beatsKey(lab)
  const one = barSteps(lab)
  const steps = stepsPerBeat(lab)
  const groove = (): Groove => {
    if (layer === 'fill' && lab.fill) {
      const fill = hitsFromLayer(lab.fill, steps).map(([at, ...rest]): DrumHit => [at + lab.beats, ...rest])
      return { ...shapeOf(lab, 2), hits: [...hitsFromLayer(lab.drums, steps, one), ...fill] }
    }
    return { ...shapeOf(lab, lab.bars), hits: hitsFromLayer((layer === 'B' && lab.drumsB) || lab.drums, steps) }
  }
  const { program, range } = style.bass
  return {
    ...style,
    swing: lab.swing,
    noFills: true,
    drums: { ...style.drums, asDrawn: true, ending: part === 'drums' ? style.drums.ending : [], grooves: { middle: [part === 'drums' ? groove() : { ...shapeOf(lab, 1), hits: [] }] } },
    bass: part === 'bass' ? drawnBass(lab, style.bass, [(layer === 'B' && lab.bassB) || lab.bass.steps]) : { mode: 'pattern', program, range, patterns: { [key]: [[]] } },
    comp: drawnComp(lab, style.comp, [part === 'chords' ? (layer === 'B' && lab.compB) || lab.comp : lab.comp.map(() => false)]),
  }
}

// Changes the length of grooves A and B, keeping what fits; going to two bars repeats the first
function resize(layer: DrumLayer, steps: number, repeat: boolean): DrumLayer {
  const out: DrumLayer = {}
  for (const [drum, row] of Object.entries(layer) as [DrumName, (DrumCell | null)[]][]) {
    out[drum] = Array.from({ length: steps }, (_, i) => (i < row.length ? row[i] : repeat ? (row[i % row.length] ?? null) : null))
  }
  return out
}

export function setBars(lab: LabStyle, bars: 1 | 2): LabStyle {
  const steps = bars * barSteps(lab)
  return {
    ...lab,
    bars,
    drums: resize(lab.drums, steps, bars === 2),
    drumsB: lab.drumsB ? resize(lab.drumsB, steps, bars === 2) : lab.drumsB,
  }
}

// A starting point for variation B or the fill: a copy of groove A (its first bar, for the fill)
export const copyLayer = (layer: DrumLayer, steps: number): DrumLayer => resize(layer, steps, true)

// The style as a TypeScript file for src/styles/library/
export function styleSource(style: StyleDefinition, baseName: string): string {
  const name = style.id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()).replace(/^\d/, '_$&')
  const body = JSON.stringify(style, null, 2)
    .replace(/"([A-Za-z_]\w*)":/g, '$1:')
    .replace(/"((?:[^"\\]|\\.)*)"/g, (_, s: string) => `'${s.replace(/\\.|'/g, (c) => (c === '\\"' ? '"' : c === "'" ? "\\'" : c))}'`)
    // Short arrays of numbers and names fit on one line: [0, 'kick', 90]
    .replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, inner: string) => `[${inner.split(/,\s+/).join(', ')}]`)
  return `import type { StyleDefinition } from '../types'

// Made in the OpenStand style lab, starting from ${baseName}

export const ${name}: StyleDefinition = ${body}
`
}

const isTone = (t: unknown): t is BassTone => typeof t === 'string' && (BASS_ROWS as string[]).includes(t)
const isDrum = (d: string): d is DrumName => (DRUM_ROWS as string[]).includes(d)
const clampNum = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback

// Checks a lab style that came from outside (a link, storage) and repairs what it can.
// Anything unknown is dropped, so a broken or hostile link can't break the app.
export function normalizeLab(value: unknown): LabStyle | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  const base = typeof v.base === 'string' && getStyle(v.base).id === v.base ? v.base : null
  if (!base) return null
  const beats: 3 | 4 = v.beats === 3 ? 3 : 4
  const bars: 1 | 2 = v.bars === 2 ? 2 : 1
  const grid = v.grid === 3 ? 3 : undefined
  const one = beats * stepsPerBeat({ grid })
  const steps = bars * one

  const layer = (value: unknown, length: number): DrumLayer | null => {
    if (!value || typeof value !== 'object') return null
    const out: DrumLayer = {}
    for (const [drum, row] of Object.entries(value as Record<string, unknown>)) {
      if (!isDrum(drum) || !Array.isArray(row)) continue
      out[drum] = Array.from({ length }, (_, i) => {
        const c = row[i] as Record<string, unknown> | null | undefined
        if (!c || typeof c !== 'object') return null
        const cell: DrumCell = { vel: Math.round(clampNum(c.vel, 1, 127, 90)) }
        if (c.chance !== undefined) cell.chance = clampNum(c.chance, 0, 1, 1)
        if (c.dur !== undefined) cell.dur = clampNum(c.dur, 0.05, 8, 0.25)
        return cell
      })
    }
    return out
  }

  const bass = (v.bass ?? {}) as Record<string, unknown>
  const bassSteps = Array.isArray(bass.steps) ? bass.steps : []
  const comp = Array.isArray(v.comp) ? v.comp : []

  return {
    ...(typeof v.id === 'string' && /^my:[\w-]{1,80}$/.test(v.id) ? { id: v.id } : {}),
    base,
    name: typeof v.name === 'string' ? v.name.slice(0, MAX_NAME) : 'My style',
    swing: clampNum(v.swing, 0.5, 0.75, 0.5),
    beats,
    bars,
    ...(grid ? { grid } : {}),
    fills: v.fills !== false,
    ...(v.ownFills === false ? { ownFills: false as const } : {}),
    drums: layer(v.drums, steps) ?? {},
    drumsB: layer(v.drumsB, steps),
    fill: layer(v.fill, one),
    bass: {
      walking: bass.walking === true,
      steps: Array.from({ length: one }, (_, i) => (isTone(bassSteps[i]) ? bassSteps[i] : null)),
    },
    bassB: Array.isArray(v.bassB)
      ? Array.from({ length: one }, (_, i) => {
          const t: unknown = (v.bassB as unknown[])[i]
          return isTone(t) ? t : null
        })
      : null,
    comp: Array.from({ length: one }, (_, i) => comp[i] === true),
    compB: Array.isArray(v.compB) ? Array.from({ length: one }, (_, i) => (v.compB as unknown[])[i] === true) : null,
  }
}
