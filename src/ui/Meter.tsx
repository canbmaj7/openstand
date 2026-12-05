import { useEffect, useRef } from 'react'

const FLOOR = -48 // dBFS at the bottom of the meter
const toRatio = (db: number) => `${Math.max(0, Math.min(1, (db - FLOOR) / -FLOOR)) * 100}%`

/** Output level meter: average as a bar, recent peak as a line (red near 0 dBFS). */
export function Meter({
  level,
  ariaLabel,
  orientation = 'vertical',
}: {
  level: () => { peak: number; rms: number }
  ariaLabel: string
  orientation?: 'vertical' | 'horizontal'
}) {
  const bar = useRef<HTMLSpanElement>(null)
  const peak = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    let held = -100
    let heldAt = 0
    const tick = (now: number) => {
      const { peak: p, rms } = level()
      if (p >= held) {
        held = p
        heldAt = now
      } else if (now - heldAt > 800) {
        held = Math.max(p, held - 0.4)
      }
      if (bar.current) {
        if (orientation === 'horizontal') bar.current.style.width = toRatio(rms)
        else bar.current.style.height = toRatio(rms)
      }
      if (peak.current) {
        if (orientation === 'horizontal') peak.current.style.left = toRatio(held)
        else peak.current.style.bottom = toRatio(held)
        peak.current.dataset.hot = String(held > -1)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [level, orientation])

  return (
    <span className={orientation === 'horizontal' ? 'meter meter-horizontal' : 'meter'} role="img" aria-label={ariaLabel}>
      <span className="meter-bar" ref={bar} />
      <span className="meter-peak" ref={peak} />
    </span>
  )
}
