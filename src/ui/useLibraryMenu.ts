import { useState } from 'react'
import { useMedia } from './useWideLayout'

const MENU_KEY = 'openstand:library-menu'
const ROOM_FOR_MENU = '(min-width: 1280px)'

function loadMenuOpen(): boolean {
  try {
    return localStorage.getItem(MENU_KEY) !== 'closed'
  } catch {
    return true
  }
}

function saveMenuOpen(open: boolean): void {
  try {
    localStorage.setItem(MENU_KEY, open ? 'open' : 'closed')
  } catch {
    // Storage may be disabled in private browsing
  }
}

export interface LibraryMenuState {
  open: boolean
  over: boolean // over the list and the chart, where there is no room beside them
  toggle: () => void
  putAway: () => void // after a choice, when it lies over something
}

/** The menu down the left side: opened and closed from the list, or from the chart when the list is closed. */
export function useLibraryMenu(): LibraryMenuState {
  const roomy = useMedia(ROOM_FOR_MENU)
  const [kept, setKept] = useState(loadMenuOpen)
  const [over, setOver] = useState(false)
  return {
    open: roomy ? kept : over,
    over: !roomy,
    toggle: () => {
      if (!roomy) return setOver(!over)
      setKept(!kept)
      saveMenuOpen(!kept)
    },
    putAway: () => setOver(false),
  }
}
