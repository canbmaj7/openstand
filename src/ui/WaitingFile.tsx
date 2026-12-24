import { useSyncExternalStore } from 'react'
import { useT } from '../i18n'
import { handOver, keepWaiting, onWaitingFile, waitingFile } from './homeScreenFiles'

/** A finished file that needs one more tap before the phone lets it out. */
export function WaitingFile() {
  const t = useT()
  const file = useSyncExternalStore(onWaitingFile, waitingFile, () => null)
  if (!file) return null
  return (
    <div className="update-banner" role="status">
      <span>{t('file.ready', { name: file.name })}</span>
      <button type="button" onClick={() => handOver(file)}>
        {t('common.save')}
      </button>
      <button type="button" className="update-banner-later" onClick={() => keepWaiting(null)}>
        {t('common.close')}
      </button>
    </div>
  )
}
