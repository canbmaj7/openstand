import { useT, type TranslationKey } from '../i18n'
import type { Scale } from '../music/scales'
import { scaleOnStaff, type Clef } from '../music/scaleStaff'
import { ScaleStaff } from './ScaleStaff'

interface ChordHelperScalesProps {
  scales: Scale[]
  activeScaleId: string
  scaleNames: string[]
  root: number
  chordPcs: Set<number>
  clef: Clef
  canAudition: boolean
  onSelectScale: (scaleId: string) => void
  onAuditionScale: (intervals: number[]) => void
}

const SCALE_KEYS: Record<string, { name: TranslationKey; note: TranslationKey }> = {
  ionian: { name: 'chords.scale.ionian.name', note: 'chords.scale.ionian.note' },
  lydian: { name: 'chords.scale.lydian.name', note: 'chords.scale.lydian.note' },
  'major-pentatonic': { name: 'chords.scale.major-pentatonic.name', note: 'chords.scale.major-pentatonic.note' },
  mixolydian: { name: 'chords.scale.mixolydian.name', note: 'chords.scale.mixolydian.note' },
  'bebop-dominant': { name: 'chords.scale.bebop-dominant.name', note: 'chords.scale.bebop-dominant.note' },
  'lydian-dominant': { name: 'chords.scale.lydian-dominant.name', note: 'chords.scale.lydian-dominant.note' },
  altered: { name: 'chords.scale.altered.name', note: 'chords.scale.altered.note' },
  'half-whole': { name: 'chords.scale.half-whole.name', note: 'chords.scale.half-whole.note' },
  'whole-tone': { name: 'chords.scale.whole-tone.name', note: 'chords.scale.whole-tone.note' },
  'mixolydian-pentatonic': { name: 'chords.scale.mixolydian-pentatonic.name', note: 'chords.scale.mixolydian-pentatonic.note' },
  dorian: { name: 'chords.scale.dorian.name', note: 'chords.scale.dorian.note' },
  aeolian: { name: 'chords.scale.aeolian.name', note: 'chords.scale.aeolian.note' },
  phrygian: { name: 'chords.scale.phrygian.name', note: 'chords.scale.phrygian.note' },
  'minor-pentatonic': { name: 'chords.scale.minor-pentatonic.name', note: 'chords.scale.minor-pentatonic.note' },
  'melodic-minor': { name: 'chords.scale.melodic-minor.name', note: 'chords.scale.melodic-minor.note' },
  'harmonic-minor': { name: 'chords.scale.harmonic-minor.name', note: 'chords.scale.harmonic-minor.note' },
  locrian: { name: 'chords.scale.locrian.name', note: 'chords.scale.locrian.note' },
  'locrian-nat2': { name: 'chords.scale.locrian-nat2.name', note: 'chords.scale.locrian-nat2.note' },
  'whole-half': { name: 'chords.scale.whole-half.name', note: 'chords.scale.whole-half.note' },
  'lydian-augmented': { name: 'chords.scale.lydian-augmented.name', note: 'chords.scale.lydian-augmented.note' },
}

export function ChordHelperScales({
  scales,
  activeScaleId,
  scaleNames,
  root,
  chordPcs,
  clef,
  canAudition,
  onSelectScale,
  onAuditionScale,
}: ChordHelperScalesProps) {
  const t = useT()
  const intervals = (scales.find((s) => s.id === activeScaleId) ?? scales[0]).intervals

  return (
    <div className="chords-scales">
      <div className="chords-scale-bar">
        <span className="label">{t('chords.scales')}</span>
        <output className="sr-only" aria-label={t('chords.scaleNotesAria')}>
          {scaleNames.join(' ')}
        </output>
      </div>
      <ScaleStaff
        notes={scaleOnStaff(root, intervals, scaleNames, clef)}
        chordTones={[...intervals, 12].map((i) => chordPcs.has((root + i) % 12))}
        clef={clef}
      />
      <div className="chords-scale-list">
        {scales.map((s) => {
          const keys = SCALE_KEYS[s.id]
          const scaleName = keys ? t(keys.name) : s.name
          const scaleNote = keys ? t(keys.note) : s.note
          const hearLabel = t('chords.hearScale', { name: scaleName })
          return (
            <div key={s.id} className="scale-row">
              <button
                type="button"
                className="scale-item"
                aria-pressed={s.id === activeScaleId}
                onClick={() => onSelectScale(s.id)}
              >
                <span className="scale-head">
                  <span className="scale-name">{scaleName}</span>
                  {s.firstChoice && <span className="scale-badge">{t('chords.firstChoice')}</span>}
                </span>
                <span className="scale-note">{scaleNote}</span>
              </button>
              <button
                type="button"
                className="scale-hear"
                aria-label={hearLabel}
                title={hearLabel}
                disabled={!canAudition}
                onClick={() => onAuditionScale(s.intervals)}
              >
                <span aria-hidden="true">▶</span>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
