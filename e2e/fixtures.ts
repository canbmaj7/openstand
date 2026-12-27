import { test as base } from '@playwright/test'

export * from '@playwright/test'

// Most tests are about the tune on the stand, so they begin there, as after a reload, and not on the
// start page (start-page.spec.ts is about that)
export const testWithLibrary = base.extend({
  page: async ({ page }, provide) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('openstand:place')) sessionStorage.setItem('openstand:place', 'tune')
    })
    await provide(page)
  },
})

// Most tests look for buttons and tunes by name. The tune library adds thousands of names ("Stop",
// "Play" and "Country" among them), so only its own tests load it.
export const test = testWithLibrary.extend({
  page: async ({ page }, provide) => {
    await page.route('**/library/tunes.txt', (route) => route.fulfill({ body: '' }))
    await provide(page)
  },
})
