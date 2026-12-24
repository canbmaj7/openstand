import { expect, test, type Page } from './fixtures'

const link = (title: string) => `irealbook://${encodeURIComponent(`${title}=Doe Jane=Medium Swing=C=n=T44*A[C^7 |A-7 |D-7 |G7 Z`)}`

const forum = async (page: Page, answer: { status?: number; links?: string[] }) => {
  await page.route('**/library/forum.json', (route) => route.fulfill({ json: [[11, 'Zebra Walk - Jane Doe'], [12, 'Zebra Walk - Jane Doe (Request)'], [13, 'Another One']] }))
  await page.route('**/api/forum?thread=11', (route) => route.fulfill({ status: answer.status ?? 200, json: { links: answer.links ?? [] } }))
  await page.goto('/')
  await page.getByRole('searchbox').first().fill('zebra walk')
  const list = page.getByRole('region', { name: 'On the iReal Pro forum' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  return list
}

test('a tune the library lacks is opened from the forum', async ({ page }) => {
  const list = await forum(page, { links: [link('Zebra Walk')] })
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/forum.png` })
  await list.getByRole('button', { name: 'Zebra Walk - Jane Doe', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Zebra Walk chord chart' })).toBeVisible()
})

test('from a thread with several charts the player chooses', async ({ page }) => {
  const list = await forum(page, { links: [link('Zebra Walk'), link('Zebra Run')] })
  await list.getByRole('button', { name: 'Zebra Walk - Jane Doe', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import' })
  await expect(dialog.getByRole('checkbox')).toHaveCount(2)
  await dialog.getByRole('checkbox').first().uncheck()
  await dialog.locator('button[type=submit]').click()
  await expect(page.getByRole('article', { name: 'Zebra Run chord chart' })).toBeAttached()
})

test('a thread without a chart, or a forum that does not answer, is said and can be opened', async ({ page }) => {
  const list = await forum(page, { links: [] })
  await list.getByRole('button', { name: 'Zebra Walk - Jane Doe', exact: true }).click()
  await expect(list.getByRole('status')).toContainText('No chart in this thread.')
  await expect(list.getByRole('link', { name: 'Open the thread' })).toHaveAttribute('href', 'https://forums.irealpro.com/threads/11/')
  await page.route('**/api/forum?thread=11', (route) => route.fulfill({ status: 502, json: {} }))
  await list.getByRole('button', { name: 'Zebra Walk - Jane Doe', exact: true }).click()
  await expect(list.getByRole('status')).toContainText('The forum did not answer.')
})
