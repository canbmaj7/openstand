# Contributing to OpenStand

Thanks for wanting to help. OpenStand is a practice band that anyone can open in a browser, and it gets better the more musicians and developers shape it. You do not need to be both.

- [Ways to help](#ways-to-help)
- [Setting up](#setting-up)
- [Writing a style](#writing-a-style)
- [Working on the code](#working-on-the-code)
- [Sending a pull request](#sending-a-pull-request)
- [What we can't accept](#what-we-cant-accept)
- [Licensing](#licensing)

## Ways to help

**Play with it and tell us what sounds wrong.** This is the most useful thing a musician can do, and it needs no code. Open a [sound feedback issue](https://github.com/canbmaj7/openstand/issues/new?template=sound.yml) and be concrete: the style, the tune (a share link is perfect), the bar, and what a real player would do instead. *"Bossa, bar 6: the guitar plays on every eighth, a real player leaves more space"* is something we can fix. *"The piano sounds robotic"* is harder.

**Write or improve a style.** Styles are plain data files, not code, so if you can describe a groove in beats you can write one. See [Writing a style](#writing-a-style). Issues labelled [`style`](https://github.com/canbmaj7/openstand/labels/style) list the styles people have asked for.

**Pick an issue.** Issues labelled [`good first issue`](https://github.com/canbmaj7/openstand/labels/good%20first%20issue) are small and self-contained, and say which files to look at. [`help wanted`](https://github.com/canbmaj7/openstand/labels/help%20wanted) issues are bigger. Leave a comment before you start so two people don't do the same work.

**Translate the interface.** OpenStand speaks 36 languages. Most were translated by machine and wait for a musician who speaks them: a correction of one line is as welcome as a new language. See [Adding a language](#adding-a-language).

**Report a bug.** Use the [bug report form](https://github.com/canbmaj7/openstand/issues/new?template=bug.yml). A share link to the tune (the **Share** button) and your browser and device help a lot.

For anything large — a new feature, a change to the chart or style format, a new dependency — please open an issue first so we can agree on the approach before you spend time on it.

## Setting up

You need Node.js 22 or newer.

```bash
git clone https://github.com/canbmaj7/openstand.git
cd openstand
npm install
npm run dev
```

Open <http://localhost:5173>. Before sending changes, run:

```bash
npm run build      # type-check and build
npm run lint       # oxlint
npm test           # unit tests (Vitest)
npm run test:e2e   # browser tests (Playwright); run `npx playwright install chromium` once first
npm run test:e2e:firefox   # the same tests in Firefox (optional); run `npx playwright install firefox` once first
```

All four run on every pull request.

## Writing a style

A style describes what the bass, the piano (or guitar) and the drums play. The engine does the rest: it follows the chart, transposes, picks voicings that move smoothly, and fits the patterns to chords of different lengths.

**The easy way: the style lab.** Open [OpenStand](https://openstand.dev), press **Style lab**, pick the closest style to start from, and change the drums, the bass line and the chord rhythm on a grid while the band plays. Add a **Variation B** so the drummer doesn't repeat one bar forever, and a **Fill** for the last bar of the form. **Share link** sends the groove to a friend or a band mate: the link opens it in their style lab. When it sounds right, press **Send to OpenStand**: the style is copied as a file and GitHub opens a page where you paste it and propose it. No setup, no code. We'll take it from there (registering the style, fine-tuning the parts the grid doesn't cover, such as the count-in, the ending and patterns for shorter chords).

**The full way: editing a style file.** Everything the lab can't do — several alternative grooves, fills, patterns for chords of two beats, the count-in and the ending — is in the style files:

1. **Copy the closest existing style** in [`src/styles/library/`](src/styles/library) to a new file, for example `reggae.ts`. Give it a new `id` and `name`.
2. **Register it** in [`src/styles/index.ts`](src/styles/index.ts) by adding it to `STYLES`. It now shows up in the style menu.
3. **Edit the patterns** and listen. `npm run dev` reloads the page when you save. The types in [`src/styles/types.ts`](src/styles/types.ts) describe every field.
4. **Map iReal Pro names** (optional): if imported tunes with a matching style name should use yours, add it to `mapStyle` in [`src/formats/ireal.ts`](src/formats/ireal.ts) and to the test in `tests/styles.test.ts`.

A few things to know:

- Positions are in beats from the start of the bar (drums) or chord (bass, comp). `0` is beat one, `1.5` is the "and" of two. Off-beat eighths swing automatically when the style's `swing` is above `0.5`.
- Bass notes are chord degrees: `R`, `3`, `5`, `6`, `7`, `8` (octave), `5-` (fifth below), `app` (a half step into the next chord). Patterns are grouped by chord length (`'4'`, `'2'`…), and the engine picks one of the alternatives each time, so give it two or three.
- Drum grooves can be one or two bars long and come in three groups: `first` (the first bar of the form), `middle` and `last` (usually a fill). A hit with a fourth value, such as `[2.5, 'hhOpen', 70, 0.3]`, plays only 30% of the time, which keeps a groove from sounding looped. Drum names are in [`src/styles/drums.ts`](src/styles/drums.ts).
- A style can also define an optional `firstChorus` object (`{ bass?, comp?, drums? }`) to override any of those parts during the first chorus (chorus index 0) — for example to play the head in two before walking in four on later choruses.
- Instruments are General MIDI program numbers. The sound bank is trimmed to keep the download small, so check the `PROGRAMS` list in [`scripts/build-soundbank.mjs`](scripts/build-soundbank.mjs). If you need an instrument that isn't there, add it to the list and run `npm run soundbank` (needs `ffmpeg`), and mention the new download size in your pull request.
- Write the patterns yourself, from playing, listening or teaching material you are allowed to use. Do not copy pattern data out of commercial apps or their files.

When you open the pull request, a short recording or a share link of a tune that shows the style off helps reviewers hear it.

## Adding a language

The interface text lives in [`src/i18n/`](src/i18n): `en.ts` holds every English string by key, and each other language is a file with the same keys.

1. Copy `src/i18n/tr.ts` to a file named after the language code, for example `de.ts`, and translate the strings. Keep the `{placeholders}` as they are.
2. Add the language to `LANGUAGES` in `src/i18n/index.ts`, with its name written in that language (`Deutsch`, not `German`) and the line that loads the file. The language menu lists it from there.
3. Run `npm test`: it checks that the new file has every key, none empty, with the same placeholders as English.

To correct a language that is here already, no tools are needed: open its file on GitHub, for example [`de.ts`](src/i18n/de.ts), press the pencil, change the texts between the quotes and propose the change. For a single line, use "Suggest a better wording" in the app's settings. Every language can be improved, those too that people have worked on.

A language is listed as a machine translation until someone who speaks it has read all of it. Then give it `byPeople: true` in `LANGUAGES`, and say so in the pull request.

Leave chord symbols, style names and the names of apps and file formats untranslated. English stays the default; nobody gets another language unless they pick it. Open the app in the new language at phone width too: the top bar is tight, and long labels may need a shorter wording.

## Working on the code

The [README](README.md#how-it-works) explains how a chart becomes sound. In short:

| Folder | What lives there |
| --- | --- |
| `src/engine/` | Timeline, bass/comp/drum generators, MIDI writer. No DOM. |
| `src/music/` | Chart format, chord parsing, voicings, editing helpers. No DOM. |
| `src/styles/` | The style format and the style library. Data only. |
| `src/formats/` | iReal Pro links in and out, share links. No DOM. |
| `src/audio/` | Sound bank loading and playback (SpessaSynth). |
| `src/library/` | The tune library in IndexedDB (Dexie). |
| `src/ui/` | React components. |
| `docs/` | The [OpenStand chart format](docs/chart-format.md). |

Guidelines:

- **Keep the engine free of the browser.** Code in `engine/`, `music/`, `styles/` and `formats/` must not touch `window`, `document` or audio APIs, so it can run in tests, in Node and later as a separate package.
- **Test what you change.** Unit tests for the engine and formats live in `tests/` and use made-up chord progressions. Browser tests in `e2e/` walk through what a visitor does (play a tune, change the key, use the style lab, open a shared link, use a phone); if you change one of those flows, update or add a test there.
- **Match the existing style.** TypeScript in strict mode, small functions, comments that say *why*. oxlint and the build will catch most things.
- **Check the phone layout.** Many people practice with a phone on the music stand. Try your change at around 390 px wide, in light and dark mode.
- **English** for code, comments, the interface and commit messages.

## How we work

The same process applies to everyone, maintainers included.

1. **Every change starts as an issue**: a bug, an idea or a planned piece of work. Small fixes can skip this step.
2. **Work happens on a branch, and lands through a pull request.** Nobody pushes to `main` directly; `main` is protected and is always ready to ship.
3. **Every pull request is checked automatically**: lint, unit tests, build and browser tests. A pull request can't be merged until they pass.
4. **Every pull request gets a preview.** Vercel builds it and posts a link, so anyone can try the change on a phone or a laptop before it goes live.
5. **Who approves what:**
   - New features and anything you can see or hear (layout, styles, sound) are approved by the project owner after trying the preview.
   - Bug fixes, tests, documentation and internal changes can be merged by a maintainer once the checks pass.
6. **Merging to `main` deploys** to <https://openstand.dev>.
7. **Dependencies** are kept up to date by Dependabot: a pull request every Monday with minor and patch updates, one per major version, and security fixes as soon as they are published. They go through the same checks.
8. **Every change a player notices gets a version.** Add it on top of [CHANGELOG.md](CHANGELOG.md) and [CHANGELOG.tr.md](CHANGELOG.tr.md), in the same order in both, and put the same number in `package.json` (`npm version --no-git-tag-version 0.8.0`): the middle number for something new, the last one for repairs alone, the first one for a change that breaks saved tunes or links ([semantic versioning](https://semver.org)). Several features go out together in one version; a repair that can't wait goes out on its own. The date is the day it goes live. A new language is one more file, `CHANGELOG.<language>.md`; versions it doesn't have are shown in English.
9. **Every version gets a tag and a release.** Once the site shows the new number, the commit on `main` is tagged `v0.8.0` and a GitHub release with the same name says what is new: `gh release create v0.8.0 --target <commit> --title "OpenStand 0.8.0" --notes-file <file>`.

## Sending a pull request

- Keep it focused: one feature or fix per pull request.
- Describe what changed and how you checked it. For sound changes, say what you listened to.
- Make sure the checks above pass. If a browser test fails, the CI run keeps a trace you can open with `npx playwright show-trace`.
- Screenshots help for anything visible.

## What we can't accept

- **Copyrighted chord charts.** Example tunes in the repository must be original progressions or standard forms (a blues, rhythm changes) without a melody or title from a copyrighted song. Users keep their own charts in their own browser.
- **Material copied from commercial apps**: pattern data, sound banks, fonts or graphics.
- **Code you don't have the right to contribute.** See [Licensing](#licensing).

## Licensing

OpenStand is released under the [AGPL-3.0-or-later](LICENSE), and by sending a pull request you agree that your contribution is too.

**The engine and the styles will also be offered under the [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/).** We plan to publish them as a separate package that other apps can use, and a more permissive licence makes that practical: apps of any kind can use the engine, while changes to the engine's own files stay open. So contributions to these folders are made under **both** the AGPL-3.0-or-later and the MPL-2.0:

- `src/engine/`
- `src/music/`
- `src/styles/`
- `src/formats/`
- tests of the code in these folders

The rest of the app (the interface, audio playback, the tune library) stays AGPL only.

## Code of conduct

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md). Be kind, assume good intent, and remember that people here range from first-time programmers to professional players.
