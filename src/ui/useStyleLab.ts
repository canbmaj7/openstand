import { useCallback, useRef, useState, type RefObject } from 'react'
import { freeName, myStyleId, newStyleId, storeMyStyles, withMyStyle, withoutMyStyle } from '../library/myStyles'
import { getStyle } from '../styles'
import { changedParts, labFromStyle, type LabLayer, type LabPart, type LabStyle } from '../styles/lab'

interface Session {
  id: string // the style being made; a new one is kept from its first change on
  from: string // the style on the stand when the lab opened
  fresh: boolean // it is not kept until something is changed
  opened: LabStyle
  past: LabStyle[]
  now: LabStyle
  future: LabStyle[]
}

export interface Solo {
  part: LabPart
  layer: LabLayer
}

/** What the lab asks of the app around it. */
export interface LabWorld {
  styles: () => LabStyle[]
  onStyles: (styles: LabStyle[]) => void
  onChoose: (styleId: string) => void // another style is on the stand
  onSound: () => void // the same style sounds different
  onNotKept: () => void
}

const MAX_STEPS = 200
const ONE_MOVE_MS = 1200 // typing a name or dragging a slider is one step to undo
const same = (a: LabStyle, b: LabStyle) => JSON.stringify(a) === JSON.stringify(b)

/**
 * The style lab's work: every change is kept in My styles at once, and every change can be undone.
 * A built-in style is never touched; the first change makes a style of the player's own.
 */
export function useStyleLab(world: RefObject<LabWorld>) {
  const [session, setSession] = useState<Session | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const soloRef = useRef<Solo | null>(null)
  const lastMove = useRef<{ kind: string; at: number } | null>(null)
  const timer = useRef(0)

  const put = useCallback((next: Session | null) => {
    sessionRef.current = next
    setSession(next)
  }, [])

  const isKept = (s: Session) => !s.fresh || !same(s.now, s.opened)

  // Quick clicks are gathered into one change of the music
  const soundSoon = () => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => world.current.onSound(), 120)
  }

  const go = (next: Session) => {
    const before = sessionRef.current
    const { styles, onStyles, onChoose, onNotKept } = world.current
    put(next)
    const list = isKept(next) ? withMyStyle(styles(), { ...next.now, id: next.id }) : withoutMyStyle(styles(), next.id)
    onStyles(list)
    if (!storeMyStyles(list)) onNotKept()
    const [was, is] = [before && isKept(before), isKept(next)]
    if (was !== is) onChoose(is ? next.id : next.from)
    else soundSoon()
  }

  const begin = (now: LabStyle, id: string, from: string, fresh: boolean) => {
    lastMove.current = null
    put({ id, from, fresh, opened: now, now, past: [], future: [] })
  }

  const open = (styleId: string) => {
    const saved = world.current.styles().find((s) => myStyleId(s) === styleId)
    if (saved) return begin({ ...saved, id: undefined }, styleId, styleId, false)
    const made = labFromStyle(getStyle(styleId))
    begin({ ...made, name: freeName(made.name, world.current.styles()) }, newStyleId(), styleId, true)
  }

  const close = useCallback(() => {
    if (!sessionRef.current) return
    const solo = soloRef.current
    soloRef.current = null
    window.clearTimeout(timer.current)
    put(null)
    if (solo) world.current.onSound()
  }, [put, world])

  /** A change; those of one `kind` that follow closely are undone together. */
  const change = (now: LabStyle, kind?: string) => {
    const s = sessionRef.current
    if (!s || same(now, s.now)) return
    const at = Date.now()
    const goesOn = kind !== undefined && s.past.length > 0 && lastMove.current?.kind === kind && at - lastMove.current.at < ONE_MOVE_MS
    lastMove.current = kind === undefined ? null : { kind, at }
    go({ ...s, now, past: goesOn ? s.past : [...s.past, s.now].slice(-MAX_STEPS), future: [] })
  }

  const undo = () => {
    const s = sessionRef.current
    if (!s?.past.length) return
    lastMove.current = null
    go({ ...s, now: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.now, ...s.future] })
  }

  const redo = () => {
    const s = sessionRef.current
    if (!s?.future.length) return
    lastMove.current = null
    go({ ...s, now: s.future[0], past: [...s.past, s.now], future: s.future.slice(1) })
  }

  /** Goes on with a copy, and leaves the style as it is. */
  const duplicate = () => {
    const s = sessionRef.current
    if (!s) return
    const { styles, onStyles, onChoose, onNotKept } = world.current
    const id = newStyleId()
    const copy = { ...s.now, name: freeName(s.now.name, styles()) }
    const list = withMyStyle(styles(), { ...copy, id })
    begin(copy, id, id, false)
    onStyles(list)
    if (!storeMyStyles(list)) onNotKept()
    onChoose(id)
  }

  /** What is heard: the whole band, or one part of it alone. */
  const solo = (next: Solo | null) => {
    if (JSON.stringify(next) === JSON.stringify(soloRef.current)) return
    soloRef.current = next
    soundSoon()
  }

  return {
    session,
    sessionRef,
    soloRef,
    lab: session?.now ?? null,
    kept: session !== null && isKept(session),
    changed: session !== null && !same(session.now, session.opened),
    feelChanged: session !== null && changedParts(session.now).feel,
    open,
    close,
    change,
    undo,
    redo,
    reset: () => sessionRef.current && change(sessionRef.current.opened),
    duplicate,
    solo,
  }
}
