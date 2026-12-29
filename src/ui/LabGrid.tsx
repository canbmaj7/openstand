import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useT } from '../i18n'

export interface GridRow {
  key: string
  name: string
  remove?: { label: string; onRemove: () => void }
  cell: (i: number) => { level?: 'soft' | 'normal' | 'accent'; maybe?: boolean; label: string }
  onPress: (i: number, other: boolean) => void // `other`: the second mouse button
}

interface LabGridProps {
  label: string
  rows: GridRow[]
  count: number // steps in all
  perBeat: number
  perBar: number
  now: number | null // the step being heard
}

const MOVES: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }
const BEAT_GAP = 6
const LARGEST = 40

/** Rows of steps under the numbers of the beats. Where they don't all fit under a finger, some beats at a time. */
export function LabGrid({ label, rows, count, perBeat, perBar, now }: LabGridProps) {
  const t = useT()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ width: 900, finger: false })
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const measure = () => {
      const names = wrap.querySelector('th')?.offsetWidth ?? 100
      const next = { width: wrap.clientWidth - names, finger: matchMedia('(pointer: coarse)').matches }
      setRoom((was) => (was.width === next.width && was.finger === next.finger ? was : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [rows.length])

  const beats = count / perBeat
  const sizeFor = (shown: number) => Math.min(LARGEST, Math.floor((room.width - shown * BEAT_GAP - 4) / (shown * perBeat)))
  const least = room.finger ? 30 : 21
  const shown = [beats, perBar / perBeat, 2].find((n) => n <= beats && sizeFor(n) >= least) ?? Math.min(2, beats)
  const pages = Math.ceil(beats / shown)
  const [pickedPage, setPage] = useState(0)
  const page = Math.min(pickedPage, pages - 1)
  const first = page * shown * perBeat
  const steps = Array.from({ length: Math.min(shown * perBeat, count - first) }, (_, i) => first + i)

  // One stop for the Tab key; the arrows move about inside
  const [spot, setSpot] = useState<[number, number]>([0, 0])
  const [row, step] = [Math.min(spot[0], rows.length - 1), steps.includes(spot[1]) ? spot[1] : first]
  const onKey = (e: KeyboardEvent) => {
    const move = MOVES[e.key]
    if (!move || !(e.target as HTMLElement).matches('.lab-hit')) return
    e.preventDefault()
    e.stopPropagation()
    const next: [number, number] = [Math.max(0, Math.min(rows.length - 1, row + move[0])), Math.max(0, Math.min(count - 1, step + move[1]))]
    setSpot(next)
    setPage(Math.floor(next[1] / (shown * perBeat)))
    requestAnimationFrame(() => wrapRef.current?.querySelector<HTMLElement>(`[data-spot="${next.join(':')}"]`)?.focus())
  }

  const columnClass = (i: number) =>
    ['lab-cell', i % perBeat === 0 && 'lab-beat', i % perBar === 0 && i > first && 'lab-bar', now === i && 'lab-now'].filter(Boolean).join(' ')

  return (
    <div ref={wrapRef} className="lab-grid-wrap" style={{ '--lab-cell': `${Math.max(least, sizeFor(shown))}px` } as CSSProperties}>
      {pages > 1 && (
        <div className="lab-pages" role="group" aria-label={label}>
          {Array.from({ length: pages }, (_, n) => {
            const [from, to] = [n * shown + 1, Math.min(beats, (n + 1) * shown)]
            return (
              <button key={n} className="chip" aria-pressed={page === n} data-now={(now !== null && Math.floor(now / (shown * perBeat)) === n) || undefined} onClick={() => setPage(n)}>
                {from === to ? from : `${from}–${to}`}
              </button>
            )
          })}
        </div>
      )}
      {rows.length > 0 && (
        <table className="lab-grid" aria-label={label} onKeyDown={onKey}>
          <thead aria-hidden="true">
            <tr>
              <th />
              {steps.map((i) => (
                <td key={i} className={columnClass(i)}>
                  {i % perBeat === 0 ? i / perBeat + 1 : ''}
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, name, remove, cell, onPress }, r) => (
              <tr key={key}>
                <th scope="row">
                  <span className="lab-row">
                    {remove && (
                      <button className="lab-row-remove" aria-label={remove.label} title={t('styleLab.removeDrumTitle')} onClick={remove.onRemove}>
                        ×
                      </button>
                    )}
                    <span className="lab-row-name">{name}</span>
                  </span>
                </th>
                {steps.map((i) => {
                  const { level, maybe, label } = cell(i)
                  return (
                    <td key={i} className={columnClass(i)}>
                      <button
                        className="lab-hit"
                        data-spot={`${r}:${i}`}
                        data-level={level}
                        data-maybe={maybe ? '' : undefined}
                        aria-label={label}
                        tabIndex={r === row && i === step ? 0 : -1}
                        onFocus={() => setSpot([r, i])}
                        onClick={() => onPress(i, false)}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          if (!room.finger) onPress(i, true)
                        }}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
