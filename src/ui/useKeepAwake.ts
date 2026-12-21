import { useEffect } from 'react'

/** Keep the screen on while the band plays: nobody can touch the tablet with both hands on an instrument. */
export function useKeepAwake(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let live = true
    let lock: WakeLockSentinel | null = null
    // The browser drops the lock when the page is hidden, so ask again on return
    const acquire = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (live) lock = next
        else void next.release()
      } catch {
        // Refused by a power saver: the screen just dims as usual
      }
    }
    const onVisible = () => void acquire()
    void acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release()
    }
  }, [active])
}
