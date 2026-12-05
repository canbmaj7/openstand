import { expect, test, type Page } from '@playwright/test'

async function useNextSubstitutionSeed(page: Page, seed: number) {
  await page.evaluate((nextSeed) => {
    const random = Math.random
    let first = true
    Math.random = () => {
      if (!first) return random()
      first = false
      return (nextSeed + 0.5) / 0x7fffffff
    }
  }, seed)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('chord substitutions render above the chord, enable in Practice, and play cleanly', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  // A tune without substitutions disables the control and explains how to add one
  await page.getByText('Bossa Workout', { exact: true }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Bossa Workout/)
  const subsSwitch = page.getByRole('switch', { name: 'Substitutions' })
  await expect(subsSwitch).toBeDisabled()
  await expect(page.getByText('Add one in the editor: C7(Gb7)')).toBeVisible()

  // Select the example tune with substitutions from the Library
  await page.getByText('Jazz Blues', { exact: true }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Jazz Blues/)

  const alt = page.locator('.chord-alt').first()
  await expect(alt).toBeVisible()
  const subChord = page.locator('.chord', { has: alt }).first()
  await expect(subChord).toHaveAccessibleName(/, or /)

  // Alt chord text is smaller than the main chord
  const sizes = await subChord.evaluate((el) => {
    const mainEl = el.querySelector('.chord-main')
    const altEl = el.querySelector('.chord-alt')
    if (!mainEl || !altEl) return null
    return {
      main: parseFloat(getComputedStyle(mainEl).fontSize),
      alt: parseFloat(getComputedStyle(altEl).fontSize),
    }
  })
  expect(sizes).not.toBeNull()
  expect(sizes!.alt).toBeLessThan(sizes!.main)

  // Enable Substitutions = Every other chorus in the play panel
  await expect(subsSwitch).toBeEnabled()
  await expect(subsSwitch).toHaveAttribute('aria-checked', 'false')
  await subsSwitch.click()
  await expect(subsSwitch).toHaveAttribute('aria-checked', 'true')
  const subsPattern = page.getByLabel('Substitution pattern')
  await expect(subsPattern).toHaveValue('alternate')
  await expect(page.locator('.chord-sub-active')).toHaveCount(0)

  // Preference persists across reload
  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Jazz Blues/)
  await expect(page.getByRole('switch', { name: 'Substitutions' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByLabel('Substitution pattern')).toHaveValue('alternate')

  // Random choices for the upcoming chorus are known before their chords play.
  await subsPattern.selectOption('random')
  await useNextSubstitutionSeed(page, 0)

  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  const previewed = page.locator('.chord-sub-active')
  await expect(previewed).toHaveCount(3)
  await expect(page.locator('[data-measure="7"] .chord-sub-active')).toHaveCount(1)
  const previewOpacity = await previewed.first().evaluate((el) => ({
    main: getComputedStyle(el.querySelector('.chord-main')!).opacity,
    alt: getComputedStyle(el.querySelector('.chord-alt')!).opacity,
  }))
  expect(previewOpacity).toEqual({ main: '0.35', alt: '1' })

  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
  await expect(page.locator('.chord-sub-active')).toHaveCount(0)

  // A new playback gets a fresh random pattern.
  await useNextSubstitutionSeed(page, 4)
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(previewed).toHaveCount(2)
  await expect(page.locator('[data-measure="11"] .chord-sub-active')).toHaveCount(0)
  await page.getByRole('button', { name: 'Stop' }).click()

  expect(errors).toEqual([])
})
