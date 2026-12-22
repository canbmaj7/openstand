import { useCallback, useEffect, useRef, useState } from 'react'
import { isSheetFile, loadSheetMusic, saveSheetMusic, type SheetMusic } from '../library/sheetMusic'

export interface SheetMusicState {
  sheet: SheetMusic | null
  shown: boolean // in place of the chart
  problem: 'type' | 'storage' | null
  add: (files: File[]) => void
  show: (on: boolean) => void
  remove: () => void
}

export function useSheetMusic(tuneId: string): SheetMusicState {
  const [state, setState] = useState<{ tuneId: string; sheet: SheetMusic | null; shown: boolean; problem: SheetMusicState['problem'] }>({
    tuneId: '',
    sheet: null,
    shown: false,
    problem: null,
  })
  const latest = useRef(tuneId)
  useEffect(() => {
    latest.current = tuneId
    // A tune with sheet music opens on its chart; the pages are one switch away
    void loadSheetMusic(tuneId).then((sheet) => {
      if (latest.current === tuneId) setState({ tuneId, sheet, shown: false, problem: null })
    })
  }, [tuneId])

  const sheet = state.tuneId === tuneId ? state.sheet : null

  const save = useCallback(async (next: SheetMusic) => {
    let problem: SheetMusicState['problem'] = null
    try {
      await saveSheetMusic(next)
    } catch {
      problem = 'storage'
    }
    if (latest.current !== next.tuneId) return
    setState((now) =>
      problem ? { ...now, problem } : { tuneId: next.tuneId, sheet: next.files.length ? next : null, shown: next.files.length > 0, problem: null },
    )
  }, [])

  return {
    sheet,
    shown: sheet !== null && state.shown,
    problem: state.tuneId === tuneId ? state.problem : null,
    add: (files) => {
      // Some phones hand over a PDF without saying what it is
      const typed = files.map((file) => (!file.type && /\.pdf$/i.test(file.name) ? new File([file], file.name, { type: 'application/pdf' }) : file))
      const usable = typed.filter(isSheetFile)
      if (!usable.length) {
        if (files.length) setState((now) => ({ ...now, problem: 'type' }))
        return
      }
      void save({ tuneId, files: [...(sheet?.files ?? []), ...usable.map((file) => ({ name: file.name, blob: file }))] })
    },
    show: (on) => setState((now) => ({ ...now, shown: on })),
    remove: () => void save({ tuneId, files: [] }),
  }
}
