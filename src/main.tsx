import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/ibm-plex-sans'
import '@fontsource/ibm-plex-mono/500.css'
import './index.css'
import App from './App.tsx'
import { startAppUpdates } from './appUpdates'
import { preloadDrums } from './audio/soundBank'
import { startErrorReports } from './errorReports'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { startInstallPrompt } from './ui/installPrompt'
import { applyTheme, loadAccent, loadTheme } from './ui/themeSetting'
import { UpdateBanner } from './ui/UpdateBanner'

preloadDrums()
applyTheme(loadTheme(), loadAccent())
startErrorReports()
startAppUpdates()
startInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <UpdateBanner />
    {/* Visitor counts for the official site only: no cookies, and the address is cut before ? and #,
        so shared charts are never sent. Copies hosted elsewhere load nothing. */}
    {location.hostname === 'openstand-eta.vercel.app' && (
      <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />
    )}
  </StrictMode>,
)
