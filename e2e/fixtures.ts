import { test as base, type Locator, type Page } from '@playwright/test'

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
    await page.route('**/library/tunes.txt*', (route) => route.fulfill({ body: '' }))
    await provide(page)
  },
})

type SettingsSection = 'Appearance' | 'Chart' | 'Playback' | 'Sounds' | 'Library and language' | 'Foot controller' | 'About'

/** Opens the settings at a section; a phone has them all in one column. */
export async function openSettings(page: Page, section: SettingsSection): Promise<Locator> {
  await page.getByRole('button', { name: 'Settings' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await dialog.waitFor()
  await showSettings(dialog, section)
  return dialog
}

export async function showSettings(dialog: Locator, section: SettingsSection): Promise<void> {
  const name = dialog.locator('.settings-nav').getByRole('button', { name: section, exact: true })
  if (await name.isVisible()) await name.click()
}

/** Opens what the editor keeps under More, and puts the cursor in the field of the selected bar. */
export async function writeBarByBar(page: Page): Promise<void> {
  const more = page.locator('.editor-more')
  await more.waitFor()
  if ((await more.getAttribute('open')) === null) await more.locator('summary').first().click()
  await page.locator('[data-editor-chord-input]').focus()
}
