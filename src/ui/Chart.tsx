import { sectionLabel } from '../music/sections'
import { useContext, useEffect, useMemo, useRef, type CSSProperties, type ReactNode, type Ref } from 'react'
import { useT } from '../i18n'
import { repeatSigns, type RepeatSign } from '../music/repeatedBars'
import { beatsPerBar, isCompound, ROW_CELLS, type Chart as ChartData, type ChartBar, type TimeSignature } from '../music/chart'
import { type Chord, keyName as nameOfKey } from '../music/chords'
import { shownChord } from '../music/spelling'
import { chordAriaLabel } from '../music/chordText'
import type { ChordNames } from '../music/degrees'
import { groupsAt, timeAt } from '../music/edit'
import { hasMelody, keySignatureOf, shownMelody, staffHeight, staffLead, staffRange } from '../music/melody'
import type { StyleDefinition } from '../styles/types'
import { BarChord } from './ChordSymbol'
import { Highlight } from './Highlight'
import { FOLLOW_STEPS } from './playbackPosition'
import { ChartLookContext } from './chartLook'
import { MelodyStaff } from './MelodyStaff'
import { useChordRoom } from './useChordRoom'
import './melody.css'

// SMuFL glyphs from Petaluma Text
const GLYPH = { repeatLeft: '', repeatRight: '', segno: '', coda: '', fermata: '' }

interface ChartProps {
  chart: ChartData
  style: StyleDefinition
  transpose: number
  activeMeasure: number | null
  activeSubstitution?: (measure: number, chordIndex: number) => boolean
  beatInBar: number
  bpm?: number // how fast the highlighter goes on by itself until the next step
  barBeats: number
  range?: [number, number] | null // looped bars
  loop?: [number, number] | null // its ends can be dragged
  selectedBar?: number | null // the bar being edited
  selectedRange?: [number, number] | null // contiguous selected bars in the editor
  plain?: boolean
  chordNames?: ChordNames
  scale?: number
  fitScale?: number
  sheetRef?: Ref<HTMLElement>
  startAt?: string | null
  hiddenBars?: (barIndex: number) => boolean
  onReveal?: (barIndex: number) => void // a look at a bar whose chords are hidden
  showMelody?: boolean // the melody on a staff under the chords (default on)
  roomy?: boolean // half as many bars to a row when there is a staff (phones)
  showLyrics?: boolean // lyrics line under the bars (default on)
  onBarClick?: (index: number, shiftKey?: boolean) => void
  onChordClick?: (chord: Chord, barIndex: number, chordIndex: number) => void
  header?: ReactNode // replaces the title block, e.g. with inputs in the editor
}

interface PlacedBar {
  index: number
  bar: ChartBar
  column: number
  chords: { chord: Chord | null; altChord: Chord | null; symbol: string | null; beats: number; small?: boolean }[]
  opensRow: boolean // the first bar on its row, wherever the row comes from: it carries the number
  closesRow: boolean
}

const rowGap = (row: PlacedBar[]) => {
  const gap = Math.max(...row.map(({ bar }) => bar.gap ?? 0))
  return gap ? { marginTop: `calc(var(--chord-size) * ${gap * 0.6})` } : undefined
}

// A short bar, or one with several chords, has no room for a time signature as well, so it gets more of the row
const NARROW = 2 // cells
const rowColumns = (row: PlacedBar[], total: number) => {
  const signed = row.filter(({ index, bar, chords }) => (bar.cells <= NARROW || (bar.cells <= 4 && chords.length > 1)) && (index === 0 || bar.time))
  if (!signed.length) return total === ROW_CELLS ? undefined : { gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }
  const share = new Map(signed.flatMap(({ column, bar }) => Array.from({ length: bar.cells }, (_, i): [number, number] => [column + i, bar.cells <= NARROW ? 1.7 : 1.35])))
  return { gridTemplateColumns: Array.from({ length: total }, (_, i) => `minmax(0, ${share.get(i) ?? 1}fr)`).join(' ') }
}

// Equal bars that don't divide the row (three, five, six or seven to a line) come short of its 16 cells;
// their lines still reach the right edge
const rowTotal = (layout: PlacedBar[][], widen: number) => {
  const bars = layout.flat()
  const cells = bars[0]?.bar.cells ?? 4
  if (!bars.every(({ bar }) => !bar.spacer && bar.cells === cells)) return ROW_CELLS
  const most = Math.max(...layout.map((row) => row.length))
  const fills = widen === 1 ? Math.floor(ROW_CELLS / most) === cells : cells === 3 * widen || cells === 5 * widen
  return fills ? Math.min(ROW_CELLS, cells * most) : ROW_CELLS
}

const prettyKey = (name: string) => name.replace('b', '♭').replace('#', '♯')

// `widen` 2 gives every bar twice the width, so rows hold half as many
function rows(chart: ChartData, transpose: number, widen = 1): PlacedBar[][] {
  const out: PlacedBar[][] = []
  let row: PlacedBar[] = []
  let column = 0
  // Charts without row information get four bars to a row
  const hasRows = chart.bars.some((b) => b.rowStart)
  chart.bars.forEach((bar, index) => {
    const startsRow = hasRows ? Boolean(bar.rowStart) : index % 4 === 0
    if (row.length && (startsRow || column + bar.cells * widen > ROW_CELLS)) {
      out.push(row)
      row = []
      column = 0
    }
    const chords = bar.chords.map(({ symbol, alt, beats, small }) => {
      return {
        symbol,
        beats,
        small,
        chord: symbol ? shownChord(symbol, transpose, chart.key, chart.minor) : null,
        altChord: alt ? shownChord(alt, transpose, chart.key, chart.minor) : null,
      }
    })
    const shown = widen === 1 ? bar : { ...bar, cells: Math.min(ROW_CELLS, bar.cells * widen) }
    row.push({ index, bar: shown, column, chords, opensRow: !bar.spacer && row.every((placed) => placed.bar.spacer), closesRow: false })
    column += shown.cells
  })
  if (row.length) out.push(row)
  for (const r of out) r[r.length - 1].closesRow = true
  return out
}

function TimeSig({ time, groups }: { time: TimeSignature; groups?: number[] }) {
  const t = useT()
  const label = groups
    ? t('chart.timeSigGroupedAria', { num: time[0], den: time[1], groups: groups.join('+') })
    : t('chart.timeSigAria', { num: time[0], den: time[1] })
  return (
    <span className="timesig" aria-label={label}>
      <span>{time[0]}</span>
      <span>{time[1]}</span>
      {groups && <span className="timesig-groups">{groups.join('+')}</span>}
    </span>
  )
}

interface BarProps {
  placed: PlacedBar
  prev: PlacedBar | undefined
  keyPc: number
  minor: boolean
  active: boolean
  activeSubstitution?: (measure: number, chordIndex: number) => boolean
  progress: number // where the highlighter gets to by the end of this step
  stepTime: number // seconds
  showTime: TimeSignature | null
  showGroups?: number[]
  inRange: boolean
  selected: boolean
  inSelection: boolean
  plain?: boolean
  chordNames?: ChordNames
  startChordIndex?: number | null
  hidden?: boolean
  onReveal?: (barIndex: number) => void
  showLyrics: boolean
  staff?: ReactNode
  sign?: RepeatSign // written with a repeat sign instead of its chords
  lead?: boolean // starts a row with a clef
  loop?: [number, number] | null
  onClick?: (index: number, shiftKey?: boolean) => void
  onChordClick?: (chord: Chord, barIndex: number, chordIndex: number) => void
  barRef?: (el: HTMLDivElement | null) => void
}

function Bar({
  placed,
  prev,
  keyPc,
  minor,
  active,
  activeSubstitution,
  progress,
  stepTime,
  showTime,
  showGroups,
  inRange,
  selected,
  inSelection,
  plain,
  chordNames,
  startChordIndex,
  hidden = false,
  onReveal,
  showLyrics,
  staff,
  sign,
  lead,
  loop,
  onClick,
  onChordClick,
  barRef,
}: BarProps) {
  const t = useT()
  const { bar, chords, column, closesRow, index } = placed
  const { playMark, repeatSign, sections, diagrams } = useContext(ChartLookContext)
  const classes = ['bar']
  if (bar.spacer) classes.push('bar-spacer')
  // The previous bar already drew a special closing barline on this edge
  if (bar.repeatStart) classes.push('bar-repeat-start')
  else if (prev && (prev.bar.barline || prev.bar.repeatEnd)) classes.push('bar-no-left')
  if (bar.repeatEnd) classes.push('bar-repeat-end')
  else if (bar.barline) classes.push(`bar-${bar.barline}`)
  else if (closesRow && !bar.spacer) classes.push('bar-close')
  if (showTime) classes.push('bar-with-time')
  if (lead) classes.push('bar-lead')
  if (showTime && showGroups) classes.push('bar-with-groups')
  if (chords.length > 2) classes.push('bar-dense')
  else if (chords.length === 2 && bar.cells <= 4) classes.push('bar-pair')
  if (inRange) classes.push('bar-in-range')
  if (inSelection) classes.push('bar-selected-range')
  if (selected) classes.push('bar-selected')
  if (onClick && !bar.spacer) classes.push('bar-clickable')
  const lyrics = showLyrics && !bar.spacer ? bar.lyrics?.trim() : undefined
  if (lyrics) classes.push('bar-has-lyrics')
  if (diagrams !== 'off') classes.push('bar-with-diagrams')
  const interactive = onClick && !bar.spacer
  const reveal = !interactive && hidden && onReveal ? () => onReveal(index) : undefined
  // The bar is one button, so its name has to say the chords inside it too
  const spoken = chords.map(({ chord, symbol }) => (chord ? chordAriaLabel(chord, keyPc, minor, chordNames ?? 'letters', true) : (symbol ?? 'N.C.'))).join(' ')

  const style: CSSProperties = {
    gridColumn: `${column + 1} / span ${bar.cells}`,
    gridTemplateColumns: chords.map((c) => `${c.beats}fr`).join(' ') || '1fr',
    '--chord-gaps': Math.max(0, chords.length - 1),
  } as CSSProperties

  if (reveal) classes.push('bar-clickable')

  const note = [bar.comment, bar.directive, bar.repeatTimes && bar.repeatTimes > 2 ? `${bar.repeatTimes}x` : '']
    .filter(Boolean)
    .join(' · ')

  // Bölüm adı varsa işaret onun yanında durur, altında kalmaz
  // Beside a section's name, the sign stands after it rather than under it
  const markSign = (bar.segno || bar.coda) && (
    <span className="mark-sign" aria-label={bar.segno ? t('chart.segnoAria') : t('chart.codaAria')}>
      {bar.segno ? GLYPH.segno : GLYPH.coda}
    </span>
  )

  return (
    <div
      ref={barRef}
      data-measure={index}
      className={classes.join(' ')}
      style={style}
      role={interactive || reveal ? 'button' : undefined}
      tabIndex={interactive || reveal ? 0 : undefined}
      aria-label={interactive ? [t('chart.barAria', { n: index + 1 }), hidden ? '' : spoken].filter(Boolean).join(': ') : reveal ? t('chart.revealAria', { n: index + 1 }) : undefined}
      aria-pressed={interactive ? selected || inSelection : undefined}
      onClick={interactive ? (e) => onClick(index, e.shiftKey) : reveal}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              onClick(index, e.shiftKey)
            }
          : reveal &&
            ((e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              reveal()
            })
      }
    >
      {placed.opensRow && !bar.section && <span className="bar-number">{index + 1}</span>}
      {bar.section && (
        <span className="mark-head">
          <span className={sections === 'filled' ? 'mark-section mark-section-filled' : 'mark-section'}>
            {sectionLabel(bar.section, t)}
          </span>
          {markSign}
          {placed.opensRow && !bar.ending && !bar.segno && !bar.coda && <span className="bar-number">{index + 1}</span>}
        </span>
      )}
      {bar.ending && <span className="mark-ending">{bar.ending}.</span>}
      {!bar.section && markSign}
      {bar.repeatStart && (
        <span className="glyph-repeat glyph-repeat-left" aria-hidden="true">
          {GLYPH.repeatLeft}
        </span>
      )}
      {bar.repeatEnd && (
        <span className="glyph-repeat glyph-repeat-right" aria-hidden="true">
          {GLYPH.repeatRight}
        </span>
      )}
      {showTime && <TimeSig time={showTime} groups={showGroups} />}
      {sign === 'two' && (
        <svg className="bar-same bar-same-two" viewBox="0 0 40 24" aria-hidden="true">
          <path d="M6 21 26 3M14 21 34 3" />
          <circle cx="9" cy="7" r="2.6" />
          <circle cx="31" cy="17" r="2.6" />
        </svg>
      )}
      {((repeatSign && chords.length === 0 && !bar.spacer && index > 0) || sign === 'one') && (
        <svg className="bar-same" viewBox="0 0 30 24" aria-hidden="true">
          <path d="M5 21 25 3" />
          <circle cx="8" cy="7" r="2.6" />
          <circle cx="22" cy="17" r="2.6" />
        </svg>
      )}
      {active && playMark && <Highlight progress={progress} stepTime={stepTime} />}
      {!sign && chords.map(({ chord, altChord, symbol, small }, j) => (
        <BarChord
          key={j}
          chord={chord}
          altChord={altChord}
          symbol={symbol}
          small={small}
          subActive={Boolean(altChord && activeSubstitution?.(index, j))}
          keyPc={keyPc}
          minor={minor}
          plain={plain}
          chordNames={chordNames}
          isStart={startChordIndex === j}
          hidden={hidden}
          onSelect={onChordClick ? (selectedChord) => onChordClick(selectedChord, index, j) : undefined}
        />
      ))}
      {staff}
      {loop?.[0] === index && <span className="loop-edge loop-edge-start" data-loop-edge={loop[1]} title={t('chart.loopEdge')} />}
      {loop?.[1] === index && <span className="loop-edge loop-edge-end" data-loop-edge={loop[0]} title={t('chart.loopEdge')} />}
      {bar.fermata && (
        <span className="mark-fermata" aria-label={t('chart.fermataAria')}>
          {GLYPH.fermata}
        </span>
      )}
      {note && !lyrics && <span className="mark-text">{note}</span>}
      {lyrics && (
        <span className="bar-lyrics" title={lyrics}>
          {note && <span className="bar-lyrics-note">{note}</span>}
          {lyrics}
        </span>
      )}
    </div>
  )
}

function findScrollContainer(el: HTMLElement): HTMLElement | null {
  let parent = el.parentElement
  while (parent) {
    const { overflowY } = window.getComputedStyle(parent)
    if (overflowY === 'auto' || overflowY === 'scroll') return parent
    parent = parent.parentElement
  }
  return null
}

export function Chart(props: ChartProps) {
  const t = useT()
  const { chart, style, transpose, activeMeasure, activeSubstitution, beatInBar, bpm = 120, barBeats, range, loop, selectedBar, selectedRange, plain, chordNames = 'letters', scale = 100, fitScale, sheetRef, startAt, hiddenBars, onReveal, showLyrics = true, showMelody = true, roomy = false, onBarClick, onChordClick, header } = props
  const { symbols, accidentals, repeatSign, diagrams } = useContext(ChartLookContext)
  const keyPc = (chart.key + transpose + 12) % 12
  const minor = Boolean(chart.minor)
  const withMelody = showMelody && hasMelody(chart)
  const widen = withMelody && roomy ? 2 : 1
  const layout = useMemo(() => rows(chart, transpose, widen), [chart, transpose, widen])
  const total = useMemo(() => rowTotal(layout, widen), [layout, widen])
  // The editor and the diagrams need the chords themselves
  const signs = useMemo(() => (repeatSign && diagrams === 'off' && !onBarClick ? repeatSigns(chart.bars) : null), [repeatSign, diagrams, onBarClick, chart])
  const staff = useMemo(() => {
    if (!withMelody) return null
    const melodies = chart.bars.map((bar) => shownMelody(chart, bar, transpose))
    return { melodies, range: staffRange(melodies), signature: keySignatureOf(chart.key + transpose, chart.minor) }
  }, [chart, transpose, withMelody])
  const hasLyrics = showLyrics && chart.bars.some((b) => !b.spacer && b.lyrics?.trim())
  const keyName = prettyKey(nameOfKey(keyPc, chart.minor)) + (chart.minor ? '−' : '')
  const [startBar, startChord] = startAt ? startAt.split(':').map(Number) : [-1, -1]

  const rowsRef = useRef<HTMLDivElement | null>(null)
  useChordRoom(rowsRef, [chart, transpose, plain, chordNames, symbols, accidentals, diagrams, signs, withMelody, roomy])
  const activeBarRef = useRef<HTMLDivElement | null>(null)
  const lastUserScrollRef = useRef(0)

  useEffect(() => {
    const onUserScroll = () => {
      lastUserScrollRef.current = Date.now()
    }
    window.addEventListener('wheel', onUserScroll, { passive: true })
    window.addEventListener('touchmove', onUserScroll, { passive: true })
    return () => {
      window.removeEventListener('wheel', onUserScroll)
      window.removeEventListener('touchmove', onUserScroll)
    }
  }, [])

  useEffect(() => {
    if (activeMeasure === null) return
    if (typeof window !== 'undefined' && window.matchMedia('print').matches) return
    if (Date.now() - lastUserScrollRef.current < 4000) return

    const barEl = activeBarRef.current
    if (!barEl) return

    const container = findScrollContainer(barEl)
    const containerRect = container
      ? container.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight }

    const topBar = document.querySelector('.topbar')
    const transport = document.querySelector('.transport')
    const topBarBottom = topBar ? topBar.getBoundingClientRect().bottom : 0
    const transportTop = transport ? transport.getBoundingClientRect().top : window.innerHeight

    const visibleTop = Math.max(containerRect.top, topBarBottom, 0)
    const visibleBottom = Math.min(containerRect.bottom, transportTop, window.innerHeight)

    // Page-turn scrolling: while the row after the playing one is on screen, stay put; once it is
    // not, bring the playing row to the top so the next rows are always readable ahead of time.
    const rowEl = (barEl.closest('.row') as HTMLElement | null) ?? barEl
    const nextRow = rowEl === barEl ? null : (rowEl.nextElementSibling as HTMLElement | null)
    const computed = window.getComputedStyle(barEl)
    const marginTop = parseFloat(computed.scrollMarginTop) || 0
    const marginBottom = parseFloat(computed.scrollMarginBottom) || 0

    const rowRect = rowEl.getBoundingClientRect()
    const rowVisible = rowRect.top - marginTop >= visibleTop - 1 && rowRect.bottom <= visibleBottom + 1
    let nextVisible = true
    if (nextRow) {
      // Lyrics and notes hang below a row; count them as part of it
      let nextBottom = nextRow.getBoundingClientRect().bottom
      nextRow.querySelectorAll('.bar-lyrics, .mark-text').forEach((el) => {
        nextBottom = Math.max(nextBottom, el.getBoundingClientRect().bottom)
      })
      nextVisible = nextBottom + marginBottom <= visibleBottom + 1
    }
    if (rowVisible && nextVisible) return

    const delta = rowRect.top - marginTop - visibleTop
    if (Math.abs(delta) < 2) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth'
    if (container) container.scrollBy({ top: delta, behavior })
    else window.scrollBy({ top: delta, behavior })
  }, [activeMeasure])

  return (
    <article
      ref={sheetRef}
      className={`sheet${hasLyrics ? ' sheet-lyrics' : ''}${staff ? ' sheet-melody' : ''}`}
      data-symbols={symbols === 'letters' ? 'letters' : undefined}
      data-chord-names={chordNames === 'letters' ? undefined : chordNames}
      style={
        {
          '--chart-scale': String(scale / 100),
          ...(staff ? { '--staff-below': staff.range.below, '--staff-lead': staffLead(staff.signature), '--staff-h': staffHeight(staff.range) } : {}),
          ...(fitScale !== undefined ? { '--fit-scale': String(fitScale) } : {}),
        } as CSSProperties
      }
      aria-label={t('chart.sheetAria', { title: chart.title })}
    >
      {header ?? (
        <header className="sheet-head">
          <span className="sheet-meta">({style.id === chart.style && chart.sourceStyle ? chart.sourceStyle : style.name})</span>
          <h1 className="sheet-title">{chart.title}</h1>
          <span className="sheet-meta sheet-meta-right">{chart.composer ?? t('chart.keyOf', { key: keyName })}</span>
        </header>
      )}

      <div className="rows" ref={rowsRef}>
        {layout.map((row, r) => (
          <div className="row" key={r} style={{ ...rowGap(row), ...rowColumns(row, total) }}>
            {row.map((placed, b) => {
              const showTime = placed.index === 0 ? chart.time : (placed.bar.time ?? null)
              return (
                <Bar
                  key={placed.index}
                  placed={placed}
                  prev={row[b - 1]}
                  keyPc={keyPc}
                  minor={minor}
                  active={activeMeasure === placed.index}
                  activeSubstitution={activeSubstitution}
                  barRef={activeMeasure === placed.index ? (el) => { activeBarRef.current = el } : undefined}
                  progress={Math.min(1, (Math.floor(beatInBar * FOLLOW_STEPS + 1e-6) + 1) / FOLLOW_STEPS / barBeats)}
                  stepTime={60 / bpm / FOLLOW_STEPS}
                  showTime={showTime}
                  showGroups={showTime ? groupsAt(chart, placed.index) : undefined}
                  inRange={!!range && placed.index >= Math.min(...range) && placed.index <= Math.max(...range)}
                  selected={selectedBar === placed.index}
                  inSelection={!!selectedRange && placed.index >= Math.min(...selectedRange) && placed.index <= Math.max(...selectedRange)}
                  plain={plain}
                  chordNames={chordNames}
                  startChordIndex={placed.index === startBar ? startChord : null}
                  hidden={Boolean(hiddenBars?.(placed.index))}
                  onReveal={onReveal}
                  showLyrics={showLyrics}
                  sign={signs?.get(placed.index)}
                  loop={loop}
                  lead={staff !== null && b === 0 && !placed.bar.spacer}
                  staff={
                    staff && !placed.bar.spacer ? (
                      <MelodyStaff
                        notes={staff.melodies[placed.index]}
                        barBeats={beatsPerBar(timeAt(chart, placed.index))}
                        pulse={isCompound(timeAt(chart, placed.index)) ? 1.5 : 1}
                        signature={staff.signature}
                        range={staff.range}
                        lead={b === 0}
                        tieIn={Boolean(staff.melodies[placed.index][0]?.tie)}
                        tieOut={Boolean(staff.melodies[placed.index + 1]?.[0]?.tie)}
                      />
                    ) : undefined
                  }
                  onClick={onBarClick}
                  onChordClick={onChordClick}
                />
              )
            })}
          </div>
        ))}
      </div>
    </article>
  )
}
