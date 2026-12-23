import { useEffect, useRef } from 'react'

const FLOOR = -48 // dBFS at the bottom of the meter
const STEP = 50 // ms between readings: smooth to the eye, a third of the work of every frame
const offset = (db: number) => `translateY(${(1 - Math.max(0, Math.min(1, (db - FLOOR) / -FLOOR))) * 100}%)`

/** Output level meter: average as a bar, recent peak as a line (red near 0 dBFS). */
export function Meter({ level, ariaLabel }: { level: () => { peak: number; rms: number }; ariaLabel: string }) {
  const bar = useRef<HTMLSpanElement>(null)
  const peak = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let held = -100
    let heldAt = 0
    let hot = false
    const show = (el: HTMLElement | null, transform: string) => {
      if (el && el.style.transform !== transform) el.style.transform = transform
    }
    const timer = setInterval(() => {
      if (document.hidden) return
      const now = performance.now()
      const { peak: p, rms } = level()
      if (p >= held) {
        held = p
        heldAt = now
      } else if (now - heldAt > 800) {
        held = Math.max(p, held - 1.2)
      }
      // Moved rather than resized, so the page's layout stays as it is
      show(bar.current, offset(rms))
      show(peak.current, offset(held))
      if (peak.current && hot !== held > -1) {
        hot = held > -1
        peak.current.dataset.hot = String(hot)
      }
    }, STEP)
    return () => clearInterval(timer)
  }, [level])

  return (
    <span className="meter" role="img" aria-label={ariaLabel}>
      <span className="meter-bar" ref={bar} />
      <span className="meter-peak" ref={peak} />
    </span>
  )
}
