import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans'
import '@fontsource/noto-sans-mono/500.css'
import './index.css'
import App from './App.tsx'
import './ui/buttons.css'
import { startAppUpdates } from './appUpdates'
import { startErrorReports } from './errorReports'
import { isOfficial } from './home/address'
import { atOldHome, forward, isMovingIn } from './home/move'
import { DEFAULT_LANG, hasChosenLang, loadLang, loadStrings, setLang } from './i18n'
import { browserLang } from './library/firstVisit'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { HomeBanner } from './ui/HomeBanner'
import { InstallBanner } from './ui/InstallBanner'
import { startInstallPrompt } from './ui/installPrompt'
import { MovingIn } from './ui/MovingIn'
import { applyTheme, loadAccent, loadTheme } from './ui/themeSetting'
import { UpdateBanner } from './ui/UpdateBanner'
import { WaitingFile } from './ui/WaitingFile'

applyTheme(loadTheme(), loadAccent())
startErrorReports()

const root = createRoot(document.getElementById('root')!)

function openApp() {
  startAppUpdates()
  startInstallPrompt()
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
      <HomeBanner />
      <UpdateBanner />
      <InstallBanner />
      <WaitingFile />
      {/* Visitor counts for the official site only: no cookies, and the address is cut before ? and #,
          so shared charts are never sent. Copies hosted elsewhere load nothing. */}
      {isOfficial(location.origin) && <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />}
    </StrictMode>,
  )
}

// In the player's language from the first picture on. A first visit has none yet: that of the browser is made ready.
async function prepareLanguage() {
  if (hasChosenLang()) await setLang(loadLang())
  else await loadStrings(browserLang(navigator.languages) ?? DEFAULT_LANG).catch(() => {})
}

void prepareLanguage().then(() => {
  if (isMovingIn()) root.render(<MovingIn />)
  else if (atOldHome()) void forward().then((left) => left || openApp())
  else openApp()
})
