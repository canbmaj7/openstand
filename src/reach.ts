import { useSyncExternalStore } from 'react'

/**
 * Whether OpenStand's own address can be reached. `navigator.onLine` alone is not enough: with a phone or a
 * network that blocks the site it still says yes, while the app is running from what it has downloaded.
 */
const ASK = '/robots.txt' // small, and not among the files the service worker answers for
const PATIENCE_MS = 8000
const SECOND_TRY_MS = 2500 // a phone that has just woken up has no connection for a moment
const AGAIN_OFFLINE_MS = 20_000
const AGAIN_ONLINE_MS = 5 * 60_000

export async function reachable(ask: typeof fetch = fetch, patience = PATIENCE_MS): Promise<boolean> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), patience)
  try {
    await ask(ASK, { method: 'HEAD', cache: 'no-store', signal: stop.signal })
    return true // any answer will do, also an error: the server is there
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

let offline = false
let started = false
let asking = false
let askAgain = false
let timer = 0
const listeners = new Set<() => void>()

function tell(next: boolean) {
  if (next === offline) return
  offline = next
  for (const listener of listeners) listener()
}

async function check() {
  if (asking) {
    askAgain = true
    return
  }
  window.clearTimeout(timer)
  if (document.visibilityState !== 'visible') return // asked again when the page is back
  asking = true
  if (navigator.onLine === false) tell(true)
  else if (await reachable()) tell(false)
  else {
    if (!offline) await new Promise((resolve) => window.setTimeout(resolve, SECOND_TRY_MS))
    // A page put away meanwhile loses its connection, which says nothing about the site
    const there = await reachable()
    if (there || document.visibilityState === 'visible') tell(!there)
  }
  asking = false
  if (askAgain) {
    askAgain = false
    void check()
  } else timer = window.setTimeout(() => void check(), offline ? AGAIN_OFFLINE_MS : AGAIN_ONLINE_MS)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!started) {
    started = true
    const again = () => void check()
    window.addEventListener('online', again)
    window.addEventListener('offline', again)
    window.addEventListener('pageshow', again)
    document.addEventListener('visibilitychange', again)
    again()
  }
  return () => {
    listeners.delete(listener)
  }
}

export const useOffline = () => useSyncExternalStore(subscribe, () => offline, () => false)
