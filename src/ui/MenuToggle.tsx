import { useT } from '../i18n'

/** Opens and closes the menu down the left side. */
export function MenuToggle({ open, onToggle, className }: { open: boolean; onToggle: () => void; className: string }) {
  const t = useT()
  return (
    <button type="button" className={className} aria-label={t('library.menuToggle')} title={t('library.menuToggle')} aria-expanded={open} onClick={onToggle}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5v14M8.5 5v14M13 5v14M16.2 5.6l4 13" />
      </svg>
    </button>
  )
}
