import { useLayoutEffect, type RefObject } from 'react'

/** How wide the chords of a bar are as written, in shares of their own letter size. */
function writtenWidth(bar: Element): number {
  let width = 0
  for (const chord of bar.querySelectorAll('.chord')) {
    const style = getComputedStyle(chord)
    const size = parseFloat(style.fontSize)
    const factor = parseFloat(style.getPropertyValue('--chord-factor')) || 1
    const written = (chord.querySelector('.chord-main') ?? chord).getBoundingClientRect().width
    if (size > 0) width += (written / size) * factor
  }
  return width
}

/** Tells every bar how wide its chords are in the letters they are shown in, so that none runs over a barline. */
export function useChordRoom(rowsRef: RefObject<HTMLElement | null>, deps: readonly unknown[]): void {
  useLayoutEffect(() => {
    const rows = rowsRef.current
    if (!rows) return
    let live = true
    const measure = () => {
      if (!live) return
      const bars = [...rows.querySelectorAll<HTMLElement>('.bar')]
      const widths = bars.map(writtenWidth) // all read before any is written
      bars.forEach((bar, i) => {
        if (widths[i] > 0) bar.style.setProperty('--written-width', widths[i].toFixed(3))
      })
    }
    measure()
    void document.fonts?.ready.then(measure)
    document.fonts?.addEventListener?.('loadingdone', measure)
    return () => {
      live = false
      document.fonts?.removeEventListener?.('loadingdone', measure)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller tells what changes the writing
  }, [rowsRef, ...deps])
}
