import { useT } from '../i18n'

export function FavoriteButton({ on, onToggle, className }: { on: boolean; onToggle: () => void; className: string }) {
  const t = useT()
  return (
    <button type="button" className={className} aria-label={t('topbar.favorite')} title={t('topbar.favorite')} aria-pressed={on} onClick={onToggle}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill={on ? 'var(--accent)' : 'none'} stroke={on ? 'var(--accent)' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
      </svg>
    </button>
  )
}
