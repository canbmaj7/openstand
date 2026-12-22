import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from './fixtures'

test.skip(({ browserName }) => browserName !== 'chromium', 'needs the fake microphone of Chromium')
test.use({ launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }, permissions: ['microphone'] })

/** Length and loudness of an audio file, decoded by the browser. */
async function decode(page: Page, path: string) {
  const bytes = [...(await readFile(path))]
  return page.evaluate(async (data) => {
    const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(new Uint8Array(data).buffer)
    const samples = audio.getChannelData(0)
    return { seconds: audio.duration, rms: Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length) }
  }, bytes)
}

test('records a take with the band, keeps it with the tune, saves and deletes it', async ({ page }) => {
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Play', exact: true }).first()
  await expect(play).toBeEnabled({ timeout: 30_000 })

  await page.getByRole('switch', { name: 'Record yourself' }).click()
  await page.getByRole('switch', { name: 'I am on headphones' }).click()
  await expect(page.getByText('Press Play: you and the band')).toBeVisible()
  await play.click()
  await expect(page.getByText('Recording', { exact: true })).toBeVisible()
  await page.waitForTimeout(5000)
  await page.getByRole('button', { name: 'Stop', exact: true }).first().click()

  const takes = page.getByRole('list', { name: 'Your recordings' })
  await expect(takes.getByRole('listitem')).toHaveCount(1)
  const [download] = await Promise.all([page.waitForEvent('download'), takes.getByRole('button', { name: 'Save' }).click()])
  expect(download.suggestedFilename()).toMatch(/^Jazz Blues \d{4}-\d{2}-\d{2}\.(m4a|webm)$/)
  const audio = await decode(page, (await download.path())!)
  expect(audio.seconds).toBeGreaterThan(4)
  expect(audio.rms).toBeGreaterThan(0.005)

  // Still there after a reload, and not with another tune
  await page.reload()
  await expect(takes.getByRole('listitem')).toHaveCount(1)
  await page.locator('.tune').nth(3).click()
  await expect(takes).toHaveCount(0)
  await page.locator('.tune', { hasText: 'Jazz Blues' }).first().click()

  await takes.getByRole('button', { name: /^Listen/ }).click()
  await expect(takes.locator('audio')).toBeVisible()
  // Mixed again: the band louder and the player earlier, kept after a reload and saved as heard
  const src = await takes.locator('audio').getAttribute('src')
  await takes.getByLabel('Balance').fill('-6')
  await takes.getByLabel('Your timing').fill('40')
  await expect(takes.getByText('band +6 dB')).toBeVisible()
  await expect(takes.getByText('40 ms earlier')).toBeVisible()
  await expect(takes.locator('audio')).not.toHaveAttribute('src', src!)
  const [mixed] = await Promise.all([page.waitForEvent('download'), takes.getByRole('button', { name: 'Save' }).click()])
  expect(mixed.suggestedFilename()).toMatch(/\.wav$/)
  const again = await decode(page, (await mixed.path())!)
  expect(again.seconds).toBeGreaterThan(4)
  expect(again.rms).toBeGreaterThan(0.005)
  await page.reload()
  await takes.getByRole('button', { name: /^Listen/ }).click()
  await expect(takes.getByLabel('Balance')).toHaveValue('-6')

  await takes.getByRole('button', { name: 'Delete' }).click()
  await takes.getByRole('button', { name: 'Delete it?' }).click()
  await expect(takes).toHaveCount(0)
})
