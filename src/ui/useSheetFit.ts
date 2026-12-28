import { useLayoutEffect, type RefObject } from 'react'

/** The width the sheet is drawn for; every size in it is a share of this. */
export const SHEET_WIDTH = 900
/** Below this a chord is hard to read from the instrument: a very long tune scrolls instead. */
export const LEAST_FIT = 0.42
export const MOST_FIT = 1.5

/** How large the whole sheet is drawn, so that it is seen at once: no larger than its width asks for, and no taller than there is room. */
export function sheetFit(room: { w: number; h: number }, tall: number): number {
  if (!(room.w > 0)) return 1
  const byHeight = room.h > 0 && tall > 0 ? Math.max(LEAST_FIT, room.h / tall) : MOST_FIT
  return Math.min(MOST_FIT, room.w / SHEET_WIDTH, byHeight)
}

/** The rows of a long tune stand close, in bars wider than they need: its chords are drawn larger in them. */
export function chordsMore(width: number, fit: number): number {
  return Math.min(1.3, Math.max(1, width / (SHEET_WIDTH * fit)))
}

interface SheetFitOptions {
  active: boolean
  byHeight: boolean
  stageRef: RefObject<HTMLElement | null>
  sheetRef: RefObject<HTMLElement | null>
  deps: readonly unknown[]
}

/** Keeps `--fit` on the sheet, on which the size of everything in it depends. */
export function useSheetFit({ active, byHeight, stageRef, sheetRef, deps }: SheetFitOptions): void {
  useLayoutEffect(() => {
    const stage = stageRef.current
    const sheet = sheetRef.current
    if (!active || !stage || !sheet) return
    let live = true
    let tall = 0

    const measure = () => {
      // Its height at full size; the rest is a share of that
      sheet.style.setProperty('--fit', '1')
      sheet.style.setProperty('--fit-zoom', '1')
      sheet.style.width = `${SHEET_WIDTH}px`
      tall = sheet.offsetHeight + 2 // lines are drawn in whole pixels
      sheet.style.removeProperty('--fit-zoom')
      sheet.style.removeProperty('width')
      fit()
    }
    const fit = () => {
      if (!live) return
      const pad = getComputedStyle(stage)
      const room = {
        w: stage.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight),
        h: stage.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom),
      }
      const fits = sheetFit(room, byHeight ? tall : 0)
      sheet.style.setProperty('--fit', fits.toFixed(4))
      sheet.style.setProperty('--chord-more', chordsMore(room.w, fits).toFixed(3))
    }

    measure()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    void document.fonts?.ready.then(() => live && measure())
    return () => {
      live = false
      observer.disconnect()
      sheet.style.removeProperty('--fit')
      sheet.style.removeProperty('--chord-more')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller tells what changes the height
  }, [active, byHeight, stageRef, sheetRef, ...deps])
}
