import { afterEach, beforeEach, expect, test } from 'vitest'
import { freeName, loadMyStyles, mergeMyStyles, MY_STYLES_KEY, myStyleId, sameStyle, storeMyStyles, withMyStyle, withoutMyStyle } from '../src/library/myStyles'
import { getStyle } from '../src/styles'
import { labFromStyle, normalizeLab } from '../src/styles/lab'

const lab = (name: string, id?: string) => ({ ...labFromStyle(getStyle('samba')), name, ...(id ? { id } : {}) })
const before = globalThis.localStorage
let full = false

beforeEach(() => {
  full = false
  const kept = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw new Error('full')
        kept.set(k, v)
      },
    },
  })
})
afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: before })
})

test('two styles of one name, or in letters other than Latin ones, stay two', () => {
  let styles = withMyStyle([], lab('Swing', 'my:one'))
  styles = withMyStyle(styles, lab('Swing', 'my:two'))
  styles = withMyStyle(styles, lab('Моя босса', 'my:three'))
  styles = withMyStyle(styles, lab('私のスイング', 'my:four'))
  expect(storeMyStyles(styles)).toBe(true)
  expect(loadMyStyles().map(myStyleId).sort()).toEqual(['my:four', 'my:one', 'my:three', 'my:two'])
})

test('a new name keeps the style the same one', () => {
  const styles = withMyStyle(withMyStyle([], lab('Swing', 'my:one')), lab('Slinky', 'my:one'))
  expect(styles.map((s) => s.name)).toEqual(['Slinky'])
  expect(withoutMyStyle(styles, 'my:one')).toEqual([])
})

test('styles from before keep the id the tunes know them by', () => {
  localStorage.setItem(MY_STYLES_KEY, JSON.stringify([lab('My Bossa Nova')]))
  const [saved] = loadMyStyles()
  expect(saved.id).toBe('my:my-bossa-nova')
  // Also under another name
  storeMyStyles(withMyStyle([saved], { ...saved, name: 'Rainy bossa' }))
  expect(loadMyStyles()).toMatchObject([{ id: 'my:my-bossa-nova', name: 'Rainy bossa' }])
})

test('a name that is taken gets a number', () => {
  const styles = [lab('My Samba'), lab('My Samba 2')]
  expect(freeName('My Samba', styles)).toBe('My Samba 3')
  expect(freeName('My Samba 2', styles)).toBe('My Samba 3')
  expect(freeName('Other', styles)).toBe('Other')
})

test('the same style is known again whatever its id', () => {
  const styles = [lab('A', 'my:one'), lab('B', 'my:two')]
  expect(sameStyle(styles, lab('B'))?.id).toBe('my:two')
  expect(sameStyle(styles, { ...lab('B'), swing: 0.6 })).toBeUndefined()
})

test('a backup adds what is missing and says when the browser is full', () => {
  storeMyStyles([lab('A', 'my:one')])
  expect(mergeMyStyles([lab('A changed since', 'my:one'), lab('B', 'my:two')])).toMatchObject({ added: 1, skipped: 1 })
  expect(loadMyStyles().map((s) => s.name)).toEqual(['A', 'B'])
  full = true
  expect(storeMyStyles([])).toBe(false)
})

test('an id from outside is only taken when it is one', () => {
  expect(normalizeLab({ ...lab('A'), id: 'my:abc-1' })?.id).toBe('my:abc-1')
  expect(normalizeLab({ ...lab('A'), id: '"><script>' })?.id).toBeUndefined()
})
