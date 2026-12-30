import { useEffect, useState, useSyncExternalStore } from 'react'
import { isUpdateReady, onUpdateReady } from '../appUpdates'
import { atOldHome } from '../home/move'
import { useT } from '../i18n'
import { daysPlayed, loadPracticeLog } from '../library/practiceLog'
import { installWay } from './installPrompt'
import { SPONSOR } from './repo'

const ASKED_KEY = 'openstand:support-asked'
const INSTALL_ASKED_KEY = 'openstand:install-asked'

function isDue(): boolean {
  try {
    if (localStorage.getItem(ASKED_KEY) !== null) return false
    // One thing at a time: where the home screen is still to be mentioned, that comes first
    const way = installWay()
    if (localStorage.getItem(INSTALL_ASKED_KEY) === null && way !== 'none' && way !== 'inApp' && window.matchMedia('(pointer: coarse)').matches) return false
  } catch {
    return false // it couldn't be remembered, and we would ask on every visit
  }
  return !atOldHome() && daysPlayed(loadPracticeLog()) >= 3
}

// Says once, to someone who has played on a few days, that the app can be supported. Never while the band plays.
export function SupportBanner({ busy }: { busy: boolean }) {
  const t = useT()
  const [due, setDue] = useState(isDue) // looked at when the app opens only
  const updating = useSyncExternalStore(onUpdateReady, isUpdateReady)
  const shown = due && !busy && !updating
  useEffect(() => {
    if (!shown) return
    try {
      localStorage.setItem(ASKED_KEY, 'yes')
    } catch {
      // storage is full: it may come up once more
    }
  }, [shown])
  if (due && busy) setDue(false) // once something else is going on, it does not come back
  if (!shown) return null
  return (
    <div className="update-banner install-banner" role="status">
      <span>{t('support.banner')}</span>
      <a className="update-banner-action" href={SPONSOR} target="_blank" rel="noopener" onClick={() => setDue(false)}>
        {t('settings.supportButton')}
      </a>
      <button type="button" className="update-banner-later" aria-label={t('common.close')} onClick={() => setDue(false)}>
        ×
      </button>
    </div>
  )
}
