import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

type Buttons = Record<string, (() => void) | null>

const press = (page: Page, button: string) => page.evaluate((name) => (window as unknown as { buttons: Buttons }).buttons[name]?.(), button)
const shown = (page: Page) => page.evaluate(() => [navigator.mediaSession.playbackState, navigator.mediaSession.metadata?.title ?? null])

test('the lock screen names the tune, and its buttons play, pause and stop', async ({ page }) => {
  await page.addInitScript(() => {
    const buttons: Buttons = {}
    Object.assign(window, { buttons })
    const real = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession)
    navigator.mediaSession.setActionHandler = (name: MediaSessionAction, run: MediaSessionActionHandler | null) => {
      buttons[name] = run as (() => void) | null
      real(name, run)
    }
  })
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  expect(await shown(page)).toEqual(['none', null])
  const title = (await page.locator('[aria-label$="chord chart"]').first().getAttribute('aria-label'))!.replace(/ chord chart$/, '')

  await page.getByRole('button', { name: 'Play', exact: true }).first().click()
  await expect.poll(() => shown(page), { timeout: 30_000 }).toEqual(['playing', title])
  await press(page, 'pause')
  await expect.poll(() => shown(page)).toEqual(['paused', title])
  await press(page, 'play')
  await expect.poll(() => shown(page)).toEqual(['playing', title])
  await press(page, 'stop')
  // The controls stay a moment for the next tune of a setlist, then go
  await expect.poll(() => shown(page)).toEqual(['none', null])
  expect(await page.evaluate(() => (window as unknown as { buttons: Buttons }).buttons.nexttrack ?? null)).toBeNull()
})
