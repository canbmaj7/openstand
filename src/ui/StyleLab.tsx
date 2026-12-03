import { useState } from 'react'
import { useT, type TranslationKey } from '../i18n'
import type { DrumName } from '../styles/drums'
import { STYLES } from '../styles'
import {
  BASS_ROWS,
  DRUM_ROWS,
  barSteps,
  copyLayer,
  drumSteps,
  setBars,
  STEPS_PER_BEAT,
  type DrumCell,
  type DrumLayer,
  type LabStyle,
} from '../styles/lab'
import type { BassTone } from '../styles/types'

const DRUM_LABEL_KEYS: Record<DrumName, TranslationKey> = {
  kick: 'styleLab.drum.kick',
  sidestick: 'styleLab.drum.sidestick',
  snare: 'styleLab.drum.snare',
  clap: 'styleLab.drum.clap',
  snare2: 'styleLab.drum.snare2',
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
}

// A click goes from nothing to a normal hit, an accent, a soft (ghost) hit and back to nothing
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

// Pattern A, and B when there is one: the band switches between the two as it plays
function Variations(props: {
  noun: string
  nounLower: string
  hasB: boolean
  onB: boolean
  onSelect: (b: boolean) => void
  onAdd: () => void
  onRemove: () => void
}) {
  const t = useT()
  return (
    <>
      <button className="chip" aria-pressed={!props.onB} onClick={() => props.onSelect(false)}>
        {props.hasB ? t('styleLab.variation.a', { noun: props.noun }) : props.noun}
      </button>
      {props.hasB ? (
        <button className="chip" aria-pressed={props.onB} onClick={() => props.onSelect(true)}>
          {t('styleLab.variation.b', { noun: props.noun })}
        </button>
      ) : (
        <button className="chip" onClick={props.onAdd} title={t('styleLab.variation.addTitle')}>
          {t('styleLab.variation.add')}
        </button>
      )}
      {props.onB && (
        <button className="chip" onClick={props.onRemove}>
          {t('styleLab.variation.remove', { noun: props.nounLower })}
        </button>
      )}
    </>
  )
}

type Tab = 'drums' | 'bass' | 'chords'
// Which drum part the grid shows: groove A, variation B or the last-bar fill
type Layer = 'A' | 'B' | 'fill'
const LAYER_KEY = { A: 'drums', B: 'drumsB', fill: 'fill' } as const

interface StyleLabProps {
  lab: LabStyle
  startFromId: string
  dirty: boolean
  confirmClose: boolean
  onChange: (lab: LabStyle) => void
  onStartFrom: (styleId: string) => void
  canUndo: boolean
  onUndo: () => void
  step: number | null // sixteenth being heard within the drum groove, while playing
  onCopy: () => void
  copyState: CopyState
  onSend: () => void
  onClose: () => void
  onSaveAndClose: () => void
  onDiscardClose: () => void
  onKeepEditing: () => void
  myStyles: { id: string; name: string }[] // saved in this browser
  isSaved: boolean // a style with this name is in My styles
  onShare: () => void
  shareState: CopyState
  onDelete: () => void
}

type CopyState = 'idle' | 'copied' | 'failed'

export function StyleLab(props: StyleLabProps) {
  const t = useT()
  const { lab, onChange, onStartFrom, canUndo, onUndo, step, onCopy, copyState, onSend, onClose } = props
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [tab, setTab] = useState<Tab>('drums')
  const [maybeMode, setMaybeMode] = useState(false) // clicks mark hits that play only sometimes
  const [chosenLayer, setLayer] = useState<Layer>('A')
  const one = barSteps(lab)
  // A layer that was removed (or never there, after Start from) falls back to groove A
  const layer: Layer = chosenLayer === 'B' && !lab.drumsB ? 'A' : chosenLayer === 'fill' && !lab.fill ? 'A' : chosenLayer
  const drums: DrumLayer = lab[LAYER_KEY[layer]] ?? {}
  const setDrums = (next: DrumLayer) => onChange({ ...lab, [LAYER_KEY[layer]]: next })
  const steps = layer === 'fill' ? one : drumSteps(lab)
  const shownDrums = DRUM_ROWS.filter((d) => drums[d])
  const otherDrums = DRUM_ROWS.filter((d) => !drums[d])

  const setDrum = (drum: DrumName, i: number, cell: DrumCell | null) => {
    const row = (drums[drum] ?? Array.from({ length: steps }, () => null)).slice()
    row[i] = cell
    setDrums({ ...drums, [drum]: row })
  }
  // A new variation or fill starts as a copy of groove A, ready to change
  const addLayer = (which: 'B' | 'fill') => {
    onChange({
      ...lab,
      [LAYER_KEY[which]]: copyLayer(lab.drums, which === 'fill' ? one : drumSteps(lab)),
    })
    setLayer(which)
  }
  const removeLayer = () => {
    onChange({ ...lab, [LAYER_KEY[layer]]: null })
    setLayer('A')
  }
  const playhead = layer === 'fill' ? null : step

  const [bassPickB, setBassPickB] = useState(false)
  const bassOnB = bassPickB && !!lab.bassB
  const bassSteps = (bassOnB ? lab.bassB : lab.bass.steps) ?? lab.bass.steps
  const setBassSteps = (next: typeof bassSteps) =>
    onChange(bassOnB ? { ...lab, bassB: next } : { ...lab, bass: { ...lab.bass, steps: next } })
  const [compPickB, setCompPickB] = useState(false)
  const compOnB = compPickB && !!lab.compB
  const compSteps = (compOnB ? lab.compB : lab.comp) ?? lab.comp
  const setCompSteps = (next: boolean[]) => onChange(compOnB ? { ...lab, compB: next } : { ...lab, comp: next })

  const columns = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      [
        'lab-cell',
        i % STEPS_PER_BEAT === 0 && 'lab-beat',
        i % one === 0 && i > 0 && 'lab-bar',
        playhead !== null && playhead % count === i && 'lab-now',
      ]
        .filter(Boolean)
        .join(' '),
    )

  const feelPercent = Math.round(lab.swing * 100)
  const levelText = (vel: number) =>
    vel < 66 ? t('styleLab.state.soft') : vel < 104 ? t('styleLab.state.normal') : t('styleLab.state.accent')

  return (
    <section className="lab" aria-label={t('styleLab.title')}>
      <div className="lab-head">
        <h2 className="lab-title">{t('styleLab.title')}</h2>
        {props.dirty && <span className="lab-unsaved">{t('styleLab.unsaved')}</span>}
        <label className="field">
          <span className="label">{t('styleLab.startFrom')}</span>
          <select className="select" value={props.startFromId} onChange={(e) => onStartFrom(e.target.value)}>
            <optgroup label={t('styleLab.stylesGroup')}>
              {STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
            {props.myStyles.length > 0 && (
              <optgroup label={t('styleLab.myStylesGroup')}>
                {props.myStyles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        {canUndo && (
          <button className="chip" onClick={onUndo}>
            {t('common.undo')}
          </button>
        )}
        <label className="field field-text">
          <span className="label">{t('styleLab.name')}</span>
          <input className="text-input" value={lab.name} onChange={(e) => onChange({ ...lab, name: e.target.value })} />
        </label>
        <label className="field">
          <span className="label">{t('styleLab.feel')}</span>
          <span className="lab-swing">
            <input
              type="range"
              min={50}
              max={75}
              value={feelPercent}
              aria-valuetext={
                lab.swing > 0.5 ? t('styleLab.feelSwingAria', { percent: feelPercent }) : t('styleLab.feelStraightAria')
              }
              onChange={(e) => onChange({ ...lab, swing: Number(e.target.value) / 100 })}
            />
            <output>{lab.swing > 0.5 ? t('styleLab.feelSwing', { percent: feelPercent }) : t('styleLab.feelStraight')}</output>
          </span>
        </label>
        <span className="editor-spacer" />
        <div
          className="lab-actions"
          role={props.confirmClose ? 'alert' : undefined}
          aria-label={props.confirmClose ? t('styleLab.unsaved') : undefined}
        >
          {props.confirmClose ? (
            <>
              <button className="chip chip-primary" onClick={props.onSaveAndClose}>
                {t('styleLab.saveAndClose')}
              </button>
              <button className="chip chip-danger" onClick={props.onDiscardClose}>
                {t('styleLab.discard')}
              </button>
              <button className="chip" onClick={props.onKeepEditing}>
                {t('styleLab.keepEditing')}
              </button>
            </>
          ) : (
            <>
              {props.isSaved && (
                <button
                  className={confirmDelete ? 'chip chip-danger' : 'chip'}
                  onClick={() => (confirmDelete ? props.onDelete() : setConfirmDelete(true))}
                  onBlur={() => setConfirmDelete(false)}
                >
                  {confirmDelete ? t('styleLab.deleteConfirm') : t('common.delete')}
                </button>
              )}
              <button
                className="chip"
                onClick={props.onShare}
                title={t('styleLab.shareTitle')}
              >
                {props.shareState === 'copied'
                  ? t('share.linkCopied')
                  : props.shareState === 'failed'
                    ? t('share.copyFailed')
                    : t('styleLab.shareLink')}
              </button>
              <button className="chip" onClick={onCopy}>
                {copyState === 'copied'
                  ? t('styleLab.copied')
                  : copyState === 'failed'
                    ? t('share.copyFailed')
                    : t('styleLab.copyCode')}
              </button>
              <button
                className="chip chip-primary"
                onClick={onSend}
                title={t('styleLab.sendTitle')}
              >
                {t('styleLab.send')}
              </button>
              <button className="icon-button lab-close" aria-label={t('styleLab.closeAria')} onClick={onClose}>
                ×
              </button>
            </>
          )}
        </div>
      </div>

      <div className="lab-tabs" role="tablist">
        {(['drums', 'bass', 'chords'] as Tab[]).map((tabItem) => (
          <button
            key={tabItem}
            role="tab"
            className="chip"
            aria-selected={tab === tabItem}
            aria-pressed={tab === tabItem}
            onClick={() => setTab(tabItem)}
          >
            {tabItem === 'drums' ? t('styleLab.tab.drums') : tabItem === 'bass' ? t('styleLab.tab.bass') : t('styleLab.tab.chords')}
          </button>
        ))}
        <span className="lab-hint">
          {tab === 'drums'
            ? maybeMode
              ? t('styleLab.hint.maybe')
              : layer === 'B'
                ? t('styleLab.hint.drumsB')
                : layer === 'fill'
                  ? t('styleLab.hint.fill')
                  : t('styleLab.hint.drumsA')
            : tab === 'bass'
              ? t('styleLab.hint.bass')
              : t('styleLab.hint.chords')}
        </span>
      </div>

      {tab === 'drums' && (
        <>
          <div className="lab-options" role="group" aria-label={t('styleLab.drumPartAria')}>
            <button className="chip" aria-pressed={layer === 'A'} onClick={() => setLayer('A')}>
              {lab.drumsB ? t('styleLab.grooveA') : t('styleLab.groove')}
            </button>
            {lab.drumsB ? (
              <button className="chip" aria-pressed={layer === 'B'} onClick={() => setLayer('B')}>
                {t('styleLab.grooveB')}
              </button>
            ) : (
              <button className="chip" onClick={() => addLayer('B')} title={t('styleLab.grooveBTitle')}>
                {t('styleLab.variation.add')}
              </button>
            )}
            {lab.fill ? (
              <button className="chip" aria-pressed={layer === 'fill'} onClick={() => setLayer('fill')}>
                {t('styleLab.fill')}
              </button>
            ) : (
              <button
                className="chip"
                onClick={() => addLayer('fill')}
                title={t('styleLab.fillTitle')}
              >
                {t('styleLab.addFill')}
              </button>
            )}
            {layer !== 'A' && (
              <button className="chip" onClick={removeLayer}>
                {layer === 'B' ? t('styleLab.removeGrooveB') : t('styleLab.removeFill')}
              </button>
            )}
          </div>
          <div className="lab-options">
            {layer !== 'fill' && (
              <>
                <span className="label">{t('styleLab.length')}</span>
                {([1, 2] as const).map((n) => (
                  <button key={n} className="chip" aria-pressed={lab.bars === n} onClick={() => onChange(setBars(lab, n))}>
                    {t(n === 1 ? 'styleLab.bars.one' : 'styleLab.bars.other', { count: n })}
                  </button>
                ))}
              </>
            )}
            <button className="chip" aria-pressed={maybeMode} onClick={() => setMaybeMode(!maybeMode)}>
              {t('styleLab.sometimes')}
            </button>
            <label className="check">
              <input type="checkbox" checked={lab.fills} onChange={(e) => onChange({ ...lab, fills: e.target.checked })} />
              {t('styleLab.crashEachChorus')}
            </label>
            {otherDrums.length > 0 && (
              <select
                className="select"
                aria-label={t('styleLab.addDrumAria')}
                value=""
                onChange={(e) => {
                  const drum = e.target.value as DrumName
                  if (drum)
                    setDrums({
                      ...drums,
                      [drum]: Array.from({ length: steps }, () => null),
                    })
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
          </div>
          <div className="lab-grid-wrap">
            <table className="lab-grid">
              <tbody>
                {shownDrums.map((drum) => {
                  const drumLabel = t(DRUM_LABEL_KEYS[drum])
                  return (
                  <tr key={drum}>
                    <th scope="row">
                      <button
                        className="lab-row-remove"
                        aria-label={t('styleLab.removeDrumAria', { drum: drumLabel })}
                        title={t('styleLab.removeDrumTitle')}
                        onClick={() => {
                          const next = { ...drums }
                          delete next[drum]
                          setDrums(next)
                        }}
                      >
                        ×
                      </button>
                      {drumLabel}
                    </th>
                    {columns(steps).map((cls, i) => {
                      const cell = drums[drum]?.[i] ?? null
                      return (
                        <td key={i} className={cls}>
                          <button
                            className="lab-hit"
                            data-level={cell ? level(cell.vel) : undefined}
                            data-maybe={cell?.chance !== undefined && cell.chance < 1 ? '' : undefined}
                            aria-label={t('styleLab.cellAria', {
                              item: drumLabel,
                              beat: Math.floor(i / STEPS_PER_BEAT) + 1,
                              step: (i % STEPS_PER_BEAT) + 1,
                              state: cell ? levelText(cell.vel) : t('styleLab.state.off'),
                            })}
                            onClick={() => setDrum(drum, i, maybeMode ? toggleMaybe(cell) : nextCell(cell))}
                            onContextMenu={(e) => {
                              e.preventDefault()
                              setDrum(drum, i, toggleMaybe(cell))
                            }}
                          />
                        </td>
                      )
                    })}
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'bass' && (
        <>
          <div className="lab-options">
            <button
              className="chip"
              aria-pressed={lab.bass.walking}
              onClick={() => onChange({ ...lab, bass: { ...lab.bass, walking: true } })}
            >
              {t('styleLab.bass.walking')}
            </button>
            <button
              className="chip"
              aria-pressed={!lab.bass.walking}
              onClick={() => onChange({ ...lab, bass: { ...lab.bass, walking: false } })}
            >
              {t('styleLab.bass.written')}
            </button>
            {!lab.bass.walking && (
              <>
                <span className="lab-divider" />
                <Variations
                  noun={t('styleLab.variation.line')}
                  nounLower={t('styleLab.variation.lineLower')}
                  hasB={!!lab.bassB}
                  onB={bassOnB}
                  onSelect={setBassPickB}
                  onAdd={() => {
                    onChange({ ...lab, bassB: lab.bass.steps.slice() })
                    setBassPickB(true)
                  }}
                  onRemove={() => {
                    onChange({ ...lab, bassB: null })
                    setBassPickB(false)
                  }}
                />
              </>
            )}
          </div>
          {lab.bass.walking ? (
            <p className="lab-note">{t('styleLab.bass.walkingNote')}</p>
          ) : (
            <div className="lab-grid-wrap">
              <table className="lab-grid">
                <tbody>
                  {BASS_ROWS.map((tone) => {
                    const toneLabel = t(BASS_LABEL_KEYS[tone])
                    return (
                    <tr key={tone}>
                      <th scope="row">{toneLabel}</th>
                      {columns(one).map((cls, i) => {
                        const on = bassSteps[i] === tone
                        return (
                          <td key={i} className={cls}>
                            <button
                              className="lab-hit"
                              data-level={on ? 'normal' : undefined}
                              aria-label={t('styleLab.cellAria', {
                                item: toneLabel,
                                beat: Math.floor(i / STEPS_PER_BEAT) + 1,
                                step: (i % STEPS_PER_BEAT) + 1,
                                state: on ? t('styleLab.state.on') : t('styleLab.state.off'),
                              })}
                              onClick={() => {
                                const next = bassSteps.slice()
                                next[i] = on ? null : tone
                                setBassSteps(next)
                              }}
                            />
                          </td>
                        )
                      })}
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'chords' && (
        <>
          <div className="lab-options">
            <Variations
              noun={t('styleLab.variation.pattern')}
              nounLower={t('styleLab.variation.patternLower')}
              hasB={!!lab.compB}
              onB={compOnB}
              onSelect={setCompPickB}
              onAdd={() => {
                onChange({ ...lab, compB: lab.comp.slice() })
                setCompPickB(true)
              }}
              onRemove={() => {
                onChange({ ...lab, compB: null })
                setCompPickB(false)
              }}
            />
          </div>
          <div className="lab-grid-wrap">
            <table className="lab-grid">
              <tbody>
                <tr>
                  <th scope="row">{t('styleLab.chords.row')}</th>
                  {columns(one).map((cls, i) => (
                    <td key={i} className={cls}>
                      <button
                        className="lab-hit"
                        data-level={compSteps[i] ? 'normal' : undefined}
                        aria-label={t('styleLab.cellAria', {
                          item: t('styleLab.chords.row'),
                          beat: Math.floor(i / STEPS_PER_BEAT) + 1,
                          step: (i % STEPS_PER_BEAT) + 1,
                          state: compSteps[i] ? t('styleLab.state.on') : t('styleLab.state.off'),
                        })}
                        onClick={() => {
                          const next = compSteps.slice()
                          next[i] = !next[i]
                          setCompSteps(next)
                        }}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
