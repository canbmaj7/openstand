import { useLayoutEffect, useRef } from 'react'

/** The highlighter over the bar that sounds. The app says where it should be a step from now; the browser moves it there. */
export function Highlight({ progress, stepTime }: { progress: number; stepTime: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(Infinity)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (progress < last.current) {
      // A new bar, or the same one again: from its left edge
      el.style.transition = 'none'
      el.style.transform = 'scaleX(0)'
      el.getBoundingClientRect() // the browser takes note of where it starts
    }
    last.current = progress
    el.style.transition = `transform ${stepTime}s linear`
    el.style.transform = `scaleX(${progress})`
  }, [progress, stepTime])

  return <span ref={ref} className="bar-highlight" />
}
