// The app may be open in more than one tab. Favourites, settings and setlists are saved whole, so a tab
// that did not hear of a change in another one would write over it with what it remembers.

const channel = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('openstand') : null

/** After tunes or setlists were written to the database. */
export const tellOtherTabs = (what: 'tunes' | 'setlists'): void => channel?.postMessage(what)

/** Hears of 'tunes', 'setlists' or the storage key that another tab wrote. */
export function onOtherTab(hear: (what: string) => void): () => void {
  const onStorage = (e: StorageEvent) => e.key && hear(e.key)
  const onMessage = (e: MessageEvent) => hear(String(e.data))
  window.addEventListener('storage', onStorage)
  channel?.addEventListener('message', onMessage)
  return () => {
    window.removeEventListener('storage', onStorage)
    channel?.removeEventListener('message', onMessage)
  }
}
