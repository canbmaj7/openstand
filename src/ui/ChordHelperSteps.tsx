import { useMemo, useState } from 'react'
import { useT } from '../i18n'
import { chordSpellLabel, chordToneData, type Chord } from '../music/chords'
import { guitarPath, sharedStrings, type TuneStep } from '../music/guitarPath'
import type { GuitarVoicing } from '../music/jazzGuitar'
import type { HelperView } from './ChordHelper'
import { FretDiagram, PianoKeyboard } from './ChordHelperDiagrams'
import './chordHelperSteps.css'

interface ChordHelperStepsProps {
  steps: TuneStep[]
  playingStep: number // the step the band is on, -1 when it isn't playing
  keyPc: number
  view: HelperView
  voicing: GuitarVoicing
  leftHanded: boolean
  canAudition: boolean
  onAudition: (chord: Chord) => void
}

const NEAR = [3, 6, 9] as const
const NO_SCALE = new Set<number>()

/** The tune chord by chord, each shape close to the one before; the next one is there to look ahead to. */
export function ChordHelperSteps({ steps, playingStep, keyPc, view, voicing, leftHanded, canAudition, onAudition }: ChordHelperStepsProps) {
  const t = useT()
  const [chosen, setChosen] = useState(0)
  const [near, setNear] = useState<number>(NEAR[0])
  const [tryFirst, setTryFirst] = useState(false)
  const [shown, setShown] = useState(-1)
  const keyboard = view === 'keyboard'
  const instrument = view === 'ukulele' ? 'ukulele' : 'guitar'
  const path = useMemo(
    () => (keyboard ? [] : guitarPath(steps.map((s) => s.chord), instrument === 'ukulele' ? 'ukulele' : voicing, near)),
    [steps, keyboard, instrument, voicing, near],
  )
  if (!steps.length) return <p className="chords-tune-empty">{t('chords.tuneEmpty')}</p>

  const index = playingStep >= 0 ? playingStep : Math.min(chosen, steps.length - 1)
  const next = (index + 1) % steps.length
  const stays = keyboard || next === index ? 0 : sharedStrings(path[index], path[next])
  const go = (to: number) => {
    setChosen((to + steps.length) % steps.length)
    setShown(-1)
  }

  const card = (i: number, now: boolean) => {
    const label = chordSpellLabel(steps[i].chord, keyPc)
    const hidden = tryFirst && shown !== i
    const { toneNames, chordKeys } = chordToneData(steps[i].chord, keyPc)
    return (
      <div className={now ? 'chords-step' : 'chords-step chords-step-next'}>
        <span className="chords-step-when">{now ? t('practice.barSingle', { n: steps[i].bar + 1 }) : t('chords.steps.next')}</span>
        <strong className="chords-step-name">{label}</strong>
        {hidden ? (
          <button type="button" className="chords-step-hidden" onClick={() => setShown(i)}>
            {t('chords.steps.show')}
          </button>
        ) : keyboard ? (
          <PianoKeyboard label={label} toneNames={toneNames} chordKeys={chordKeys} scaleKeys={NO_SCALE} />
        ) : (
          <>
            <FretDiagram instrument={instrument} label={label} shape={path[i]} position={1} leftHanded={leftHanded} />
            {view === 'both' && <PianoKeyboard label={label} toneNames={toneNames} chordKeys={chordKeys} scaleKeys={NO_SCALE} />}
          </>
        )}
      </div>
    )
  }

  return (
    <div className="chords-steps">
      <div className={keyboard ? 'chords-steps-pair chords-steps-pair-keyboard' : 'chords-steps-pair'}>
        {card(index, true)}
        {next !== index && card(next, false)}
      </div>
      {!keyboard && !tryFirst && stays > 0 && <p className="chords-steps-note">{t(stays === 1 ? 'chords.steps.stays.one' : 'chords.steps.stays.other', { count: stays })}</p>}
      <div className="chords-steps-nav">
        <button type="button" className="chip" disabled={playingStep >= 0} onClick={() => go(index - 1)}>
          {t('chords.steps.back')}
        </button>
        <span className="chords-steps-count">
          {index + 1} / {steps.length}
        </span>
        <button type="button" className="chip" disabled={playingStep >= 0} onClick={() => go(index + 1)}>
          {t('chords.steps.next')}
        </button>
        <button type="button" className="panel-text-btn" disabled={!canAudition} onClick={() => onAudition(steps[index].chord)}>
          {t('chords.hear')}
        </button>
      </div>
      <div className="chords-guitar-options">
        <label className="check chords-follow">
          <input type="checkbox" checked={tryFirst} onChange={(e) => setTryFirst(e.target.checked)} />
          {t('chords.steps.tryFirst')}
        </label>
        {!keyboard && (
          <label className="chords-steps-near">
            {t('chords.steps.near')}{' '}
            <select className="prow-select" value={near} onChange={(e) => setNear(Number(e.target.value))}>
              {NEAR.map((fret) => (
                <option key={fret} value={fret}>
                  {fret}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  )
}
