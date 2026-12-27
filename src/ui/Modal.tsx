import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT } from '../i18n'
import { useBackdropClose } from './backdropClose'
import './modal.css'

/** A window over the page with a name and a way out: the button, Escape, or a click beside it. */
export function Modal({ title, className = '', onClose, children }: { title: string; className?: string; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const backdrop = useBackdropClose(ref, onClose)

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog ref={ref} className={`dialog modal ${className}`} aria-labelledby={id} onClose={onClose} {...backdrop}>
      <div className="modal-head">
        <h2 id={id}>{title}</h2>
        <button type="button" className="settings-close" aria-label={t('common.close')} onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
