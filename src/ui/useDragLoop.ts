import { useEffect, useRef, useState, type RefObject } from 'react'

const HOLD_MS = 400 // a finger rests this long before it picks bars; a shorter touch scrolls
const SLOP = 10 // pixels a resting finger may move

function barAt(x: number, y: number): number | null {
  const bar = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-measure]')
  return bar ? Number(bar.dataset.measure) : null
}

/** Loop bars by dragging over them: with a mouse at once, with a finger after holding the first bar.
 *  An end of the loop there is (`[data-loop-edge]`, which names the bar of the other end) moves at once with both. */
export function useDragLoop(stage: RefObject<HTMLElement | null>, enabled: boolean, onLoop: (loop: [number, number]) => void): [number, number] | null {
  const [range, setRange] = useState<[number, number] | null>(null)
  const latest = useRef(onLoop)
  useEffect(() => {
    latest.current = onLoop
  })

  useEffect(() => {
    const el = stage.current
    if (!el || !enabled) return
    let from: number | null = null
    let to = 0
    let picking = false
    let hold = 0
    let startX = 0
    let startY = 0

    const pick = (bar: number) => {
      picking = true
      to = bar
      setRange([Math.min(from!, to), Math.max(from!, to)])
    }
    const reset = () => {
      window.clearTimeout(hold)
      from = null
      picking = false
      setRange(null)
    }
    const down = (e: PointerEvent) => {
      reset()
      if (!e.isPrimary || e.button !== 0) return
      const edge = (e.target as Element).closest<HTMLElement>('[data-loop-edge]')
      const here = edge?.closest<HTMLElement>('[data-measure]')
      if (edge && here) {
        from = Number(edge.dataset.loopEdge)
        pick(Number(here.dataset.measure))
        return
      }
      from = barAt(e.clientX, e.clientY)
      if (from === null) return
      startX = e.clientX
      startY = e.clientY
      if (e.pointerType !== 'mouse') hold = window.setTimeout(() => from !== null && pick(from), HOLD_MS)
    }
    const move = (e: PointerEvent) => {
      if (from === null || !e.isPrimary) return
      if (!picking && e.pointerType !== 'mouse') {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > SLOP) reset()
        return
      }
      const bar = barAt(e.clientX, e.clientY)
      if (bar !== null && bar !== (picking ? to : from)) pick(bar)
    }
    const up = () => {
      if (picking && from !== null) {
        const loop: [number, number] = [Math.min(from, to), Math.max(from, to)]
        // The click that ends the drag is not a click on a chord
        const swallow = (e: MouseEvent) => {
          e.stopPropagation()
          e.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50)
        latest.current(loop)
      }
      reset()
    }
    const holdStill = (e: Event) => {
      if (picking && e.cancelable) e.preventDefault()
    }
    const noSelection = (e: Event) => {
      if (from !== null) e.preventDefault()
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('touchmove', holdStill, { passive: false })
    el.addEventListener('contextmenu', holdStill)
    el.addEventListener('selectstart', noSelection)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', reset)
    return () => {
      window.clearTimeout(hold)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchmove', holdStill)
      el.removeEventListener('contextmenu', holdStill)
      el.removeEventListener('selectstart', noSelection)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', reset)
    }
  }, [stage, enabled])

  return range
}
