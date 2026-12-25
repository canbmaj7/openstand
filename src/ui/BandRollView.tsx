import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { chordKey, chordSpellLabel, spellRoot, transposeChord, type Chord } from '../music/chords'
import { degreeIn, isBlack, lastBy, nameIn, rollKeys, type BandRoll, type RollBar, type RollKey, type RollStroke } from './bandRoll'
import './bandRoll.css'

const BEAT = 40 // pixels
const SPARE = 8 // beats drawn above and below what is seen
const EAR = 0.22 // how far down the page the music is while it is followed
const LABELS_KEY = 'openstand:roll-labels'
const BASS_KEY = 'openstand:roll-bass'

export interface BandRollProps {
  roll: BandRoll
  shift: number // semitones from what sounds to what the player reads
  keyPcOf: (chorus: number) => number // the key written on the stand in a chorus
  readBeat: () => number | null // of the arrangement; null when the band is not playing
  playing: boolean
  canAudition: boolean
  onHear: (chord: Chord, notes: number[]) => void
  onPlayFrom?: (beat: number) => void // of the arrangement
}

function load(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage may be disabled in private browsing
  }
}

const percent = (part: number) => `${part * 100}%`

/** A keyboard across the top and time running down the page, with every note the band plays. */
export function BandRollView({ roll, shift, keyPcOf, readBeat, playing, canAudition, onHear, onPlayFrom }: BandRollProps) {
  const t = useT()
  const [degrees, setDegrees] = useState(() => load(LABELS_KEY) === 'degrees')
  const [withBass, setWithBass] = useState(() => load(BASS_KEY) === 'on')
  const [following, setFollowing] = useState(true)
  const [current, setCurrent] = useState(-1)
  const [seen, setSeen] = useState<[number, number]>([0, 20])
  const page = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)

  const keys = useMemo(() => {
    const low = withBass ? Math.min(roll.range[0], roll.bassLow) : roll.range[0]
    return rollKeys(Math.min(low, roll.range[1] - 12) + shift, roll.range[1] + shift)
  }, [roll, withBass, shift])
  const places = useMemo(() => new Map(keys.map((k) => [k.note, k])), [keys])

  const look = useCallback(() => {
    const el = page.current
    if (!el) return
    const step = (px: number) => Math.floor(px / BEAT / 4) * 4
    const next: [number, number] = [step(el.scrollTop) - SPARE, step(el.scrollTop + el.clientHeight) + 4 + SPARE]
    setSeen((was) => (was[0] === next[0] && was[1] === next[1] ? was : next))
  }, [])
  useLayoutEffect(() => {
    look()
    const resized = new ResizeObserver(look)
    if (page.current) resized.observe(page.current)
    return () => resized.disconnect()
  }, [look])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const beat = readBeat()
      if (beat === null) return
      const at = Math.max(0, Math.min(roll.beats, beat - roll.from))
      if (line.current) line.current.style.transform = `translateY(${at * BEAT}px)`
      if (following && page.current) page.current.scrollTop = at * BEAT - page.current.clientHeight * EAR
      setCurrent(lastBy(roll.strokes, at + 0.03))
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, following, readBeat, roll])

  const leave = () => playing && setFollowing(false)
  const pick = useCallback(
    (index: number) => {
      const { chord, notes } = roll.strokes[index]
      if (playing) setFollowing(false)
      setCurrent(index)
      // While the band plays, reading a chord adds nothing to it
      if (chord && canAudition) onHear(chord, notes.map((n) => n.note))
    },
    [roll, playing, canAudition, onHear],
  )

  const written = (chord: Chord, chorus: number) => {
    const keyPc = keyPcOf(chorus)
    const moved = shift ? transposeChord(chord, shift) : chord
    return { moved, label: chordSpellLabel(moved, keyPc), root: moved.spelled?.root ?? spellRoot(moved.root, keyPc) }
  }
  const labelsOf = (stroke: RollStroke, chorus: number): string[] => {
    if (!stroke.chord) return stroke.notes.map(() => '')
    const { moved, root } = written(stroke.chord, chorus)
    return stroke.notes.map(({ note }) => (degrees ? degreeIn(moved, note + shift) : nameIn(moved, root, note + shift)))
  }
  const chorusAt = (at: number) => roll.bars[Math.max(0, lastBy(roll.bars, at))]?.chorus ?? 0

  const [top, bottom] = seen
  const shownBars = roll.bars.slice(Math.max(0, lastBy(roll.bars, top)), lastBy(roll.bars, bottom) + 1)
  const first = Math.max(0, lastBy(roll.strokes, top - SPARE) + 1)
  const shown = roll.strokes.slice(first, lastBy(roll.strokes, bottom) + 1)
  const focus = roll.strokes[current]
  const lit = new Set(focus?.notes.map((n) => n.note + shift))
  const now = focus?.chord ? written(focus.chord, chorusAt(focus.at)) : null

  const option = (on: boolean, label: string, choose: () => void) => (
    <button type="button" className="chords-view-btn" aria-pressed={on} onClick={choose}>
      {label}
    </button>
  )

  return (
    <section className="band-roll" aria-label={t('chords.roll')}>
      <div className="band-roll-head">
        <p className="band-roll-now">
          {now ? (
            <>
              <b>{now.label}</b> <span>{labelsOf(focus, chorusAt(focus.at)).join(' ')}</span>
            </>
          ) : (
            t(roll.strokes.length ? 'chords.roll.hint' : 'chords.roll.empty')
          )}
        </p>
        <div className="chords-view" role="group" aria-label={t('chords.roll.labels')}>
          {option(!degrees, 'C E G', () => (setDegrees(false), save(LABELS_KEY, 'notes')))}
          {option(degrees, '1 3 5', () => (setDegrees(true), save(LABELS_KEY, 'degrees')))}
        </div>
        <label className="check chords-follow">
          <input type="checkbox" checked={withBass} onChange={(e) => (setWithBass(e.target.checked), save(BASS_KEY, e.target.checked ? 'on' : 'off'))} />
          {t('mixer.part.bass')}
        </label>
      </div>
      <div className="band-roll-frame">
        <div className="band-roll-page" ref={page} tabIndex={0} aria-label={t('chords.roll')} onScroll={look} onWheel={leave} onTouchMove={leave} onKeyDown={leave}>
          <Keyboard keys={keys} lit={lit} />
          <div className="band-roll-time" style={{ height: roll.beats * BEAT }}>
            {keys.map((k) => (k.black ? <i key={k.note} className="band-roll-lane" style={{ left: percent(k.left), width: percent(k.width) }} /> : null))}
            {shownBars.map((bar) => (
              <Bar key={bar.at} bar={bar} name={(chord) => written(chord, bar.chorus).label} onPlayFrom={onPlayFrom && (() => onPlayFrom(bar.at + roll.from))} />
            ))}
            {withBass &&
              roll.bass.slice(Math.max(0, lastBy(roll.bass, top - SPARE) + 1), lastBy(roll.bass, bottom) + 1).map((n, i) => {
                const key = places.get(n.note + shift)
                return key && <span key={i} className="band-roll-bass" style={{ left: percent(key.left), width: percent(key.width), top: n.at * BEAT, height: Math.max(6, n.beats * BEAT - 2) }} />
              })}
            {shown.map((stroke, i) => (
              <Stroke
                key={stroke.at}
                index={first + i}
                stroke={stroke}
                shift={shift}
                places={places}
                on={first + i === current}
                chord={stroke.chord ? written(stroke.chord, chorusAt(stroke.at)).label : ''}
                labels={labelsOf(stroke, chorusAt(stroke.at)).join(' ')}
                onPick={pick}
              />
            ))}
            {playing && <div className="band-roll-line" ref={line} />}
          </div>
        </div>
        {playing && !following && (
          <button type="button" className="band-roll-back" onClick={() => setFollowing(true)}>
            {t('chords.roll.follow')}
          </button>
        )}
      </div>
    </section>
  )
}

function Keyboard({ keys, lit }: { keys: RollKey[]; lit: Set<number> }) {
  return (
    <div className="band-roll-keys" aria-hidden="true">
      {[...keys]
        .sort((a, b) => Number(a.black) - Number(b.black))
        .map((k) => (
          <i key={k.note} className={`${k.black ? 'black' : 'white'}${lit.has(k.note) ? ' on' : ''}`} style={{ left: percent(k.left), width: percent(k.width) }}>
            {k.note % 12 === 0 && `C${k.note / 12 - 1}`}
          </i>
        ))}
    </div>
  )
}

function Bar({ bar, name, onPlayFrom }: { bar: RollBar; name: (chord: Chord) => string; onPlayFrom?: () => void }) {
  const t = useT()
  return (
    <div className="band-roll-bar" style={{ top: bar.at * BEAT, height: bar.beats * BEAT }}>
      {Array.from({ length: Math.ceil(bar.beats) - 1 }, (_, i) => (
        <i key={i} style={{ top: (i + 1) * BEAT }} />
      ))}
      {bar.measure >= 0 && (
        <button type="button" disabled={!onPlayFrom} aria-label={t('chords.roll.playFrom', { bar: bar.measure + 1, chorus: bar.chorus + 1 })} onClick={onPlayFrom}>
          {bar.measure + 1}
        </button>
      )}
      {bar.chords.map(({ at, chord }, i) =>
        i && chordKey(chord) === chordKey(bar.chords[i - 1].chord) ? null : (
          <b key={at} style={{ top: (at - bar.at) * BEAT }}>
            {name(chord)}
          </b>
        ),
      )}
    </div>
  )
}

interface StrokeProps {
  index: number
  stroke: RollStroke
  shift: number
  places: Map<number, RollKey>
  on: boolean
  chord: string
  labels: string
  onPick: (index: number) => void
}

const Stroke = memo(function Stroke({ index, stroke, shift, places, on, chord, labels, onPick }: StrokeProps) {
  const names = labels.split(' ')
  // On a narrow key the accidental goes under the letter
  const tall = (beats: number, name = '') => Math.max(name.length > 1 ? 24 : 14, beats * BEAT - 2)
  return (
    <button type="button" className={on ? 'band-roll-stroke on' : 'band-roll-stroke'} aria-label={`${chord}: ${labels}`} style={{ top: stroke.at * BEAT }} onClick={() => onPick(index)}>
      {stroke.notes.map(({ note, at, beats }, i) => {
        const key = places.get(note + shift)
        return (
          key && (
            <span key={note} className={isBlack(note + shift) ? 'black' : undefined} style={{ left: percent(key.left), width: percent(key.width), top: (at - stroke.at) * BEAT, height: tall(beats, names[i]) }}>
              {names[i]}
            </span>
          )
        )
      })}
    </button>
  )
})
