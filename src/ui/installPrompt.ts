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

export type InstallWay = 'prompt' | 'safari' | 'safariMore' | 'iosBrowser' | 'androidMenu' | 'inApp' | 'none'

/** What to tell the player for each way. */
export const INSTALL_HINT = {
  prompt: 'settings.installHint',
  safari: 'settings.installIos',
  safariMore: 'settings.installIosMore',
  iosBrowser: 'settings.installIosBrowser',
  androidMenu: 'settings.installAndroid',
  inApp: 'settings.installInApp',
} as const satisfies Record<Exclude<InstallWay, 'none'>, string>

const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|Snapchat|TikTok|musical_ly|Bytedance|LinkedInApp|Pinterest|WhatsApp|GSA\/|; wv\)/

/** Where the browser with this user agent keeps "Add to Home Screen"; a page can only open that itself when the browser offers it. */
export function homeScreenWay(ua: string, touchPoints: number): InstallWay {
  // An iPad calls itself a Mac, but a Mac has no touch screen
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
  if (ipad || /iPhone|iPod/.test(ua)) {
    if (IN_APP.test(ua)) return 'inApp'
    if (/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo/.test(ua)) return 'iosBrowser'
    const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0)
    return version >= 26 && !ipad ? 'safariMore' : 'safari'
  }
  if (/Android/.test(ua)) return IN_APP.test(ua) ? 'inApp' : 'androidMenu'
  return 'none'
}

/** How this browser installs the app: it can ask, it has it in a menu of its own, or not at all. */
export function installWay(): InstallWay {
  const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (installed) return 'none'
  return offer ? 'prompt' : homeScreenWay(navigator.userAgent, navigator.maxTouchPoints)
}

export async function install(): Promise<void> {
  const current = offer
  offer = null // it can be used only once
  await current?.prompt()
  changed()
}
