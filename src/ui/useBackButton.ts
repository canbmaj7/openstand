import { useEffect, useRef, useState } from 'react'
import { isShareHash } from '../formats/share'

const depthOf = (state: unknown): number => (state as { depth?: number } | null)?.depth ?? 0

/**
 * The browser's back button closes what is open, the last one first, before it leaves the page.
 * There is one step in the browser's history for each open thing.
 */
export function useBackButton(depth: number, ready: boolean, closeTo: (depth: number) => void) {
  const latest = useRef({ depth, closeTo })
  const goingBack = useRef(false)
  const [popped, setPopped] = useState(0)
  useEffect(() => {
    latest.current = { depth, closeTo }
  })

  useEffect(() => {
    if (!ready || goingBack.current) return
    const at = depthOf(history.state)
    for (let i = at + 1; i <= depth; i++) history.pushState({ depth: i }, '')
    if (depth < at) {
      goingBack.current = true
      history.go(depth - at)
    }
  }, [depth, ready, popped])

  useEffect(() => {
    const onPop = () => {
      // A share link opened in this tab is a new step of its own
      if (history.state === null && isShareHash(window.location.hash)) {
        history.replaceState({ depth: latest.current.depth }, '')
        return
      }
      if (!goingBack.current && depthOf(history.state) < latest.current.depth) latest.current.closeTo(depthOf(history.state))
      goingBack.current = false
      setPopped((n) => n + 1) // whatever would not close gets its step back
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
}
