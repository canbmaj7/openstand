import { useRef, type KeyboardEvent } from 'react'

interface ColumnEdgeProps {
  label: string
  width: () => number // as it is on the screen now
  onWidth: (width: number, done: boolean) => void
  onFit: () => void
}

/** The line between two headings: dragged, or moved with the arrow keys. A double click, or Enter, makes the column as wide as what is in it. */
export function ColumnEdge({ label, width, onWidth, onFit }: ColumnEdgeProps) {
  const grab = useRef<{ x: number; width: number } | null>(null)
  const at = (x: number) => grab.current!.width + x - grab.current!.x
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -12, ArrowRight: 12 }[e.key]
    if (!by && e.key !== 'Enter') return
    e.preventDefault()
    e.stopPropagation() // the arrows would transpose the tune
    if (by) onWidth(width() + by, true)
    else onFit()
  }
  return (
    <div
      className="column-edge"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title={label}
      tabIndex={0}
      onMouseDown={(e) => {
        // Neither selects the headings nor drags what was selected
        e.preventDefault()
        e.currentTarget.focus()
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        grab.current = { x: e.clientX, width: width() }
      }}
      onPointerMove={(e) => {
        if (grab.current) onWidth(at(e.clientX), false)
      }}
      onPointerUp={(e) => {
        if (grab.current && e.clientX !== grab.current.x) onWidth(at(e.clientX), true)
        grab.current = null
      }}
      onPointerCancel={() => (grab.current = null)}
      onDoubleClick={onFit}
      onKeyDown={onKeyDown}
    />
  )
}
