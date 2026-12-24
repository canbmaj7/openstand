import { defineConfig, devices } from '@playwright/test'
import { NEW_HOME, WITH_EXAMPLES } from './e2e/storage'

// Browser tests: the built app, served the way it is deployed, in a clean Chromium.
// Run with `npm run test:e2e` (builds first). Unit tests stay in tests/ and run with `npm test`.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // The service worker would serve a cached build between runs
    serviceWorkers: 'block',
    permissions: ['clipboard-read', 'clipboard-write'],
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'examples', testMatch: /examples\.setup\.ts/ },
    {
      name: 'chromium',
      dependencies: ['examples'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, storageState: WITH_EXAMPLES },
    },
    // Optional: `npm run test:e2e:firefox` (needs `npx playwright install firefox`); not run in CI
    ...(process.env.PW_FIREFOX
      ? [{ name: 'firefox', dependencies: ['examples'], use: { storageState: WITH_EXAMPLES, ...devices['Desktop Firefox'], viewport: { width: 1280, height: 860 }, permissions: [] } }]
      : []),
  ],
  webServer: {
    command: 'npx vite build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    env: { VITE_NEW_HOME: NEW_HOME },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
