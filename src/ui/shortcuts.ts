import type { TranslationKey } from '../i18n'

export interface PracticeShortcuts {
  toggle: () => void
  pause: () => void
  choruses: (delta: -1 | 1) => void
  search: () => void
  help: () => void
  edit: () => void
  memorize: () => void
  tempo: (delta: number) => void
  tapTempo: () => void
  transpose: (delta: number) => void
  clearLoop: () => void
  markLoop: () => void
  scale: (delta: -1 | 1) => void
  fullscreen: () => void
  pageTurn: (dir: -1 | 1) => void
}

export interface EditorShortcuts {
  undo: () => void
  redo: () => void
  copy: () => void
  cut: () => void
  clear: () => void
  extendSelection: (delta: -1 | 1) => void
  selectAll?: () => void
  hasUncommittedInput?: () => boolean
}

interface ShortcutInfo {
  keys: string[]
  label: TranslationKey
}

export const SHORTCUT_GROUPS: { name: TranslationKey; shortcuts: ShortcutInfo[] }[] = [
  {
    name: 'settings.group.playback',
    shortcuts: [
      { keys: ['Space'], label: 'shortcut.playStop' },
      { keys: ['P'], label: 'shortcut.pause' },
      { keys: ['↑', '↓'], label: 'shortcut.tempoBpm' },
      { keys: ['T'], label: 'shortcut.tapTempo' },
      { keys: ['←', '→'], label: 'shortcut.transposeSemitone' },
      { keys: ['[', ']'], label: 'shortcut.choruses' },
      { keys: ['R'], label: 'pedal.loop' },
      { keys: ['L'], label: 'shortcut.clearLoop' },
    ],
  },
  {
    name: 'shortcut.group.list',
    shortcuts: [
      { keys: ['/', 'Ctrl K'], label: 'shortcut.search' },
      { keys: ['↑', '↓'], label: 'shortcut.rows' },
      { keys: ['Home', 'End'], label: 'shortcut.listEnds' },
      { keys: ['Alt ↑', 'Alt ↓'], label: 'shortcut.move' },
    ],
  },
  {
    name: 'settings.group.chart',
    shortcuts: [
      { keys: ['M'], label: 'shortcut.memorize' },
      { keys: ['E'], label: 'shortcut.edit' },
      { keys: ['−', '+'], label: 'shortcut.chartSize' },
      { keys: ['PgUp', 'PgDn'], label: 'shortcut.turnThePagePedalNextprevious' },
      { keys: ['F'], label: 'shortcut.fullScreen' },
      { keys: ['?'], label: 'shortcut.help' },
    ],
  },
  {
    name: 'shortcut.group.editor',
    shortcuts: [
      { keys: ['Ctrl S'], label: 'shortcut.save' },
      { keys: ['Ctrl Z'], label: 'shortcut.undo' },
      { keys: ['Ctrl Shift Z', 'Ctrl Y'], label: 'shortcut.redo' },
      { keys: ['Ctrl C'], label: 'shortcut.copySelectedBars' },
      { keys: ['Ctrl X'], label: 'shortcut.cutSelectedBars' },
      { keys: ['Ctrl V'], label: 'shortcut.pasteBars' },
      { keys: ['Delete'], label: 'shortcut.clearSelectedBars' },
      { keys: ['Shift ←', 'Shift →'], label: 'shortcut.selectBarRange' },
    ],
  },
]

const NON_TEXT_INPUT_TYPES = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color'])

export function isTextInputElement(target: EventTarget | null): boolean {
  const el = (target as HTMLElement | null)?.closest?.(
    'input, textarea, [contenteditable]:not([contenteditable="false"])',
  ) as HTMLElement | null
  if (!el) return false
  if (el.tagName === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase()
    return !NON_TEXT_INPUT_TYPES.has(type)
  }
  return true
}

export function isChordInputElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return Boolean(el?.closest?.('[data-editor-chord-input="true"]'))
}

function hasSelectedText(target: EventTarget | null): boolean {
  const el = target as HTMLInputElement | null
  if (!el || typeof el.selectionStart !== 'number' || typeof el.selectionEnd !== 'number') return false
  return el.selectionStart !== el.selectionEnd
}

function wholeTextSelected(target: EventTarget | null): boolean {
  const el = target as HTMLInputElement | null
  return !!el && typeof el.selectionStart === 'number' && el.selectionStart === 0 && el.selectionEnd === el.value.length
}

export function handlePracticeShortcut(
  event: KeyboardEvent,
  editing: boolean,
  actions: PracticeShortcuts,
  pointerFocusedButton: HTMLElement | null = null,
) {
  // Ctrl+K searches from anywhere, a text field too
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key?.toLowerCase() === 'k') {
    if (editing || event.defaultPrevented || event.isComposing) return
    event.preventDefault()
    actions.search()
    return
  }

  const target = event.target as HTMLElement | null
  const control = target?.closest?.('input, select, textarea, button, [role="button"], [contenteditable]:not([contenteditable="false"])')
  // A pointer-clicked button keeps browser focus, but Space, page-turner
  // pedals and the letter keys should still work as practice shortcuts. Arrows
  // stay with the button, and keyboard-focused buttons keep their native action.
  const buttonAfterPointerClick =
    !event.code?.startsWith('Arrow') &&
    pointerFocusedButton !== null &&
    target?.closest?.('button, [role="button"]') === pointerFocusedButton
  if (editing || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return

  // These two are where the keyboard's layout puts them. A button has no use for them, so they work
  // from one too, such as the one that opened a window just closed.
  if ((event.key === '/' || event.key === '?') && !(control && !control.matches('button, [role="button"]'))) {
    event.preventDefault()
    if (event.key === '/') actions.search()
    else actions.help()
    return
  }
  if (control && !buttonAfterPointerClick) return

  // Leave all other keys and browser shortcuts to their normal handlers.
  switch (event.code) {
    case 'Space':
      event.preventDefault()
      actions.toggle()
      break
    case 'ArrowUp':
      event.preventDefault()
      actions.tempo(5)
      break
    case 'ArrowDown':
      event.preventDefault()
      actions.tempo(-5)
      break
    case 'ArrowRight':
      event.preventDefault()
      actions.transpose(1)
      break
    case 'ArrowLeft':
      event.preventDefault()
      actions.transpose(-1)
      break
    case 'KeyL':
      event.preventDefault()
      actions.clearLoop()
      return
    case 'KeyR':
      event.preventDefault()
      if (!event.repeat) actions.markLoop()
      return
    case 'KeyE':
      event.preventDefault()
      if (!event.repeat) actions.edit()
      return
    case 'KeyM':
      event.preventDefault()
      if (!event.repeat) actions.memorize()
      return
    case 'KeyP':
      event.preventDefault()
      if (!event.repeat) actions.pause()
      return
    case 'BracketLeft':
    case 'BracketRight':
      event.preventDefault()
      actions.choruses(event.code === 'BracketLeft' ? -1 : 1)
      return
    case 'KeyT':
      event.preventDefault()
      if (!event.repeat) actions.tapTempo()
      return
    case 'KeyF':
      event.preventDefault()
      if (!event.repeat) actions.fullscreen()
      return
    case 'PageDown':
      event.preventDefault()
      actions.pageTurn(1)
      return
    case 'PageUp':
      event.preventDefault()
      actions.pageTurn(-1)
      return
  }

  if (event.key === '-' || (!event.key && (event.code === 'Minus' || event.code === 'NumpadSubtract'))) {
    event.preventDefault()
    actions.scale(-1)
  } else if (
    event.key === '=' ||
    event.key === '+' ||
    (!event.key && (event.code === 'Equal' || event.code === 'NumpadAdd'))
  ) {
    event.preventDefault()
    actions.scale(1)
  }
}

/** Handle undo/redo, bar clipboard, bar clearing, and Shift+Arrow selection in the chart editor. */
export function handleEditorShortcut(event: KeyboardEvent, actions: EditorShortcuts): boolean {
  if (event.defaultPrevented || event.isComposing || event.altKey) return false

  const target = event.target
  const inText = isTextInputElement(target)
  const inChordInput = isChordInputElement(target)
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()

  const isRedo = (mod && event.shiftKey && key === 'z') || (event.ctrlKey && !event.metaKey && !event.shiftKey && key === 'y')
  const isUndo = mod && !event.shiftKey && key === 'z'

  if (isRedo || isUndo) {
    if (inText && actions.hasUncommittedInput?.()) return false
    event.preventDefault()
    if (isRedo) actions.redo()
    else actions.undo()
    return true
  }

  // In the chord box the first Ctrl+A selects its text, the next one every bar
  if (mod && !event.shiftKey && key === 'a' && actions.selectAll) {
    if (inText && (!inChordInput || !wholeTextSelected(target))) return false
    event.preventDefault()
    actions.selectAll()
    return true
  }

  if (mod && !event.shiftKey && (key === 'c' || key === 'x')) {
    if (inText && (!inChordInput || hasSelectedText(target))) return false
    event.preventDefault()
    if (key === 'c') actions.copy()
    else actions.cut()
    return true
  }

  if (!mod && !event.shiftKey && (event.key === 'Delete' || event.key === 'Backspace')) {
    if (inText) return false
    event.preventDefault()
    actions.clear()
    return true
  }

  if (!mod && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    if (inText) return false
    event.preventDefault()
    actions.extendSelection(event.key === 'ArrowLeft' ? -1 : 1)
    return true
  }

  return false
}
