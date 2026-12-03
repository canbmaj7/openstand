import { useSyncExternalStore } from 'react'
import { isUpdateReady, onUpdateReady, reloadIntoUpdate } from '../appUpdates'
import { useT } from '../i18n'

// Shown when a new version is ready but reloading by itself would interrupt the player
export function UpdateBanner() {
  const t = useT()
  const ready = useSyncExternalStore(onUpdateReady, isUpdateReady, () => false)
  if (!ready) return null
  return (
    <div className="update-banner" role="status">
      <span>{t('update.ready')}</span>
      <button type="button" onClick={reloadIntoUpdate}>
        {t('common.reload')}
      </button>
    </div>
  )
}
