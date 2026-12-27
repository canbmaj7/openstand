import type { Heard } from './bandHeard'
import { BandNotes } from './BandNotes'
import { BandRollView, type BandRollProps } from './BandRollView'
import { useCallback, useState, type ReactNode } from 'react'
import { useT, type TranslationKey } from '../i18n'
import { chordKey, chordSpellLabel, chordToneData, type Chord } from '../music/chords'
import { guitarShapes, ukuleleShapes } from '../music/fretboard'
import { GUITAR_VOICINGS, jazzGuitarShapes, type GuitarVoicing } from '../music/jazzGuitar'
import type { TwoFive } from '../music/findChords'
import { scaleNoteNames, scalesForChord } from '../music/scales'
import type { Clef } from '../music/scaleStaff'
import { FretDiagram, PianoKeyboard } from './ChordHelperDiagrams'
import { PIANO_VOICINGS, pianoVoicings, type PianoVoicing } from '../music/pianoVoicings'
import { PianoVoicings } from './PianoVoicings'
import { ChordHelperScales } from './ChordHelperScales'
import { loadLeftHanded, saveLeftHanded } from './leftHanded'
import { NeckDiagram } from './NeckDiagram'
import type { TuneStep } from '../music/guitarPath'
import { loadChordsPinned, saveChordsPinned } from './chordsPin'
import { ChordsWindow } from './ChordsWindow'
import { ChordSearch } from './ChordSearch'
import { ScaleChords } from './ScaleChords'
import { ChordHelperSteps } from './ChordHelperSteps'
import { ChordHelperTune } from './ChordHelperTune'
import { TwoFives } from './TwoFives'
import { Popover } from './Popover'
import './chordHelper.css'
import './chordHelperHear.css'
import './chordHelperTune.css'

export type HelperView = 'both' | 'keyboard' | 'guitar' | 'ukulele'
export type HelperScope = 'chord' | 'tune' | 'steps' | 'band'

const HELPER_VIEW_KEY = 'openstand:helper-view'
const HELPER_BAND_KEY = 'openstand:helper-band'
const HELPER_SCOPE_KEY = 'openstand:helper-scope'
const HELPER_VOICING_KEY = 'openstand:helper-voicing'
const HELPER_PIANO_KEY = 'openstand:helper-piano'

const isGuitarVoicing = (value: unknown): value is GuitarVoicing => GUITAR_VOICINGS.includes(value as GuitarVoicing)
const isPianoVoicing = (value: unknown): value is PianoVoicing => PIANO_VOICINGS.includes(value as PianoVoicing)

const isOnOff = (value: unknown): value is 'on' | 'off' => value === 'on' || value === 'off'

function isHelperView(value: unknown): value is HelperView {
  return value === 'both' || value === 'keyboard' || value === 'guitar' || value === 'ukulele'
}

function isHelperScope(value: unknown): value is HelperScope {
  return value === 'chord' || value === 'tune' || value === 'steps' || value === 'band'
}

function loadSetting<T extends string>(key: string, fallback: T, valid: (value: unknown) => value is T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback
    const saved = localStorage.getItem(key)
    return valid(saved) ? saved : fallback
  } catch {
    return fallback
  }
}

function saveSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage may be disabled in private browsing
  }
}

interface ChordHelperProps {
  chord: Chord
  tuneChords: Chord[]
  twoFives: TwoFive[]
  steps: TuneStep[]
  playingStep: number
  loop: [number, number] | null
  onLoop: (loop: [number, number] | null) => void
  keyPc: number
  following: boolean
  onFollowChange: (follow: boolean) => void
  onPickChord: (chord: Chord) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  clef: Clef // the one the player reads
  canAudition: boolean
  onAudition: (chord: Chord, scale?: number[], notes?: number[]) => void
  readBand: () => Heard | null // what the band is playing at this moment, null when it is not
  band: () => Omit<BandRollProps, 'canAudition' | 'onHear'> | null // the whole arrangement, for the roll
  className?: string
  buttonLabel?: ReactNode
}

const VIEW_OPTIONS: { value: HelperView; labelKey: TranslationKey }[] = [
  { value: 'both', labelKey: 'chords.view.both' },
  { value: 'keyboard', labelKey: 'chords.view.keyboard' },
  { value: 'guitar', labelKey: 'chords.view.guitar' },
  { value: 'ukulele', labelKey: 'chords.view.ukulele' },
]

export type ChordHelperPanelProps = Omit<ChordHelperProps, 'open' | 'onOpenChange' | 'className' | 'buttonLabel'>

export function ChordHelperPanel({
  chord,
  tuneChords,
  twoFives,
  steps,
  playingStep,
  loop,
  onLoop,
  keyPc,
  following,
  onFollowChange,
  onPickChord,
  clef,
  canAudition,
  onAudition,
  readBand,
  band,
}: ChordHelperPanelProps) {
  const t = useT()
  const key = chordKey(chord)
  const [picked, setPicked] = useState<{ chordKey: string; scaleId: string } | null>(null)
  const [view, setView] = useState<HelperView>(() => loadSetting(HELPER_VIEW_KEY, 'both', isHelperView))
  const [scope, setScope] = useState<HelperScope>(() => loadSetting(HELPER_SCOPE_KEY, 'chord', isHelperScope))

  const [voicing, setVoicing] = useState<GuitarVoicing>(() => loadSetting(HELPER_VOICING_KEY, 'open', isGuitarVoicing))
  const [pianoKind, setPianoKind] = useState<PianoVoicing>(() => loadSetting(HELPER_PIANO_KEY, 'close', isPianoVoicing))
  const [bandShown, setBandShown] = useState(() => loadSetting(HELPER_BAND_KEY, 'off', isOnOff) === 'on')
  const [leftHanded, setLeftHanded] = useState(loadLeftHanded)

  const handleViewChange = (next: HelperView) => {
    setView(next)
    saveSetting(HELPER_VIEW_KEY, next)
  }

  const handleScopeChange = (next: HelperScope) => {
    setScope(next)
    saveSetting(HELPER_SCOPE_KEY, next)
  }

  const handlePickChord = (next: Chord) => {
    onPickChord(next)
    handleScopeChange('chord')
  }

  const scales = scalesForChord(chord)
  const activeScale = (picked?.chordKey === key && scales.find((s) => s.id === picked.scaleId)) || scales[0]

  const written = scope === 'band' ? band() : null
  const hear = useCallback((c: Chord, notes: number[]) => onAudition(c, undefined, notes), [onAudition])
  const label = chordSpellLabel(chord, keyPc)
  const { rootName, toneNames, chordKeys } = chordToneData(chord, keyPc)
  const pcs = (keys: Iterable<number>) => new Set([...keys].map((k) => k % 12))
  const scaleKeys = new Set(activeScale.intervals.map((i) => chord.root + i))
  const scaleNames = scaleNoteNames(chord.root, activeScale, rootName)
  const instrument = view === 'ukulele' ? 'ukulele' : 'guitar'
  // A chord without the chosen kind of voicing (C5, Csus2) falls back to the open shapes
  const jazz = instrument === 'guitar' && voicing !== 'open' ? jazzGuitarShapes(chord, voicing) : []
  const shapes = jazz.length ? jazz : instrument === 'ukulele' ? ukuleleShapes(chord) : guitarShapes(chord)

  const keyboards = pianoVoicings(chord, pianoKind)

  const viewBar = (
    <div className="chords-view" role="group" aria-label={t('chords.showAria')}>
      {VIEW_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className="chords-view-btn"
          aria-pressed={view === opt.value}
          onClick={() => handleViewChange(opt.value)}
        >
          {t(opt.labelKey)}
        </button>
      ))}
    </div>
  )

  const guitarOptions = (
    <div className="chords-guitar-options">
      {instrument === 'guitar' && (
        <div className="chords-view" role="group" aria-label={t('chords.voicingAria')}>
          {GUITAR_VOICINGS.map((kind) => (
            <button
              key={kind}
              type="button"
              className="chords-view-btn"
              aria-pressed={voicing === kind}
              onClick={() => {
                setVoicing(kind)
                saveSetting(HELPER_VOICING_KEY, kind)
              }}
            >
              {t(`chords.voicing.${kind}`)}
            </button>
          ))}
        </div>
      )}
      <label className="check chords-follow">
        <input
          type="checkbox"
          checked={leftHanded}
          onChange={(e) => {
            setLeftHanded(e.target.checked)
            saveLeftHanded(e.target.checked)
          }}
        />
        {t('chords.leftHanded')}
      </label>
    </div>
  )

  return (
    <div className="chords-panel" aria-label={t('chords.panelAria')}>
      <div className="chords-view chords-scope" role="group" aria-label={t('chords.scopeAria')}>
        <button
          type="button"
          className="chords-view-btn"
          aria-pressed={scope === 'chord'}
          onClick={() => handleScopeChange('chord')}
        >
          {t('chords.scope.chord')}
        </button>
        <button
          type="button"
          className="chords-view-btn"
          aria-pressed={scope === 'tune'}
          onClick={() => handleScopeChange('tune')}
        >
          {t('chords.scope.tune')}
        </button>
        <button type="button" className="chords-view-btn" aria-pressed={scope === 'steps'} onClick={() => handleScopeChange('steps')}>
          {t('chords.scope.steps')}
        </button>
        <button type="button" className="chords-view-btn" aria-pressed={scope === 'band'} onClick={() => handleScopeChange('band')}>
          {t('chords.scope.band')}
        </button>
      </div>

      {scope === 'band' ? (
        written && <BandRollView {...written} canAudition={canAudition} onHear={hear} />
      ) : scope === 'steps' ? (
        <>
          {viewBar}
          {view !== 'keyboard' && guitarOptions}
          <ChordHelperSteps
            steps={steps}
            playingStep={playingStep}
            keyPc={keyPc}
            view={view}
            voicing={voicing}
            leftHanded={leftHanded}
            canAudition={canAudition}
            onAudition={onAudition}
          />
        </>
      ) : scope === 'tune' ? (
        <>
          {viewBar}
          <ChordHelperTune
            chords={tuneChords}
            keyPc={keyPc}
            view={view}
            voicing={voicing}
            leftHanded={leftHanded}
            onPickChord={handlePickChord}
          />
          <TwoFives twoFives={twoFives} keyPc={keyPc} loop={loop} onLoop={onLoop} />
        </>
      ) : (
        <>
          <ChordSearch onPick={onPickChord} />
          <ScaleChords root={chord.root} scaleId={activeScale.id} onPick={onPickChord} />
          <div className="chords-head">
            <div className="chords-title-group">
              <h2 className="chords-name">{label}</h2>
              <span className="chords-tones">{toneNames.join(' ')}</span>
              <button
                type="button"
                className="chords-hear"
                aria-label={t('chords.hearAria')}
                disabled={!canAudition}
                onClick={() => onAudition(chord)}
              >
                <span aria-hidden="true">▶</span> {t('chords.hear')}
              </button>
            </div>
            <label className="check chords-follow">
              <input
                type="checkbox"
                checked={following}
                onChange={(e) => onFollowChange(e.target.checked)}
              />
              {t('chords.follow')}
            </label>
          </div>

          {viewBar}

          <label className="check chords-follow">
            <input
              type="checkbox"
              checked={bandShown}
              onChange={(e) => {
                setBandShown(e.target.checked)
                saveSetting(HELPER_BAND_KEY, e.target.checked ? 'on' : 'off')
              }}
            />
            {t('chords.bandNotes')}
          </label>
          {bandShown && <BandNotes read={readBand} />}

          {(view === 'both' || view === 'keyboard') && (
            <>
              <div className="chords-guitar-options">
              <div className="chords-view" role="group" aria-label={t('chords.pianoVoicingAria')}>
                {PIANO_VOICINGS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className="chords-view-btn"
                    aria-pressed={pianoKind === kind}
                    onClick={() => {
                      setPianoKind(kind)
                      saveSetting(HELPER_PIANO_KEY, kind)
                    }}
                  >
                    {t(`chords.pianoVoicing.${kind}`)}
                  </button>
                ))}
              </div>
              </div>
              {keyboards.length > 0 ? (
                <PianoVoicings
                  chord={chord}
                  label={label}
                  rootName={rootName}
                  voicings={keyboards}
                  canAudition={canAudition}
                  onHear={(notes) => onAudition(chord, undefined, notes)}
                />
              ) : (
                <PianoKeyboard label={label} toneNames={toneNames} chordKeys={chordKeys} scaleKeys={scaleKeys} />
              )}
            </>
          )}

          {(view === 'both' || view === 'guitar' || view === 'ukulele') && (
            <>
              {guitarOptions}
              <div className={shapes.length > 2 ? 'chords-guitars chords-guitars-many' : 'chords-guitars'}>
                {shapes.map((shape, i) => (
                  <FretDiagram key={i} instrument={instrument} label={label} shape={shape} position={i + 1} leftHanded={leftHanded} />
                ))}
              </div>
              <NeckDiagram
                instrument={instrument}
                label={label}
                scaleName={activeScale.name}
                root={chord.root}
                chordPcs={pcs(chordKeys)}
                scalePcs={pcs(scaleKeys)}
                leftHanded={leftHanded}
              />
              <p className="chords-neck-key">
                <span className="neck-swatch neck-swatch-root" /> {t('chords.neckRoot')}
                <span className="neck-swatch neck-swatch-chord" /> {t('chords.neckChord')}
                <span className="neck-swatch neck-swatch-scale" /> {t('chords.neckScale')}
              </p>
            </>
          )}

          <ChordHelperScales
            scales={scales}
            activeScaleId={activeScale.id}
            scaleNames={scaleNames}
            root={chord.root}
            chordPcs={pcs(chordKeys)}
            clef={clef}
            canAudition={canAudition}
            onSelectScale={(scaleId) => setPicked({ chordKey: key, scaleId })}
            onAuditionScale={(intervals) => onAudition(chord, intervals)}
          />
        </>
      )}
    </div>
  )
}

export function ChordHelper({
  open,
  onOpenChange,
  className,
  buttonLabel,
  ...panelProps
}: ChordHelperProps) {
  const t = useT()
  const [pinned, setPinned] = useState(loadChordsPinned)
  const pin = (next: boolean) => {
    setPinned(next)
    saveChordsPinned(next)
  }

  return (
    <Popover
      id="chords"
      className={className ? `chords ${className}` : 'chords'}
      active={!panelProps.following}
      open={open}
      stays={pinned}
      onOpenChange={onOpenChange}
      label={
        buttonLabel ? (
          buttonLabel
        ) : (
          <>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
              <path d="M6 2.5v11M10 2.5v11M4.5 2.5v6.5M8.5 2.5v6.5" />
            </svg>
            {t('chords.button')}
          </>
        )
      }
    >
      {(close) => (
        <ChordsWindow pinned={pinned} onPin={pin} onClose={close}>
          <ChordHelperPanel {...panelProps} />
        </ChordsWindow>
      )}
    </Popover>
  )
}
