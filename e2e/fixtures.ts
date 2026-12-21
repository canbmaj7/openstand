import { test as base } from '@playwright/test'

export * from '@playwright/test'

// Most tests look for buttons and tunes by name. The tune library adds thousands of names ("Stop",
// "Play" and "Country" among them), so only its own tests load it.
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.route('**/library/tunes.txt', (route) => route.fulfill({ body: '' }))
    await provide(page)
  },
})
