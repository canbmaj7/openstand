import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import pkg from '../package.json'
import { firstChanges, inLanguage, parseChangelog } from '../src/ui/changelog'

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const english = parseChangelog(read('CHANGELOG.md'))

test('versions and their entries', () => {
  const releases = parseChangelog('# Changelog\n\nAbout.\n\n## 0.2.0 — 2026-11-24\n\n### Added\n- One.\n- Two\n  goes on.\n\n### Fixed\n- Three.\n\n## 0.1.0 — 2026-11-01\n\nFirst.\n\n- Four.\n')
  expect(releases).toEqual([
    { version: '0.2.0', date: '2026-11-24', lang: 'en', groups: [{ kind: 'Added', items: ['One.', 'Two goes on.'] }, { kind: 'Fixed', items: ['Three.'] }] },
    { version: '0.1.0', date: '2026-11-01', lang: 'en', groups: [{ kind: null, items: ['Four.'] }] },
  ])
  expect(firstChanges(releases[0].groups, 2)).toEqual([{ kind: 'Added', items: ['One.', 'Two goes on.'] }])
})

test('a version without a translation stays in English', () => {
  const translated = parseChangelog('## 0.1.0 — 2026-11-01\n\n### Yeni\n- İlk.\n', 'tr')
  const shown = inLanguage(parseChangelog('## 0.2.0 — 2026-11-24\n\n### Added\n- Two.\n\n## 0.1.0 — 2026-11-01\n\n### Added\n- One.\n'), translated)
  expect(shown.map((r) => [r.version, r.lang])).toEqual([['0.2.0', 'en'], ['0.1.0', 'tr']])
})

test('the newest version is the one of the app, and every entry belongs to a version', () => {
  expect(english[0].version).toBe(pkg.version)
  expect(english.flatMap((r) => r.groups.flatMap((g) => g.items))).toHaveLength(read('CHANGELOG.md').split('\n').filter((l) => l.startsWith('- ')).length)
})

for (const file of readdirSync(new URL('..', import.meta.url)).filter((f) => /^CHANGELOG\.[\w-]+\.md$/.test(f)))
  test(`${file} has the versions it translates whole`, () => {
    const shape = (r: (typeof english)[number]) => [r.version, r.date, r.groups.map((g) => g.items.length)]
    for (const release of parseChangelog(read(file))) expect(shape(release)).toEqual(shape(english.find((r) => r.version === release.version)!))
  })
