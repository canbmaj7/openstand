import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { SideWidth } from './sideWidth'
import './sideEdge.css'

interface SideEdgeProps {
  of: SideWidth
  label: string
  width: number
  onWidth: (width: number | null) => void
}

/** The edge a side of the page shares with the chart: dragged, or moved with the arrow keys, to make it wider. A double click puts it back. */
export function SideEdge({ of: side, label, width, onWidth }: SideEdgeProps) {
  const outward = side.at === 'left' ? 1 : -1
  const [grab, setGrab] = useState<{ x: number; width: number } | null>(null)

  const set = (next: number) => {
    onWidth(side.within(next))
    side.save(side.within(next))
  }
  const drop = () => {
    if (grab) side.save(width)
    setGrab(null)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: width - 16 * outward, ArrowRight: width + 16 * outward, Home: side.min, End: side.max }[e.key]
    if (to === undefined) return
    e.preventDefault() // the arrows would transpose the tune
    set(to)
  }

  return (
    <div
      className={['side-edge', `side-edge-${side.at}`, grab && 'side-edge-held'].filter(Boolean).join(' ')}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={side.min}
      aria-valuemax={side.max}
      tabIndex={0}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setGrab({ x: e.clientX, width })
      }}
      onPointerMove={(e) => grab && onWidth(side.within(grab.width + (e.clientX - grab.x) * outward))}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDoubleClick={() => {
        onWidth(null)
        side.save(null)
      }}
      onKeyDown={onKeyDown}
    />
  )
}
