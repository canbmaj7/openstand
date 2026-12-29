// The keys of the practice shortcuts, and those the player has chosen instead. Kept in this browser.

import { useSyncExternalStore } from 'react'
import type { TranslateFn } from '../i18n'

const STORE = 'openstand:keys'

/** The key each thing is on until another is chosen. */
const USUAL = {
  toggle: 'Space',
  pause: 'KeyP',
  faster: 'ArrowUp',
  slower: 'ArrowDown',
  tapTempo: 'KeyT',
  keyDown: 'ArrowLeft',
  keyUp: 'ArrowRight',
  fewerChoruses: 'BracketLeft',
  moreChoruses: 'BracketRight',
  markLoop: 'KeyR',
  clearLoop: 'KeyL',
  search: '/',
  memorize: 'KeyM',
  edit: 'KeyE',
  smaller: '-',
  bigger: '+',
  pageBack: 'PageUp',
  pageOn: 'PageDown',
  fullscreen: 'KeyF',
  help: '?',
  favorite: 'KeyB',
} as const

export type KeyAction = keyof typeof USUAL
export const KEY_ACTIONS = Object.keys(USUAL) as KeyAction[]

interface Key {
  id: string
  name: string // as it is written on the player's keyboard
}

const NAMES: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', BracketLeft: '[', BracketRight: ']', PageUp: 'PgUp', PageDown: 'PgDn', '-': '−' }
const nameOf = (id: string) => NAMES[id] ?? id.replace(/^(Key|Digit)/, '')

/** Which key was pressed: signs by what they write, all others by their place, whatever the layout. */
export function keyId(event: Pick<KeyboardEvent, 'key' | 'code'>): string {
  if (event.key === '=' || (!event.key && (event.code === 'Equal' || event.code === 'NumpadAdd'))) return '+'
  if (!event.key && (event.code === 'Minus' || event.code === 'NumpadSubtract')) return '-'
  return event.key && '/?+-'.includes(event.key) ? event.key : event.code
}

type Keys = Partial<Record<KeyAction, Key>>

function load(): Keys {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Partial<Key> | null>
    const keys: Keys = {}
    for (const action of KEY_ACTIONS) {
      const key = saved[action]
      if (typeof key?.id === 'string' && key.id && typeof key.name === 'string') keys[action] = { id: key.id, name: key.name }
    }
    return keys
  } catch {
    return {}
  }
}

let own = load()
const listeners = new Set<() => void>()

function store(next: Keys) {
  own = next
  try {
    localStorage.setItem(STORE, JSON.stringify(own))
  } catch {
    // Storage may be disabled in private browsing
  }
  for (const listener of listeners) listener()
}

const idOf = (action: KeyAction) => own[action]?.id ?? USUAL[action]

export const keyName = (action: KeyAction): string => own[action]?.name ?? nameOf(USUAL[action])

/** The key as it is told to the player. */
export const keyLabel = (action: KeyAction, t: TranslateFn): string => (keyName(action) === 'Space' ? t('shortcut.space') : keyName(action))

export const actionOf = (event: Pick<KeyboardEvent, 'key' | 'code'>): KeyAction | undefined => {
  const id = keyId(event)
  return KEY_ACTIONS.find((action) => idOf(action) === id)
}

/** Keys with a use of their own everywhere: they close windows, move the focus or are held with another. */
export function canBeChosen(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey || !event.code) return false
  return !/^(Escape|Tab|Enter|NumpadEnter|Shift|Control|Alt|Meta|OS|CapsLock|Context|F\d)/.test(event.code) && event.key !== 'Dead'
}

/** Puts something on another key. What was on that key takes the old one, and is returned. */
export function chooseKey(action: KeyAction, event: Pick<KeyboardEvent, 'key' | 'code'>): KeyAction | null {
  const id = keyId(event)
  const other = actionOf(event)
  if (other === action) return null
  const name = NAMES[id] ?? (id === 'Space' ? id : event.key?.length === 1 ? event.key.toLocaleUpperCase() : nameOf(id))
  store({ ...own, [action]: { id, name }, ...(other ? { [other]: { id: idOf(action), name: keyName(action) } } : {}) })
  return other ?? null
}

export const resetKeys = () => store({})

/** Every key as it is now, for what shows them. */
export function useKeys(): { nameOf: (action: KeyAction) => string; changed: boolean } {
  const keys = useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => own)
  return { nameOf: keyName, changed: KEY_ACTIONS.some((action) => (keys[action]?.id ?? USUAL[action]) !== USUAL[action]) }
}
