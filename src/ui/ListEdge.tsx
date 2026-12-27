import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useT } from '../i18n'
import { LIST_WIDTH, saveListWidth, within } from './listWidth'

/** The right edge of the tune list: dragged, or moved with the arrow keys, to make it wider. A double click puts it back. */
export function ListEdge({ width, onWidth }: { width: number; onWidth: (width: number | null) => void }) {
  const t = useT()
  const [grab, setGrab] = useState<{ x: number; width: number } | null>(null)

  const set = (next: number) => {
    onWidth(within(next))
    saveListWidth(within(next))
  }
  const drop = () => {
    if (grab) saveListWidth(width)
    setGrab(null)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: width - 16, ArrowRight: width + 16, Home: LIST_WIDTH.min, End: LIST_WIDTH.max }[e.key]
    if (to === undefined) return
    e.preventDefault() // the arrows would transpose the tune
    set(to)
  }

  return (
    <div
      className={grab ? 'list-edge list-edge-held' : 'list-edge'}
      role="separator"
      aria-orientation="vertical"
      aria-label={t('library.widthAria')}
      aria-valuenow={width}
      aria-valuemin={LIST_WIDTH.min}
      aria-valuemax={LIST_WIDTH.max}
      tabIndex={0}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setGrab({ x: e.clientX, width })
      }}
      onPointerMove={(e) => grab && onWidth(within(grab.width + e.clientX - grab.x))}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDoubleClick={() => {
        onWidth(null)
        saveListWidth(null)
      }}
      onKeyDown={onKeyDown}
    />
  )
}
