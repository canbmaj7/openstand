import { expect, test as setup } from '@playwright/test'
import { EXAMPLES } from '../tests/examples'
import { WITH_EXAMPLES } from './storage'

// The app itself has no example tunes. This puts the ones from tests/ in the browser's storage, with
// Jazz Blues as the tune last opened, and every test starts from a copy of that storage.
setup('put the example tunes in the browser', async ({ page }) => {
  await page.route('**/library/tunes.txt*', (route) => route.fulfill({ body: '' }))
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
  // The title is there a moment before the storage is
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).length)).toBeGreaterThan(0)
  await page.evaluate(async (tunes) => {
    localStorage.clear()
    localStorage.setItem('openstand:last-tune', tunes[0].id)
    localStorage.setItem('openstand:welcomed', 'yes')
    const [{ name }] = await indexedDB.databases()
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open(name!)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const write = open.result.transaction('tunes', 'readwrite')
        for (const tune of tunes) write.objectStore('tunes').put(tune)
        write.oncomplete = () => resolve()
        write.onerror = () => reject(write.error)
      }
    })
  }, EXAMPLES)
  await page.reload()
  await expect(page.locator('.sheet-title')).toHaveText('Jazz Blues')
  await page.context().storageState({ path: WITH_EXAMPLES, indexedDB: true })
})
