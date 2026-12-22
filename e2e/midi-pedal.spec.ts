import { expect, test } from './fixtures'

test('a MIDI pedal is assigned by pressing it, then starts the band', async ({ page }) => {
  await page.addInitScript(() => {
    const input = { id: 'p', name: 'Test Pedal', state: 'connected', onmidimessage: null as null | ((e: { data: Uint8Array }) => void) }
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: () => Promise.resolve({ inputs: new Map([['p', input]]), onstatechange: null }) })
    Object.assign(window, {
      stomp: () => {
        input.onmidimessage?.({ data: new Uint8Array([0xb0, 64, 127]) })
        input.onmidimessage?.({ data: new Uint8Array([0xb0, 64, 0]) })
      },
    })
  })
  const stomp = () => page.evaluate(() => (window as unknown as { stomp: () => void }).stomp())
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'MIDI pedal' }).click()
  await expect(page.getByText('Test Pedal')).toBeVisible()

  const assign = page.getByRole('button', { name: 'Assign a pedal: Play / stop' })
  await assign.click()
  await expect(assign).toHaveText('Press the pedal…')
  await stomp()
  await expect(assign).toHaveText('CC 64')
  await page.keyboard.press('Escape')

  const play = page.getByRole('button', { name: 'Play', exact: true }).first()
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await stomp()
  await expect(page.getByRole('button', { name: 'Stop', exact: true }).first()).toBeEnabled()
  await expect(page.locator('.current-bar, [data-current="true"], .bar-now').or(page.getByText(/Bar \d|Count/i)).first()).toBeVisible()
})
