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

test('chooses a microphone and checks whether it hears the band', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })
  await page.getByRole('switch', { name: 'Record yourself' }).click()

  const microphone = page.getByRole('combobox', { name: 'Microphone' })
  const chosen = microphone.locator('option:checked')
  await microphone.selectOption({ label: 'Fake Audio Input 2' })
  await expect(chosen).toHaveText('Fake Audio Input 2')

  // The fake microphone beeps by itself and never hears the page
  const headphones = page.getByRole('switch', { name: 'I am on headphones' })
  await expect(headphones).not.toBeChecked()
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText('Listening, keep quiet')).toBeVisible()
  await expect(page.getByText('doesn’t hear the band')).toBeVisible()
  await expect(headphones).toBeChecked()

  // The choice is remembered, though this browser gives the microphones new ids
  await page.reload()
  await page.getByRole('switch', { name: 'Record yourself' }).click()
  await expect(chosen).toHaveText('Fake Audio Input 2')
})

test('a microphone that hears the speaker turns the headphones switch off', async ({ page }) => {
  // A room: what the page plays as a tone comes back quietly through the microphone
  await page.addInitScript(() => {
    let room: { ctx: AudioContext; mic: MediaStreamAudioDestinationNode } | null = null
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      room = { ctx, mic: new MediaStreamAudioDestinationNode(ctx) }
      return room.mic.stream
    }
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      start.call(this, when)
      if (!room) return
      const echo = new OscillatorNode(room.ctx, { frequency: this.frequency.value })
      echo.connect(new GainNode(room.ctx, { gain: 0.005 })).connect(room.mic)
      start.call(echo, room.ctx.currentTime + 0.2)
      echo.stop(room.ctx.currentTime + 1.8)
    }
    localStorage.setItem('openstand:headphones', 'on')
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })
  await page.getByRole('switch', { name: 'Record yourself' }).click()
  const headphones = page.getByRole('switch', { name: 'I am on headphones' })
  await expect(headphones).toBeChecked()
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText('The microphone hears the band')).toBeVisible()
  await expect(headphones).not.toBeChecked()
})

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
