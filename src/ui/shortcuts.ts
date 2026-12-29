import type { TranslationKey } from '../i18n'
import { actionOf, type KeyAction } from './ownKeys'

export interface PracticeShortcuts {
  toggle: () => void
  pause: () => void
  choruses: (delta: -1 | 1) => void
  search: () => void
  help: () => void
  edit: () => void
  memorize: () => void
  favorite: () => void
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
  keys: string[] // the usual ones
  actions?: KeyAction[] // what each of them does, where it can be put on another key
  label: TranslationKey
}

export const SHORTCUT_GROUPS: { name: TranslationKey; shortcuts: ShortcutInfo[] }[] = [
  {
    name: 'settings.group.playback',
    shortcuts: [
      { keys: ['Space'], actions: ['toggle'], label: 'shortcut.playStop' },
      { keys: ['P'], actions: ['pause'], label: 'shortcut.pause' },
      { keys: ['↑', '↓'], actions: ['faster', 'slower'], label: 'shortcut.tempoBpm' },
      { keys: ['T'], actions: ['tapTempo'], label: 'shortcut.tapTempo' },
      { keys: ['←', '→'], actions: ['keyDown', 'keyUp'], label: 'shortcut.transposeSemitone' },
      { keys: ['[', ']'], actions: ['fewerChoruses', 'moreChoruses'], label: 'shortcut.choruses' },
      { keys: ['R'], actions: ['markLoop'], label: 'pedal.loop' },
      { keys: ['L'], actions: ['clearLoop'], label: 'shortcut.clearLoop' },
    ],
  },
  {
    name: 'shortcut.group.list',
    shortcuts: [
      { keys: ['/', 'Ctrl K'], actions: ['search'], label: 'shortcut.search' },
      { keys: ['↑', '↓'], label: 'shortcut.rows' },
      { keys: ['Home', 'End'], label: 'shortcut.listEnds' },
      { keys: ['Ctrl A'], label: 'shortcut.chooseAll' },
      { keys: ['Shift ↑', 'Shift ↓'], label: 'shortcut.choose' },
      { keys: ['Alt ↑', 'Alt ↓'], label: 'shortcut.move' },
    ],
  },
  {
    name: 'settings.group.chart',
    shortcuts: [
      { keys: ['M'], actions: ['memorize'], label: 'shortcut.memorize' },
      { keys: ['E'], actions: ['edit'], label: 'shortcut.edit' },
      { keys: ['B'], actions: ['favorite'], label: 'shortcut.favorite' },
      { keys: ['−', '+'], actions: ['smaller', 'bigger'], label: 'shortcut.chartSize' },
      { keys: ['PgUp', 'PgDn'], actions: ['pageBack', 'pageOn'], label: 'shortcut.turnThePagePedalNextprevious' },
      { keys: ['F'], actions: ['fullscreen'], label: 'shortcut.fullScreen' },
      { keys: ['?'], actions: ['help'], label: 'shortcut.help' },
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

// Held down, these happen once
const ONCE = new Set<KeyAction>(['pause', 'tapTempo', 'markLoop', 'memorize', 'edit', 'favorite', 'fullscreen'])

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

  const action = actionOf(event)
  if (!action) return
  // A button has no use for these two unless they are on Space, so they work from one too, such as the
  // one that opened a window just closed.
  const anywhere = (action === 'search' || action === 'help') && event.code !== 'Space' && control?.matches('button, [role="button"]')
  if (control && !buttonAfterPointerClick && !anywhere) return

  event.preventDefault()
  if (event.repeat && ONCE.has(action)) return
  const run: Record<KeyAction, () => void> = {
    toggle: actions.toggle,
    pause: actions.pause,
    faster: () => actions.tempo(5),
    slower: () => actions.tempo(-5),
    tapTempo: actions.tapTempo,
    keyDown: () => actions.transpose(-1),
    keyUp: () => actions.transpose(1),
    fewerChoruses: () => actions.choruses(-1),
    moreChoruses: () => actions.choruses(1),
    markLoop: actions.markLoop,
    clearLoop: actions.clearLoop,
    search: actions.search,
    memorize: actions.memorize,
    edit: actions.edit,
    smaller: () => actions.scale(-1),
    bigger: () => actions.scale(1),
    pageBack: () => actions.pageTurn(-1),
    pageOn: () => actions.pageTurn(1),
    fullscreen: actions.fullscreen,
    help: actions.help,
    favorite: actions.favorite,
  }
  run[action]()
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
