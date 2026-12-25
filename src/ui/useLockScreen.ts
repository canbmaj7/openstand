import { useEffect, useRef } from 'react'
import { leaveLockScreen, onLockScreen, showOnLockScreen, type LockScreenAction, type LockScreenTune } from '../audio/lockScreen'

interface LockScreenNow extends LockScreenTune {
  state: 'playing' | 'paused' | 'stopped'
  inSetlist: boolean // only a setlist has a next tune
  actions: Record<LockScreenAction, () => void>
}

/** Keeps the lock screen and the media keys up to date with the band. */
export function useLockScreen({ title, artist, album, state, inSetlist, actions }: LockScreenNow): void {
  const latest = useRef(actions)
  useEffect(() => {
    latest.current = actions
  })

  useEffect(() => {
    if (state === 'stopped') leaveLockScreen()
    else showOnLockScreen({ title, artist, album }, state)
  }, [title, artist, album, state])

  useEffect(() => {
    const names: LockScreenAction[] = ['play', 'pause', 'stop', ...(inSetlist ? (['nexttrack', 'previoustrack'] as const) : [])]
    for (const name of names) onLockScreen(name, () => latest.current[name]())
    return () => names.forEach((name) => onLockScreen(name, null))
  }, [inSetlist])
}
