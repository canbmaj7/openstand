import { useSyncExternalStore } from 'react'
import { isUpdateReady, onUpdateReady, reloadIntoUpdate } from '../appUpdates'

// Shown when a new version is ready but reloading by itself would interrupt the player
export function UpdateBanner() {
  const ready = useSyncExternalStore(onUpdateReady, isUpdateReady, () => false)
  if (!ready) return null
  return (
    <div className="update-banner" role="status">
      <span>A new version of OpenStand is ready.</span>
      <button type="button" onClick={reloadIntoUpdate}>
        Reload
      </button>
    </div>
  )
}
