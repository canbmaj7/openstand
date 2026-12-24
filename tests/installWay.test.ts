import { expect, test } from 'vitest'
import { homeScreenWay } from '../src/ui/installPrompt'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'

test('each browser gets its own way to the Home Screen', () => {
  expect(homeScreenWay(`${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, 5)).toBe('safari')
  expect(homeScreenWay(`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5)).toBe('safariMore')
  expect(homeScreenWay('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', 5)).toBe('safari')
  expect(homeScreenWay('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', 0)).toBe('none')
  expect(homeScreenWay(`${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`, 5)).toBe('iosBrowser')
  expect(homeScreenWay(`${IPHONE} Mobile/15E148 Instagram 390.0`, 5)).toBe('inApp')
  expect(homeScreenWay('Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 5)).toBe('androidMenu')
  expect(homeScreenWay('Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 Version/4.0 Chrome/140.0 Mobile Safari/537.36', 5)).toBe('inApp')
})
