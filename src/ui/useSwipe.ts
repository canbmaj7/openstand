import { useEffect, useRef, type RefObject } from 'react'

const FAR = 60 // pixels the finger must travel
const EDGE = 24 // a phone keeps the edges of the screen for going back
const SOON = 350 // ms to set off in: a finger that rests is picking bars for a loop
const LONGEST = 900

/** Which tune a finger's way across the chart asks for: 1 the next one, -1 the one before, 0 neither. */
export function swipeOf(dx: number, dy: number, ms: number): 1 | -1 | 0 {
  if (ms > LONGEST || Math.abs(dx) < FAR || Math.abs(dx) < 2 * Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}

/** A swipe across the stage, like turning a page. */
export function useSwipe(stage: RefObject<HTMLElement | null>, enabled: boolean, onSwipe: (dir: 1 | -1) => void): void {
  const latest = useRef(onSwipe)
  useEffect(() => {
    latest.current = onSwipe
  })

  useEffect(() => {
    const el = stage.current
    if (!el || !enabled) return
    let from: { x: number; y: number; at: number } | null = null
    let moved = false

    const start = (e: TouchEvent) => {
      from = null
      moved = false
      if (e.touches.length !== 1) return // two fingers zoom the page
      const { clientX: x, clientY: y } = e.touches[0]
      const target = e.target as Element
      if (x < EDGE || x > window.innerWidth - EDGE || target.closest('[data-loop-edge], input, select, textarea')) return
      // A chart wider than the screen, or a page zoomed in, scrolls sideways instead. The stage itself also
      // counts a chart that is still sliding in, so its contents are asked
      if ([...el.children].some((child) => child.scrollWidth > el.clientWidth + 2) || (window.visualViewport?.scale ?? 1) > 1.01) return
      from = { x, y, at: e.timeStamp }
    }
    const move = (e: TouchEvent) => {
      if (!from) return
      if (e.touches.length !== 1) {
        from = null
        return
      }
      if (moved || Math.hypot(e.touches[0].clientX - from.x, e.touches[0].clientY - from.y) < 10) return
      moved = true
      if (e.timeStamp - from.at > SOON) from = null
    }
    const end = (e: TouchEvent) => {
      const began = from
      from = null
      const touch = e.changedTouches[0]
      if (!began || !moved || !touch) return
      const dir = swipeOf(touch.clientX - began.x, touch.clientY - began.y, e.timeStamp - began.at)
      if (dir) latest.current(dir)
    }
    const cancel = () => {
      from = null
    }

    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: true })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', cancel)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [stage, enabled])
}

/** The new chart comes in from the side it was pulled from. */
export function slideIn(el: HTMLElement | null | undefined, dir: 1 | -1): void {
  if (!el?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const slide = el.animate([{ transform: `translateX(${dir * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' })
  // No scroll bar for a chart that is only on its way
  const stage = el.parentElement
  if (!stage) return
  stage.style.overflowX = 'hidden'
  const done = () => {
    if (!el.getAnimations().length) stage.style.overflowX = ''
  }
  slide.finished.then(done, done)
}
