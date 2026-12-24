import { useSyncExternalStore } from 'react'
import { useT } from '../i18n'
import { install, installWay, subscribeInstall, type InstallWay } from './installPrompt'

const HINT = {
  prompt: 'settings.installHint',
  safari: 'settings.installIos',
  safariMore: 'settings.installIosMore',
  iosBrowser: 'settings.installIosBrowser',
  androidMenu: 'settings.installAndroid',
  inApp: 'settings.installInApp',
} as const satisfies Record<Exclude<InstallWay, 'none'>, string>

/** Puts the app on the home screen; nothing where it already is, or can't be. */
export function InstallRow() {
  const t = useT()
  const way = useSyncExternalStore(subscribeInstall, installWay)
  if (way === 'none') return null
  return (
    <div className="settings-row">
      <div className="settings-row-text">
        <div className="settings-row-label">{t('settings.install')}</div>
        <div className="settings-row-hint">{t(HINT[way])}</div>
      </div>
      {way === 'prompt' && (
        <button type="button" className="settings-action" onClick={() => void install()}>
          {t('settings.installAction')}
        </button>
      )}
    </div>
  )
}
