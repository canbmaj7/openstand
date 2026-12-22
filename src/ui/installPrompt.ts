// The browser's offer to install the app comes once, early; it is kept here until the player wants it.

interface InstallEvent extends Event {
  prompt: () => Promise<void>
}

let offer: InstallEvent | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((listener) => listener())

export function startInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    offer = e as InstallEvent
    changed()
  })
  window.addEventListener('appinstalled', () => {
    offer = null
    changed()
  })
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export type InstallWay = 'prompt' | 'ios' | 'none'

/** How this browser installs the app: it can ask, Safari on iOS has it in its Share menu, or not at all. */
export function installWay(): InstallWay {
  const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (installed) return 'none'
  if (offer) return 'prompt'
  // An iPad calls itself a Mac, but a Mac has no touch screen
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  return ios ? 'ios' : 'none'
}

export async function install(): Promise<void> {
  const current = offer
  offer = null // it can be used only once
  await current?.prompt()
  changed()
}
