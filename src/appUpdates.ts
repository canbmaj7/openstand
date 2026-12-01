// Keeps an open tab, and the app installed on a home screen, on the newest deploy.
//
// The service worker serves the app from its cache, so the page that opens is the version the
// worker had. A new deploy is installed in the background and takes over at once, but the page
// already open keeps running the old code until it reloads, and an app on an iPad home screen
// is rarely closed for good. So: look for a new version whenever the app comes back to the screen,
// and reload into it at a moment that loses nothing; otherwise offer a Reload button.

type Listener = () => void

const CHECK_GAP_MS = 60_000 // at most one check a minute, however often the app is switched to
const CHECK_EVERY_MS = 30 * 60_000 // and every half hour while it stays open
const RELOADED_AT = 'openstand:update-reload'

let busy: () => boolean = () => false
let ready = false
let interacted = false
let reloading = false
const listeners = new Set<Listener>()

// Playing, editing a chart or an open style lab: a reload now would stop the music or lose work
export function setUpdateBusyCheck(check: () => boolean): void {
  busy = check
}

export function isUpdateReady(): boolean {
  return ready
}

export function onUpdateReady(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function reloadIntoUpdate(): void {
  if (reloading) return
  reloading = true
  try {
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch {
    // Storage may be off; the reload still happens
  }
  location.reload()
}

// Reload when nobody would notice: the app is off screen, or nothing was touched since it opened
function reloadIfQuiet(): boolean {
  if (!ready || busy()) return false
  if (document.visibilityState === 'hidden' || !interacted) {
    reloadIntoUpdate()
    return true
  }
  return false
}

function markReady(): void {
  if (reloading) return
  ready = true
  if (reloadIfQuiet()) return
  for (const listener of listeners) listener()
}

function reloadedJustNow(): boolean {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < 10_000
  } catch {
    return false
  }
}

export function startAppUpdates(): void {
  if (!import.meta.env.PROD || typeof window === 'undefined') return

  for (const type of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(type, () => (interacted = true), { once: true, capture: true })
  }

  // A part of the app loaded later (the player) is gone after a deploy, so the old page can't fetch it:
  // reload into the new version instead of failing. Not twice in a row, in case the server is at fault.
  window.addEventListener('vite:preloadError', (event) => {
    if (busy() || reloadedJustNow()) return
    event.preventDefault()
    reloadIntoUpdate()
  })

  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined
  if (!sw) return

  // The first install also takes control of the page, but that page is already the newest version
  const hadController = !!sw.controller
  sw.addEventListener('controllerchange', () => {
    if (hadController) markReady()
  })

  const register = async () => {
    let registration: ServiceWorkerRegistration | undefined
    try {
      registration = await sw.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    } catch {
      // Offline caching is optional; private browsing and restricted contexts disable service workers
    }
    // Some contexts that block service workers resolve with nothing instead of failing
    if (!registration) return

    // Some browsers report the new worker taking over late or not at all; its own activation is the backup
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'activated' && hadController) markReady()
      })
    })

    let lastCheck = Date.now()
    const check = () => {
      if (reloading || Date.now() - lastCheck < CHECK_GAP_MS) return
      lastCheck = Date.now()
      registration.update().catch(() => {})
    }

    document.addEventListener('visibilitychange', () => {
      if (reloadIfQuiet()) return
      if (document.visibilityState === 'visible') check()
    })
    // Safari brings back a page from memory without loading it again
    window.addEventListener('pageshow', (event) => {
      if (event.persisted && !reloadIfQuiet()) check()
    })
    window.addEventListener('focus', check)
    window.addEventListener('online', check)
    window.setInterval(() => {
      if (document.visibilityState === 'visible') check()
    }, CHECK_EVERY_MS)
  }

  if (document.readyState === 'complete') void register()
  else window.addEventListener('load', () => void register(), { once: true })
}
