import { useCallback, useSyncExternalStore } from 'react'

const WIDE_QUERY = '(min-width: 960px)'
const supported = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

/** Whether a media query matches, kept up to date; true where there are no media queries. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!supported()) return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => !supported() || window.matchMedia(query).matches,
    () => true,
  )
}

export const useWideLayout = (): boolean => useMedia(WIDE_QUERY)
