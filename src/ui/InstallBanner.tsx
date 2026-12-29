import { useState, useSyncExternalStore } from 'react'
import { isUpdateReady, onUpdateReady } from '../appUpdates'
import { atOldHome } from '../home/move'
import { useT } from '../i18n'
import { cameBack, loadPracticeLog } from '../library/practiceLog'
import { INSTALL_HINT, install, installWay, subscribeInstall } from './installPrompt'

const ASKED_KEY = 'openstand:install-asked'

function isDue(): boolean {
  try {
    if (localStorage.getItem(ASKED_KEY) !== null) return false
  } catch {
    return false // the answer couldn't be kept, and we would ask on every visit
  }
  return !atOldHome() && window.matchMedia('(pointer: coarse)').matches && cameBack(loadPracticeLog())
}

// Says once, on a phone or tablet, that the app can be on the home screen. After that it is in the settings only.
export function InstallBanner() {
  const t = useT()
  const [due, setDue] = useState(isDue) // looked at when the app opens, so it never comes up while playing
  const way = useSyncExternalStore(subscribeInstall, installWay)
  const updating = useSyncExternalStore(onUpdateReady, isUpdateReady)
  if (!due || updating || way === 'none' || way === 'inApp') return null
  const answer = () => {
    localStorage.setItem(ASKED_KEY, 'yes')
    setDue(false)
  }
  return (
    <div className="update-banner install-banner" role="status">
      <span>
        <strong>{t('settings.install')}</strong>
        {t(INSTALL_HINT[way])}
      </span>
      {way === 'prompt' && (
        <button
          type="button"
          onClick={() => {
            answer()
            void install()
          }}
        >
          {t('settings.installAction')}
        </button>
      )}
      <button type="button" className="update-banner-later" aria-label={t('common.close')} onClick={answer}>
        ×
      </button>
    </div>
  )
}
