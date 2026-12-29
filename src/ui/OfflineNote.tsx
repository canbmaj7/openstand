import { useOffline } from '../reach'
import { useT } from '../i18n'

/** Says that the app is running from what it has downloaded. */
export function OfflineNote({ className }: { className: string }) {
  const t = useT()
  const offline = useOffline()
  return (
    <div className={className} role="status">
      {offline && (
        <span className="offline-note">
          <span className="offline-word">{t('status.offline')}</span> {t('status.offlineHint')}
        </span>
      )}
    </div>
  )
}
