import { memo, useContext } from 'react'
import { chordKey, chordToneData, type Chord } from '../music/chords'
import { guitarShapes, ukuleleShapes, type FretShape } from '../music/fretboard'
import { FretDiagram, PianoKeyboard } from './ChordHelperDiagrams'
import { ChartLookContext } from './chartLook'
import { loadLeftHanded } from './leftHanded'

const NO_SCALE = new Set<number>()

// The search for a shape is too slow to repeat for every chord of every frame while the band plays
const shapes = new Map<string, FretShape>()
function shapeOf(chord: Chord, instrument: 'guitar' | 'ukulele'): FretShape {
  const key = `${instrument}:${chordKey(chord)}`
  let shape = shapes.get(key)
  if (!shape) shapes.set(key, (shape = (instrument === 'guitar' ? guitarShapes(chord) : ukuleleShapes(chord))[0]))
  return shape
}

const Drawing = memo(
  function Drawing({ chord, instrument, leftHanded }: { chord: Chord; instrument: 'guitar' | 'ukulele' | 'piano'; leftHanded: boolean }) {
    if (instrument !== 'piano') return <FretDiagram instrument={instrument} label="" shape={shapeOf(chord, instrument)} position={1} leftHanded={leftHanded} tight />
    const { toneNames, chordKeys } = chordToneData(chord, chord.root)
    return <PianoKeyboard label="" toneNames={toneNames} chordKeys={chordKeys} scaleKeys={NO_SCALE} />
  },
  (a, b) => a.instrument === b.instrument && a.leftHanded === b.leftHanded && chordKey(a.chord) === chordKey(b.chord),
)

/** How to hold the chord, drawn under its symbol; nothing unless the player asked for it. */
export function ChartDiagram({ chord }: { chord: Chord }) {
  const { diagrams } = useContext(ChartLookContext)
  if (diagrams === 'off') return null
  return (
    <span className={`chart-diagram chart-diagram-${diagrams}`} aria-hidden="true">
      <Drawing chord={chord} instrument={diagrams} leftHanded={loadLeftHanded()} />
    </span>
  )
}
