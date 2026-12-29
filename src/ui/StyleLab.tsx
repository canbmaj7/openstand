import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useT, type TranslationKey } from '../i18n'
import type { DrumName } from '../styles/drums'
import {
  BASS_ROWS,
  DRUM_ROWS,
  MAX_NAME,
  barSteps,
  copyLayer,
  drumSteps,
  setBars,
  stepsPerBeat,
  type DrumCell,
  type DrumLayer,
  type LabLayer,
  type LabPart,
  type LabStyle,
} from '../styles/lab'
import type { BassTone } from '../styles/types'
import { LabGrid } from './LabGrid'
import type { Solo } from './useStyleLab'
import './styleLab.css'

const DRUM_LABEL_KEYS: Record<DrumName, TranslationKey> = {
  kick: 'styleLab.drum.kick',
  sidestick: 'styleLab.drum.sidestick',
  snare: 'styleLab.drum.snare',
  clap: 'styleLab.drum.clap',
  snare2: 'styleLab.drum.snare2',
  brushSwirl: 'styleLab.drum.brushSwirl',
  tomLow: 'styleLab.drum.tomLow',
  hhClosed: 'styleLab.drum.hhClosed',
  hhPedal: 'styleLab.drum.hhPedal',
  hhOpen: 'styleLab.drum.hhOpen',
  tomMid: 'styleLab.drum.tomMid',
  tomHigh: 'styleLab.drum.tomHigh',
  crash: 'styleLab.drum.crash',
  ride: 'styleLab.drum.ride',
  rideBell: 'styleLab.drum.rideBell',
  tambourine: 'styleLab.drum.tambourine',
  cowbell: 'styleLab.drum.cowbell',
  bongoHigh: 'styleLab.drum.bongoHigh',
  bongoLow: 'styleLab.drum.bongoLow',
  congaMute: 'styleLab.drum.congaMute',
  congaHigh: 'styleLab.drum.congaHigh',
  congaLow: 'styleLab.drum.congaLow',
  timbaleHigh: 'styleLab.drum.timbaleHigh',
  timbaleLow: 'styleLab.drum.timbaleLow',
  agogoHigh: 'styleLab.drum.agogoHigh',
  agogoLow: 'styleLab.drum.agogoLow',
  cabasa: 'styleLab.drum.cabasa',
  shaker: 'styleLab.drum.shaker',
  guiroShort: 'styleLab.drum.guiroShort',
  guiroLong: 'styleLab.drum.guiroLong',
  claves: 'styleLab.drum.claves',
  triangleMute: 'styleLab.drum.triangleMute',
  triangleOpen: 'styleLab.drum.triangleOpen',
}

const BASS_LABEL_KEYS: Record<BassTone, TranslationKey> = {
  '8': 'styleLab.bass.8',
  '7': 'styleLab.bass.7',
  '6': 'styleLab.bass.6',
  '5': 'styleLab.bass.5',
  '3': 'styleLab.bass.3',
  R: 'styleLab.bass.R',
  '5-': 'styleLab.bass.5-',
  app: 'styleLab.bass.app',
  next: 'styleLab.bass.next',
}

// A press goes from nothing to a normal hit, an accent, a soft (ghost) hit and back to nothing
const VELOCITIES = [90, 118, 52]
function nextCell(cell: DrumCell | null): DrumCell | null {
  if (!cell) return { vel: VELOCITIES[0] }
  const next = VELOCITIES[VELOCITIES.indexOf(nearest(cell.vel)) + 1]
  return next ? { ...cell, vel: next } : null
}
// A hit that plays only sometimes, or back to always
function toggleMaybe(cell: DrumCell | null): DrumCell {
  const hit: DrumCell = { ...(cell ?? { vel: VELOCITIES[0] }) }
  if (hit.chance !== undefined && hit.chance < 1) delete hit.chance
  else hit.chance = 0.4
  return hit
}
const nearest = (vel: number) => VELOCITIES.reduce((a, b) => (Math.abs(b - vel) < Math.abs(a - vel) ? b : a))
const level = (vel: number) => (vel < 66 ? 'soft' : vel < 104 ? 'normal' : 'accent')
const LEVELS = ['soft', 'normal', 'accent'] as const

const PARTS: LabPart[] = ['drums', 'bass', 'chords']
const LAYER_KEY = { A: 'drums', B: 'drumsB', fill: 'fill' } as const

type CopyState = 'idle' | 'copied' | 'failed'

interface StyleLabProps {
  lab: LabStyle
  fromName: string // the built-in style it was made from
  kept: boolean // it is in My styles; a style just opened is not until something is changed
  changed: boolean
  canUndo: boolean
  canRedo: boolean
  onChange: (lab: LabStyle, kind?: string) => void
  onUndo: () => void
  onRedo: () => void
  onReset: () => void
  onDuplicate: () => void
  onDelete: () => void
  onSolo: (solo: Solo | null) => void
  onHit: (drum: DrumName, velocity: number) => void
  at: { bar: number; barInChorus: number; beat: number } | null // where the band is, while it plays
  otherMeter: string | null // the tune's meter, when the band has patterns of its own for it
  onShare: () => void
  shareState: CopyState
  onSend: () => void
  sent: CopyState
  onClose: () => void
}

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export function StyleLab(props: StyleLabProps) {
  const t = useT()
  const { lab, onChange, onSolo } = props
  const [tab, setTab] = useState<LabPart>('drums')
  const [maybeMode, setMaybeMode] = useState(false) // presses mark hits that play only sometimes
  const [more, setMore] = useState(false)
  const [alone, setAlone] = useState(false)
  const [picked, setPicked] = useState<Record<LabPart, LabLayer>>({ drums: 'A', bass: 'A', chords: 'A' })
  const rootRef = useRef<HTMLElement>(null)

  // A layer that is not there (removed, or undone) falls back to the first
  const has: Record<LabPart, Record<LabLayer, boolean>> = {
    drums: { A: true, B: !!lab.drumsB, fill: !!lab.fill },
    bass: { A: true, B: !!lab.bassB, fill: false },
    chords: { A: true, B: !!lab.compB, fill: false },
  }
  const layer = has[tab][picked[tab]] ? picked[tab] : 'A'
  const pick = (next: LabLayer) => setPicked({ ...picked, [tab]: next })

  useEffect(() => onSolo(alone ? { part: tab, layer } : null))

  // The keyboard goes to the lab when it opens and back to where it was
  useEffect(() => {
    const before = document.activeElement
    rootRef.current?.focus({ preventScroll: true })
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [])

  const { onUndo, onRedo } = props
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return
      const target = e.target as HTMLElement | null
      if (target?.matches('input:not([type=range]):not([type=checkbox]), textarea') && !rootRef.current?.contains(target)) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      e.preventDefault()
      if (key === 'y' || e.shiftKey) onRedo()
      else onUndo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onUndo, onRedo])

  const one = barSteps(lab)
  const perBeat = stepsPerBeat(lab)
  const count = tab === 'drums' && layer !== 'fill' ? drumSteps(lab) : one

  // Where the band is in the pattern on the grid; it starts over after an opening crash
  const now = (() => {
    const { at } = props
    if (!at || props.otherMeter) return null
    const step = Math.floor(at.beat * perBeat)
    if (tab !== 'drums') return step
    if (layer === 'fill') return alone && at.bar % 2 === 1 ? step : null
    const bar = alone || (!lab.fills && !lab.fill) ? at.bar : Math.max(0, at.barInChorus - (lab.fills ? 1 : 0))
    return (bar % lab.bars) * one + step
  })()

  const drums: DrumLayer = lab[LAYER_KEY[layer]] ?? {}
  const setDrums = (next: DrumLayer) => onChange({ ...lab, [LAYER_KEY[layer]]: next })
  const shownDrums = DRUM_ROWS.filter((d) => drums[d])
  const otherDrums = DRUM_ROWS.filter((d) => !drums[d])
  const setHit = (drum: DrumName, i: number, cell: DrumCell | null) => {
    const row = (drums[drum] ?? Array.from({ length: count }, () => null)).slice()
    row[i] = cell
    setDrums({ ...drums, [drum]: row })
    if (cell) props.onHit(drum, cell.vel)
  }

  const bassSteps = (layer === 'B' && lab.bassB) || lab.bass.steps
  const compSteps = (layer === 'B' && lab.compB) || lab.comp

  // A second pattern or a fill starts as a copy of the first, ready to change
  const addLayer = (which: 'B' | 'fill') => {
    if (tab === 'bass') onChange({ ...lab, bassB: lab.bass.steps.slice() })
    else if (tab === 'chords') onChange({ ...lab, compB: lab.comp.slice() })
    else onChange({ ...lab, [LAYER_KEY[which]]: copyLayer(lab.drums, which === 'fill' ? one : drumSteps(lab)) })
    pick(which)
  }
  const removeLayer = () => {
    onChange({ ...lab, [tab === 'bass' ? 'bassB' : tab === 'chords' ? 'compB' : LAYER_KEY[layer]]: null })
    pick('A')
  }

  const noun = t(tab === 'bass' ? 'styleLab.variation.line' : 'styleLab.variation.pattern')
  const layerName = (which: LabLayer) =>
    which === 'fill'
      ? t('styleLab.fill')
      : tab === 'drums'
        ? t(which === 'A' ? 'styleLab.grooveA' : 'styleLab.grooveB')
        : t(which === 'A' ? 'styleLab.variation.a' : 'styleLab.variation.b', { noun })
  const removeName =
    tab !== 'drums'
      ? t('styleLab.variation.remove', { noun: t(tab === 'bass' ? 'styleLab.variation.lineLower' : 'styleLab.variation.patternLower') })
      : t(layer === 'B' ? 'styleLab.removeGrooveB' : 'styleLab.removeFill')
  const layers = (['A', 'B', 'fill'] as const).filter((which) => has[tab][which])
  const writes = tab !== 'bass' || !lab.bass.walking // the bass has a grid only when it is written

  const levelText = (vel: number) => t(`styleLab.state.${level(vel)}`)
  const cellName = (item: string, i: number, state: string) => t('styleLab.cellAria', { item, beat: Math.floor(i / perBeat) + 1, step: (i % perBeat) + 1, state })
  const onOff = (on: boolean) => t(on ? 'styleLab.state.on' : 'styleLab.state.off')

  const hint = props.otherMeter
    ? t('styleLab.otherMeter', { time: props.otherMeter })
    : tab === 'bass'
      ? t(lab.bass.walking ? 'styleLab.bass.walkingNote' : 'styleLab.hint.bass')
      : tab === 'chords'
        ? t('styleLab.hint.chords')
        : !shownDrums.length
          ? t('styleLab.noDrums')
          : maybeMode
            ? t('styleLab.hint.maybe')
            : `${layer === 'A' ? '' : `${t(layer === 'B' ? 'styleLab.grooveBTitle' : 'styleLab.fillTitle')}. `}${t('styleLab.hint.tap')}`

  const feelPercent = Math.round(lab.swing * 100)
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    e.stopPropagation()
    const next = PARTS[(PARTS.indexOf(tab) + by + PARTS.length) % PARTS.length]
    setTab(next)
    e.currentTarget.querySelector<HTMLElement>(`[data-part="${next}"]`)?.focus()
  }

  return (
    <section
      ref={rootRef}
      className="lab"
      aria-label={t('styleLab.title')}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        e.stopPropagation()
        props.onClose()
      }}
    >
      <div className="lab-head">
        <h2 className="lab-title">{t('styleLab.title')}</h2>
        <input
          className="text-input lab-name"
          aria-label={t('styleLab.name')}
          value={lab.name}
          maxLength={MAX_NAME}
          placeholder={t('styleLab.defaultName')}
          onChange={(e) => onChange({ ...lab, name: e.target.value }, 'name')}
        />
        <span className="editor-spacer" />
        <button className="icon-button" aria-label={t('common.undo')} title={t('common.undo')} disabled={!props.canUndo} onClick={props.onUndo}>
          <Icon d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
        </button>
        <button className="icon-button" aria-label={t('common.redo')} title={t('common.redo')} disabled={!props.canRedo} onClick={props.onRedo}>
          <Icon d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
        </button>
        <LabMenu {...props} />
        <button className="chip chip-primary lab-done" onClick={props.onClose}>
          {t('styleLab.done')}
        </button>
      </div>

      <div className="lab-tabs">
        <div className="lab-parts" role="tablist" aria-label={t('styleLab.title')} onKeyDown={onTabKey}>
          {PARTS.map((part) => (
            <button key={part} role="tab" className="chip" data-part={part} aria-selected={tab === part} tabIndex={tab === part ? 0 : -1} onClick={() => setTab(part)}>
              {t(`styleLab.tab.${part}`)}
            </button>
          ))}
        </div>
        <button className="chip" aria-pressed={alone} onClick={() => setAlone(!alone)}>
          {t('styleLab.alone')}
        </button>
        <button className="chip" aria-expanded={more} onClick={() => setMore(!more)}>
          {t('editor.more')} <span aria-hidden="true">{more ? '▴' : '▾'}</span>
        </button>
      </div>

      <p className="lab-hint">
        {props.kept ? <strong>{t('styleLab.saved')}</strong> : t('styleLab.intro', { style: props.fromName })} {hint}
      </p>

      {more && (
        <div className="lab-options lab-more">
          {!lab.grid && (
            <label className="field">
              <span className="label">{t('styleLab.feel')}</span>
              <span className="lab-swing">
                <input
                  type="range"
                  min={50}
                  max={75}
                  value={feelPercent}
                  aria-valuetext={lab.swing > 0.5 ? t('styleLab.feelSwingAria', { percent: feelPercent }) : t('styleLab.feelStraightAria')}
                  onChange={(e) => onChange({ ...lab, swing: Number(e.target.value) / 100 }, 'feel')}
                />
                <output>{lab.swing > 0.5 ? t('styleLab.feelSwing', { percent: feelPercent }) : t('styleLab.feelStraight')}</output>
              </span>
            </label>
          )}
          {writes && !has[tab].B && (
            <button className="chip" onClick={() => addLayer('B')} title={t(tab === 'drums' ? 'styleLab.grooveBTitle' : 'styleLab.variation.addTitle')}>
              {t('styleLab.variation.add')}
            </button>
          )}
          {tab === 'drums' && !lab.fill && (
            <button className="chip" onClick={() => addLayer('fill')} title={t('styleLab.fillTitle')}>
              {t('styleLab.addFill')}
            </button>
          )}
          {writes && layer !== 'A' && (
            <button className="chip" onClick={removeLayer}>
              {removeName}
            </button>
          )}
          {tab === 'drums' && (
            <>
              {layer !== 'fill' && (
                <span className="lab-length" role="group" aria-label={t('styleLab.length')}>
                  {([1, 2] as const).map((n) => (
                    <button key={n} className="chip" aria-pressed={lab.bars === n} onClick={() => onChange(setBars(lab, n))}>
                      {t(n === 1 ? 'styleLab.bars.one' : 'styleLab.bars.other', { count: n })}
                    </button>
                  ))}
                </span>
              )}
              <button className="chip" aria-pressed={maybeMode} onClick={() => setMaybeMode(!maybeMode)}>
                {t('styleLab.sometimes')}
              </button>
              <label className="check">
                <input type="checkbox" checked={lab.fills} onChange={(e) => onChange({ ...lab, fills: e.target.checked })} />
                {t('styleLab.crashEachChorus')}
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={lab.ownFills !== false}
                  onChange={(e) => {
                    const { ownFills: _, ...rest } = lab
                    onChange(e.target.checked ? rest : { ...rest, ownFills: false })
                  }}
                />
                {t('styleLab.ownFills')}
              </label>
            </>
          )}
        </div>
      )}

      {tab === 'bass' && (
        <div className="lab-options">
          {[true, false].map((walking) => (
            <button key={String(walking)} className="chip" aria-pressed={lab.bass.walking === walking} onClick={() => onChange({ ...lab, bass: { ...lab.bass, walking } })}>
              {t(walking ? 'styleLab.bass.walking' : 'styleLab.bass.written')}
            </button>
          ))}
        </div>
      )}

      {writes && layers.length > 1 && (
        <div className="lab-options" role="group" aria-label={t(`styleLab.tab.${tab}`)}>
          {layers.map((which) => (
            <button
              key={which}
              className="chip"
              aria-pressed={layer === which}
              title={t(which === 'fill' ? 'styleLab.fillTitle' : tab === 'drums' ? 'styleLab.grooveBTitle' : 'styleLab.variation.addTitle')}
              onClick={() => pick(which)}
            >
              {layerName(which)}
            </button>
          ))}
        </div>
      )}

      {writes && (
        <LabGrid
          key={tab}
          label={t(`styleLab.tab.${tab}`)}
          count={count}
          perBeat={perBeat}
          perBar={one}
          now={now}
          rows={
            tab === 'drums'
              ? shownDrums.map((drum) => {
                  const name = t(DRUM_LABEL_KEYS[drum])
                  return {
                    key: drum,
                    name,
                    remove: {
                      label: t('styleLab.removeDrumAria', { drum: name }),
                      onRemove: () => {
                        const next = { ...drums }
                        delete next[drum]
                        setDrums(next)
                      },
                    },
                    cell: (i: number) => {
                      const cell = drums[drum]?.[i] ?? null
                      return {
                        level: cell ? level(cell.vel) : undefined,
                        maybe: cell?.chance !== undefined && cell.chance < 1,
                        label: cellName(name, i, cell ? levelText(cell.vel) : t('styleLab.state.off')),
                      }
                    },
                    onPress: (i: number, other: boolean) => {
                      const cell = drums[drum]?.[i] ?? null
                      setHit(drum, i, maybeMode || other ? toggleMaybe(cell) : nextCell(cell))
                    },
                  }
                })
              : tab === 'bass'
                ? BASS_ROWS.map((tone) => {
                    const name = t(BASS_LABEL_KEYS[tone])
                    return {
                      key: tone,
                      name,
                      cell: (i: number) => ({ level: bassSteps[i] === tone ? ('normal' as const) : undefined, label: cellName(name, i, onOff(bassSteps[i] === tone)) }),
                      onPress: (i: number) => {
                        const steps = bassSteps.map((was, k) => (k === i ? (was === tone ? null : tone) : was))
                        onChange(layer === 'B' ? { ...lab, bassB: steps } : { ...lab, bass: { ...lab.bass, steps } })
                      },
                    }
                  })
                : [
                    {
                      key: 'chord',
                      name: t('styleLab.chords.row'),
                      cell: (i: number) => ({ level: compSteps[i] ? ('normal' as const) : undefined, label: cellName(t('styleLab.chords.row'), i, onOff(compSteps[i])) }),
                      onPress: (i: number) => {
                        const steps = compSteps.map((on, k) => (k === i ? !on : on))
                        onChange(layer === 'B' ? { ...lab, compB: steps } : { ...lab, comp: steps })
                      },
                    },
                  ]
          }
        />
      )}

      {tab === 'drums' && (
        <div className="lab-foot">
          {otherDrums.length > 0 && (
            <select
              className="select"
              aria-label={t('styleLab.addDrumAria')}
              value=""
              onChange={(e) => {
                const drum = e.target.value as DrumName
                if (drum) setDrums({ ...drums, [drum]: Array.from({ length: count }, () => null) })
              }}
            >
              <option value="">{t('styleLab.addDrumOption')}</option>
              {otherDrums.map((d) => (
                <option key={d} value={d}>
                  {t(DRUM_LABEL_KEYS[d])}
                </option>
              ))}
            </select>
          )}
          {shownDrums.length > 0 && (
            <span className="lab-legend" aria-hidden="true">
              {LEVELS.map((l) => (
                <span key={l}>
                  <i className="lab-hit" data-level={l} /> {t(`styleLab.state.${l}`)}
                </span>
              ))}
              <span>
                <i className="lab-hit" data-level="normal" data-maybe="" /> {t('styleLab.sometimes')}
              </span>
            </span>
          )}
        </div>
      )}
    </section>
  )
}

// What is needed now and then
function LabMenu(props: StyleLabProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [sure, setSure] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = () => {
    setOpen(false)
    setSure(false)
  }
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close()
    }
    window.addEventListener('pointerdown', onPointer)
    return () => window.removeEventListener('pointerdown', onPointer)
  }, [open])

  const said = (state: CopyState, done: string, idle: string) => (state === 'copied' ? done : state === 'failed' ? t('share.copyFailed') : idle)
  return (
    <div
      ref={ref}
      className="lab-menu-wrap"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        e.preventDefault()
        close()
        ref.current?.querySelector('button')?.focus()
      }}
    >
      <button className="icon-button" aria-label={t('editor.more')} title={t('editor.more')} aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <div className="lab-menu" role="group" aria-label={t('editor.more')}>
          <button onClick={props.onShare} title={t('styleLab.shareTitle')}>
            {said(props.shareState, t('share.linkCopied'), t('styleLab.shareLink'))}
          </button>
          <button
            disabled={!props.kept}
            onClick={() => {
              close()
              props.onDuplicate()
            }}
          >
            {t('tuneMenu.duplicate')}
          </button>
          <button
            disabled={!props.changed}
            onClick={() => {
              close()
              props.onReset()
            }}
          >
            {t('styleLab.undoAll')}
          </button>
          <button className="lab-menu-danger" disabled={!props.kept} onClick={() => (sure ? props.onDelete() : setSure(true))}>
            {t(sure ? 'styleLab.deleteConfirm' : 'common.delete')}
          </button>
          <hr />
          <button onClick={props.onSend} title={t('styleLab.sendTitle')}>
            {said(props.sent, t('styleLab.copied'), t('styleLab.send'))} <span aria-hidden="true">↗</span>
          </button>
        </div>
      )}
    </div>
  )
}
