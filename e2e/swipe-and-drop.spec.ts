import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const chart = (page: Page) => page.locator('[aria-label$="chord chart"]').first()
const middle = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-measure="6"]')).toBeVisible()
})

test('a swipe opens the next tune of the list, and back', async ({ page }) => {
  const rows = page.locator('.library-list .tune')
  const [first, second] = [await rows.nth(0).locator('.tune-title').textContent(), await rows.nth(1).locator('.tune-title').textContent()]
  await rows.nth(0).click()
  await expect(chart(page)).toHaveAttribute('aria-label', `${first} chord chart`)
  const cdp = await page.context().newCDPSession(page)
  const from = await middle(page, '[data-measure="1"]')
  const swipe = async (dx: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
    for (const part of [0.3, 0.6, 1]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + dx * part, y: from.y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await swipe(-140)
  await expect(chart(page)).toHaveAttribute('aria-label', `${second} chord chart`)
  await expect(page.locator('.bar-in-range')).toHaveCount(0)
  // Back at once, while the chart is still sliding in
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      return animate.call(this, frames, { ...(options as KeyframeAnimationOptions), duration: 5000 })
    }
  })
  await swipe(140)
  await expect(chart(page)).toHaveAttribute('aria-label', `${first} chord chart`)
  await swipe(-140)
  await expect(chart(page)).toHaveAttribute('aria-label', `${second} chord chart`)
  await swipe(140)
  await expect(chart(page)).toHaveAttribute('aria-label', `${first} chord chart`)
  await swipe(140) // nothing before the first one
  await expect(chart(page)).toHaveAttribute('aria-label', `${first} chord chart`)
})

test('the ends of a loop are dragged, with a mouse and a finger', async ({ page }) => {
  const [a, b, c, d] = await Promise.all([1, 2, 5, 0].map((n) => middle(page, `[data-measure="${n}"]`)))
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('.bar-in-range')).toHaveCount(2)

  const end = await middle(page, '.loop-edge-end')
  await page.mouse.move(end.x, end.y)
  await page.mouse.down()
  await page.mouse.move(c.x, c.y, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByText('Bars 2–6').first()).toBeVisible()

  const start = await middle(page, '.loop-edge-start')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [d] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByText('Bars 1–6').first()).toBeVisible()
})

test('files dropped on the page are imported together', async ({ page }) => {
  await page.evaluate(() => {
    const data = new DataTransfer()
    for (const name of ['Dropped One', 'Dropped Two']) data.items.add(new File([`{title: ${name}}\n{key: C}\n[C]la [G7]la\n`], `${name}.cho`))
    data.items.add(new File(['nothing to see'], 'empty.txt'))
    window.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }))
  })
  await expect(page.locator('.file-drop')).toBeVisible()
  await page.evaluate(() => {
    const data = new DataTransfer()
    for (const name of ['Dropped One', 'Dropped Two']) data.items.add(new File([`{title: ${name}}\n{key: C}\n[C]la [G7]la\n`], `${name}.cho`))
    data.items.add(new File(['nothing to see'], 'empty.txt'))
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }))
  })
  await expect(page.getByRole('dialog')).toContainText('Added 2 tunes.')
  await expect(page.getByRole('dialog')).toContainText('empty.txt')
  await expect(page.locator('.file-drop')).toHaveCount(0)
})

test('a scale shows its chords, and one opens in the helper', async ({ page }) => {
  await page.locator('[data-measure="0"] .chord').first().click()
  await page.getByRole('button', { name: 'Chords from a scale' }).first().click()
  await page.getByLabel('First note of the scale').first().selectOption({ label: 'F' })
  await page.locator('.scale-chords select').nth(1).selectOption('ionian')
  await page.locator('.scale-chords-list').first().getByRole('button', { name: 'G-7', exact: true }).click()
  await expect(page.locator('.chords-name').first()).toHaveText('G-7')
})

test('setlists are put in order, and a search names them', async ({ page }) => {
  for (const name of ['Early', 'Late']) {
    await page.getByRole('button', { name: 'New setlist' }).click()
    await page.getByLabel('Setlist name').fill(name)
    await page.getByRole('button', { name: 'Create' }).click()
  }
  const lists = page.locator('.library-menu .menu-item[draggable=true] .menu-label')
  await expect(lists).toHaveText(['Late', 'Early'])
  await page.locator('.library-menu').getByRole('button', { name: /Early/ }).press('Alt+ArrowUp')
  await expect(lists).toHaveText(['Early', 'Late'])
  await page.reload()
  await expect(lists).toHaveText(['Early', 'Late'])

  await page.locator('.menu-item', { hasText: 'All tunes' }).click()
  await page.locator('.library-list .tune').first().click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Early/ }).click()
  const title = (await page.locator('.library-list .tune-title').first().textContent())!
  await page.locator('.topbar-search input').fill(title)
  await expect(page.locator('.library-list .tune-in-setlist').first()).toHaveText('Early')
})

test('the count-in is shown large, and a waiting speaker holds the band back', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('openstand:wake-delay', '1500'))
  await page.reload()
  const play = page.getByRole('button', { name: 'Play', exact: true }).first()
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await page.waitForTimeout(700)
  await expect(page.locator('.count-in-big span')).toHaveCount(0)
  await expect(page.locator('.count-in-big span')).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('[data-measure="0"] .bar-highlight')).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.count-in-big span')).toHaveCount(0)
})

test('the band pauses when the phone stops the sound', async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as unknown as { silence: HTMLMediaElement }).silence = this
      return play.call(this)
    }
  })
  await page.reload()
  const play = page.getByRole('button', { name: 'Play', exact: true }).first()
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await expect(page.locator('.bar-highlight')).toBeVisible({ timeout: 20_000 })
  await page.evaluate(() => (window as unknown as { silence: HTMLMediaElement }).silence.pause())
  await expect(page.getByText('Paused').first()).toBeVisible()
})
