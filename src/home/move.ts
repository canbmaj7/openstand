// Moving to the new address. Browsers keep each address's data apart, even in a hidden frame, so the old site
// opens the new one in a tab and hands everything over to it directly. Nothing goes through a server.
//
//   new tab: "ready"  ->  old tab: the belongings  ->  new tab: "done" (stored) or "failed"
//
// Only after "done" does the old address start sending its visitor to the new one.

import { NEW_HOME, newAddress, OLD_HOME } from './address'
import { hasBelongings, MOVED_KEY, pack, unpack, type Belongings } from './belongings'

export const MOVE_HASH = '#move-in'
const ANSWER_MS = 30_000 // for the new tab to open and say it is ready

type Message = { openstand: 'ready' | 'done' | 'failed' } | { openstand: 'belongings'; belongings: Belongings }

const typeOf = (data: unknown): Message['openstand'] | undefined =>
  typeof data === 'object' && data !== null ? (data as Message).openstand : undefined

export const atOldHome = (): boolean => !!NEW_HOME && location.origin === OLD_HOME
export const isMovingIn = (): boolean => !!NEW_HOME && location.origin === NEW_HOME && location.hash === MOVE_HASH && !!window.opener

/** At the old address: goes to the new one if there is nothing here to lose. True when on the way. */
export async function forward(): Promise<boolean> {
  // Offline, the old address still opens from its cache and the new one may not
  if (!NEW_HOME || !atOldHome() || !navigator.onLine) return false
  try {
    if (localStorage.getItem(MOVED_KEY) === null && (await hasBelongings())) return false
  } catch {
    return false // can't tell what is here: stay
  }
  location.replace(newAddress(NEW_HOME, location))
  return true
}

/** Call from a click, or the browser blocks the tab. Resolves once the new address has stored everything. */
export function moveOut(): Promise<void> {
  const home = NEW_HOME
  const tab = home ? window.open(`${home}/${MOVE_HASH}`, '_blank') : null
  return new Promise((resolve, reject) => {
    if (!home || !tab) return reject(new Error('The new tab was blocked'))
    const finish = (error?: Error) => {
      clearTimeout(timer)
      clearInterval(watch)
      window.removeEventListener('message', listen)
      if (error) return reject(error)
      localStorage.setItem(MOVED_KEY, String(Date.now()))
      resolve()
    }
    const timer = setTimeout(() => finish(new Error('The new address did not answer')), ANSWER_MS)
    const watch = setInterval(() => tab.closed && finish(new Error('The new tab was closed')), 1000)
    const listen = (event: MessageEvent) => {
      if (event.origin !== home || event.source !== tab) return
      const type = typeOf(event.data)
      if (type === 'ready') {
        clearTimeout(timer) // large recordings can take a while from here
        pack().then(
          (belongings) => tab.postMessage({ openstand: 'belongings', belongings } satisfies Message, home),
          (error: unknown) => finish(error instanceof Error ? error : new Error(String(error))),
        )
      } else if (type === 'done') finish()
      else if (type === 'failed') finish(new Error('The new address could not store everything'))
    }
    window.addEventListener('message', listen)
  })
}

/** In the tab the old address opened. */
export function moveIn(): Promise<void> {
  const old = window.opener as Window
  const say = (openstand: 'ready' | 'done' | 'failed') => old.postMessage({ openstand } satisfies Message, OLD_HOME)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The old address did not answer')), ANSWER_MS)
    const listen = (event: MessageEvent) => {
      if (event.origin !== OLD_HOME || event.source !== old || typeOf(event.data) !== 'belongings') return
      clearTimeout(timer)
      window.removeEventListener('message', listen)
      unpack((event.data as { belongings: Belongings }).belongings).then(
        () => {
          say('done')
          resolve()
        },
        (error: unknown) => {
          say('failed')
          reject(error)
        },
      )
    }
    window.addEventListener('message', listen)
    say('ready')
  })
}
