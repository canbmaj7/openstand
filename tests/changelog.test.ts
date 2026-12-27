import { expect, test } from 'vitest'
import text from '../CHANGELOG.md?raw'
import { firstChanges, parseChangelog } from '../src/ui/changelog'

test('days, releases and their entries', () => {
  const days = parseChangelog(
    '# Changelog\n\nAbout.\n\n## Unreleased\n\n### 2026-12-27\n\n#### Added\n- One.\n- Two\n  goes on.\n\n#### Fixed\n- Three.\n\n## 0.2.0 — 2026-11-24\n\n### 2026-11-24\n\n- Four.\n',
  )
  expect(days).toEqual([
    { version: null, date: '2026-12-27', groups: [{ kind: 'Added', items: ['One.', 'Two goes on.'] }, { kind: 'Fixed', items: ['Three.'] }] },
    { version: '0.2.0', date: '2026-11-24', groups: [{ kind: null, items: ['Four.'] }] },
  ])
  expect(firstChanges(days[0].groups, 2)).toEqual([{ kind: 'Added', items: ['One.', 'Two goes on.'] }])
})

test('every entry of our own changelog has a day', () => {
  const days = parseChangelog(text)
  expect(days.every((d) => d.date)).toBe(true)
  expect(days.flatMap((d) => d.groups.flatMap((g) => g.items))).toHaveLength(text.split('\n').filter((l) => l.startsWith('- ')).length)
})
