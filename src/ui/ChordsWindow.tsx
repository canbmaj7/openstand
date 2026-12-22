import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useT } from '../i18n'

interface ChordsWindowProps {
  pinned: boolean
  onPin: (pinned: boolean) => void
  onClose: () => void
  children: ReactNode
}

const EDGE = 8 // how close to the edge of the screen it can be put

/** The chords helper as a small window: dragged by its top, and kept open while the band plays. */
export function ChordsWindow({ pinned, onPin, onClose, children }: ChordsWindowProps) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [moved, setMoved] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; box: DOMRect; from: { x: number; y: number } } | null>(null)

  const start = (e: PointerEvent<HTMLDivElement>) => {
    const panel = ref.current?.parentElement
    if (!panel || (e.target as Element).closest('button, input, label')) return
    drag.current = { x: e.clientX, y: e.clientY, box: panel.getBoundingClientRect(), from: moved }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const within = (delta: number, low: number, high: number) => Math.max(low, Math.min(high, delta))
    const x = within(e.clientX - d.x, EDGE - d.box.left, window.innerWidth - EDGE - d.box.right)
    const y = within(e.clientY - d.y, EDGE - d.box.top, window.innerHeight - EDGE - d.box.bottom)
    setMoved({ x: d.from.x + x, y: d.from.y + y })
  }
  const end = () => {
    if (!drag.current) return
    // Someone who has put it somewhere wants it to be there
    if (moved.x !== drag.current.from.x || moved.y !== drag.current.from.y) onPin(true)
    drag.current = null
  }

  useLayoutEffect(() => {
    const panel = ref.current?.parentElement
    if (panel) panel.style.translate = `${moved.x}px ${moved.y}px`
  }, [moved])

  return (
    <div ref={ref} className="chords-window">
      <div className="chords-window-bar" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <label className="check chords-follow">
          <input type="checkbox" checked={pinned} onChange={(e) => onPin(e.target.checked)} />
          {t('chords.keepOpen')}
        </label>
        <button type="button" className="chords-window-close" aria-label={t('common.close')} onClick={onClose}>
          ×
        </button>
      </div>
      {children}
    </div>
  )
}
