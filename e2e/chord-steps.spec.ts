import { expect, test } from './fixtures'

test('the chords of a tune are walked step by step', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  const scope = page.getByRole('button', { name: 'Step by step' })
  if (!(await scope.isVisible())) await page.getByRole('button', { name: /^Chords/ }).first().click()
  await scope.click()
  const steps = page.locator('.chords-steps')
  const names = steps.locator('.chords-step-name')
  const next = await names.nth(1).textContent()
  await steps.getByRole('button', { name: 'Next' }).click()
  await expect(names.first()).toHaveText(next!)
  await steps.getByLabel('Let me find it first').check()
  await expect(steps.locator('svg')).toHaveCount(0)
  await steps.getByRole('button', { name: 'Show it' }).first().click()
  await expect(steps.locator('svg.chords-guitar')).toHaveCount(1)
  await expect(steps.locator('svg.chords-piano')).toHaveCount(1)
})
