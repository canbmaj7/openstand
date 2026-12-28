import { useEffect, useRef, useState } from 'react'
import { useT, type TranslationKey } from '../i18n'
import './settings.css'
import { Modal } from './Modal'
import { canBeChosen, chooseKey, resetKeys, useKeys, type KeyAction } from './ownKeys'
import { SHORTCUT_GROUPS } from './shortcuts'

const LABELS = Object.fromEntries(SHORTCUT_GROUPS.flatMap((g) => g.shortcuts.flatMap((s) => (s.actions ?? []).map((action) => [action, s.label])))) as Record<KeyAction, TranslationKey>

/** Every key, by where it works. The practice keys are changed by pressing another. */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const { nameOf, changed } = useKeys()
  const [waiting, setWaiting] = useState<KeyAction | null>(null)
  const [note, setNote] = useState('')
  const show = (key: string) => (key === 'Space' ? t('shortcut.space') : key)

  const choose = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    choose.current = (e) => {
      if (!waiting || e.isComposing) return
      // Before anything else hears of it: the window would close, or the button be pressed
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.key === 'Escape') return setWaiting(null)
      if (!canBeChosen(e)) return
      const other = chooseKey(waiting, e)
      setNote(other ? t('shortcut.swapped', { label: t(LABELS[other]), key: show(nameOf(other)) }) : '')
      setWaiting(null)
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => choose.current(e)
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <Modal title={t('settings.shortcuts')} className="keys-dialog" onClose={onClose}>
      <div className="keys-note">
        <p role="status">{note || t('shortcut.changeHint')}</p>
        {changed && (
          <button
            type="button"
            className="chip"
            onClick={() => {
              resetKeys()
              setNote('')
            }}
          >
            {t('shortcut.reset')}
          </button>
        )}
      </div>
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group.name} className="keys-group">
          <h3>{t(group.name)}</h3>
          <dl>
            {group.shortcuts.map((s) => (
              <div key={s.label} className="keys-row">
                <dt>{t(s.label)}</dt>
                <dd>
                  {s.keys.map((key, i) => {
                    const action = s.actions?.[i]
                    if (!action) return <kbd key={key}>{show(key)}</kbd>
                    return (
                      <button
                        key={key}
                        type="button"
                        className="keys-key"
                        aria-pressed={waiting === action}
                        aria-label={t('shortcut.change', { label: t(s.label), key: show(nameOf(action)) })}
                        onClick={() => setWaiting(waiting === action ? null : action)}
                        onBlur={() => setWaiting(null)}
                      >
                        {waiting === action ? t('shortcut.press') : show(nameOf(action))}
                      </button>
                    )
                  })}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  )
}
