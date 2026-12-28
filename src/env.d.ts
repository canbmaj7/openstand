/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Where error reports go (Sentry). Unset in development and in copies of the app: nothing is sent.
  readonly VITE_SENTRY_DSN?: string
  // The official site's new address, once it moves (src/home). Unset: nothing moves.
  readonly VITE_NEW_HOME?: string
}

// Set from package.json at build time
declare const __LIBRARY_VERSION__: string
declare const __APP_VERSION__: string
declare const __APP_DATE__: string
// A fingerprint of each file in public/soundfonts, set at build time
declare const __SOUNDBANK_VERSIONS__: Record<string, string>
