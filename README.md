# OpenStand

[![Open OpenStand](https://img.shields.io/badge/open-openstand.dev-1f1d1a)](https://openstand.dev)
[![CI](https://github.com/canbmaj7/openstand/actions/workflows/ci.yml/badge.svg)](https://github.com/canbmaj7/openstand/actions/workflows/ci.yml)
[![License: AGPL v3+](https://img.shields.io/badge/license-AGPL--3.0--or--later-1f1d1a)](LICENSE)
[![Sponsor](https://img.shields.io/badge/sponsor-GitHub%20Sponsors-bf3989?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/canbmaj7)

**An open-source band that lives in your browser.** Pick a tune, set the key and tempo, and practice over a rhythm section — bass, piano and drums — generated live from a chord chart.

> An open music stand: put a chart on it and the band starts playing.

No install, no account, no subscription. Just open the page and play.

**[Open OpenStand](https://openstand.dev)**

![OpenStand on a wide screen: the library, a jazz blues with the bar being played highlighted, and the band's controls. Changing the key re-spells every chord, and the chords window shows how to play the current one](docs/images/demo.gif)

<table>
  <tr>
    <td width="33%"><img src="docs/images/phone.png" alt="A chart playing on a phone, with tempo, choruses, key and play below it" /></td>
    <td width="33%"><img src="docs/images/phone-library.png" alt="The tune library on a phone while a tune plays" /></td>
    <td width="33%"><img src="docs/images/phone-dark.png" alt="The dark theme on a phone, with the sheet for tempo, choruses, key and style open" /></td>
  </tr>
  <tr>
    <td>The chart and the band on a phone</td>
    <td>5,200+ tunes to pick from</td>
    <td>Tune, mixer, practice and chords behind one button</td>
  </tr>
</table>

![The chart editor: chords typed as text, with the chords of the key and of the tune on one tap each, and the finished sheet beside it](docs/images/editor.png)

*The editor: type chords the way you say them and see the sheet as you write.*

![The style lab: drum hits added on a grid while the band plays, then the fill, the bass and the chord rhythm](docs/images/style-lab.gif)

*The style lab: change a groove on a grid and hear it while the band plays.*

---

## What it does

OpenStand is young and changes often: the [changelog](CHANGELOG.md) has every version.

### The band

- **78 styles**, from swing, ballads and bossa to salsa, blues, funk and bluegrass, and **every style in every meter**: 3/4, 5/4 and 6/4, 6/8 and 12/8 with grooves of their own, and odd meters (5/8, 7/8, 9/8, 10/8, 11/8) with the accents where the groups start.
- **Bass** walks through chord tones or plays the pattern of the style, always leading into the next chord. **Piano or guitar** comps in phrases, choosing the voicing that moves least from the one before. **Drums** set up the form, play fills and come back down. Every chorus is a little different.
- **Recorded instruments**: grand piano, Rhodes, double bass, drum kit and brushes, nylon, steel and archtop guitar, vibraphone. A second harmony instrument joins where the music has one, such as an organ in slow blues, and a pad can hold the chords underneath.
- **Mixer** with volume and mute for each instrument, a choice of sounds, reverb, a metronome, tuning from 430 to 450 Hz, and a delay setting for Bluetooth speakers.

<details>
<summary>All 78 styles</summary>

Medium Swing, Slow Swing, Medium Up Swing, Swing Two/Four, Up-Tempo Swing, Guitar Trio, Cool Cats Swing, Ballad, Ballad Melodic, Ballad Even 8ths, Ballad Double Time, Long Notes, Jazz Waltz, Gypsy Jazz, Trad Jazz, New Orleans Swing, Second Line, Even 8ths, Even 8ths Open, Even 16ths, Soul Jazz, Latin Jazz, Latin / Swing, Bossa Nova, Electric Bossa, Bossa / Swing, Samba, Partido Alto, Baião, Xote, Xaxado, Maracatu, Frevo, Ijexá, Choro, Afro-Cuban, Son Montuno 2-3, Son Montuno 3-2, Salsa 2-3, Salsa 3-2, Mambo, Guaguancó, Guajira, Danzón, Songo, Timba, Bolero, Tango, Cha-Cha-Chá, Bachata, Merengue, Cumbia, Calypso, Pop Rock, Rock, Slow Rock, Smooth Jazz, Disco, Funk, Glam Funk, Virtual Funk, Soul, R&B, House, Hip-Hop, Gospel, Shuffle, Chicago Shuffle, Texas Shuffle, Flat Tire Shuffle, Jump Blues, Rhumba Blues, Slow Blues, Rock 12/8, Reggae, Ska, Country, Bluegrass.

</details>

### Practice

- **Tempo** from 40 to 360 BPM, any key, and any number of choruses, all while the band plays. The tempo can climb or fall every few choruses, and the key can move on through all twelve.
- **Loop** any bars or a section. **Trade** twos, fours, eights or whole choruses with the band or the drummer. **Silent bars** stop the band to test your time.
- **Memorize**: hide the chords, all at once or little by little.
- **Chords and scales**: piano, guitar and ukulele shapes and fitting scales for any chord, for the whole tune step by step, or following the band.
- **Record yourself** over the band, and set your level against it afterwards.
- **A practice log** of the time, tempo and keys of every tune you play, and a list of the **tunes you know**.

### Charts

- **A real-looking lead sheet** in a handwritten jazz hand, or in plain letters: sections, repeats, endings, segno and coda, the right flats and sharps in every key, and the current bar marked as it plays. Roman numerals and Nashville numbers, and Bb and Eb parts for transposing instruments.
- **Write your own**: type `Dm7 | G7 | Cmaj7`, or tap the chords of the key. Every form, meter and jump is there, and lyrics go under the bars.
- **Import** iReal Pro links and playlists, ChordPro, and MusicXML with its melody, which is shown on a staff and played with the band. Tested against public playlists of almost 2,000 tunes.
- **Export** to WAV, MP3, MIDI, PDF, ChordPro, MusicXML, iReal Pro and `.openstand.json`.
- **Your own sheet music**: add a PDF or photos of the pages to a tune and read from them while the band plays.

### The library

- **5,200+ tunes ready to play**: jazz standards, modern, gypsy and trad jazz, Brazilian, choro, tango, Latin, blues, bluegrass, fiddle tunes, country, pop, French chansons, film music and Christmas. Chords only, no melodies or lyrics. Lists for a jam session and for first tunes to learn, and 52 exercises.
- **Search** by title, composer or style, or **find tunes by their chords**.
- **Setlists** to play straight through, in order or shuffled, and to print or share.
- **Share a tune as a link**: the whole chart is inside the link, so whoever opens it sees and hears the same tune.

### Everywhere

- **Phones, tablets and computers**, in a light and a dark theme.
- **Works offline** after the first visit, and installs on the home screen. The first swing tune needs less than 1 MB of sound. Fuller recordings follow while you play.
- **An interface in 36 languages**: English, Bahasa Indonesia, Bahasa Melayu, Català, Čeština, Dansk, Deutsch, Español, Filipino, Français, Hrvatski, Italiano, Magyar, Nederlands, Norsk bokmål, Polski, Português (Brasil), Română, Slovenčina, Slovenščina, Suomi, Svenska, Tiếng Việt, Türkçe, Ελληνικά, Български, Русский, Српски, Українська, हिन्दी, বাংলা, ไทย, 日本語, 한국어, 简体中文 and 繁體中文. A first visit has the language of your browser; it is changed in the settings. Most are machine translations, so corrections are welcome, and so are other languages: see [Adding a language](CONTRIBUTING.md#adding-a-language).
- **No account and no server**: your tunes and settings stay in your browser, and one file backs them all up.
- **Keyboard and pedals**: <kbd>Space</kbd> plays and stops, <kbd>P</kbd> pauses, <kbd>↑</kbd> <kbd>↓</kbd> change the tempo, <kbd>←</kbd> <kbd>→</kbd> the key, <kbd>F</kbd> fills the screen, and <kbd>Page Up</kbd> <kbd>Page Down</kbd> turn pages, also from a page-turner pedal. <kbd>?</kbd> shows the rest.

## Quick start

Requires Node.js 22+.

```bash
git clone https://github.com/canbmaj7/openstand.git
cd openstand
npm install
npm run dev
```

Open <http://localhost:5173>, pick a tune and press play.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |
| `npm test` | Run the unit tests (Vitest) |
| `npm run soundbank` | Rebuild the sound files in `public/soundfonts` from the source bank (needs ffmpeg) |

## How it works

```
chord chart + style ──▶ timeline ──▶ bass / comp / drums generators ──▶ Standard MIDI file ──▶ SoundFont synth ──▶ audio
```

1. **Timeline** (`src/engine/timeline.ts`) — follows the chart's repeats, endings and jumps, and expands it into chord slots (count-in, N choruses, final resolution to the tonic). Charts use the [OpenStand chart format](docs/chart-format.md).
2. **Generators** (`src/engine/bass.ts`, `comp.ts`, `drums.ts`) — read the selected style and turn each slot or bar into note events, with light humanization of timing and velocity.
3. **MIDI writer** (`src/engine/midiWriter.ts`) — writes a format-1 Standard MIDI File in memory.
4. **Player** (`src/audio/player.ts`) — plays it through [SpessaSynth](https://github.com/spessasus/spessasynth_lib), a SoundFont synthesizer running in an `AudioWorklet`. Tempo changes adjust the playback rate, so nothing is regenerated.

Everything runs client-side. There is no server.

## Project structure

```
src/
├── audio/      Sound bank loading, playback, mixer
├── engine/     Accompaniment engine (timeline, generators, MIDI writer)
├── home/       Moving a visitor's data from the old address to the new one
├── i18n/       The interface in each language
├── formats/    iReal Pro links, ChordPro grids, MusicXML, .openstand.json files, share links
├── library/    Tune library stored in the browser (IndexedDB)
├── music/      Chart format, chord parsing, voicings, exercises
├── styles/     Style format and the style library
├── ui/         Chart, editor, transport, library, practice and mixer components
└── App.tsx     App state and playback wiring
docs/           Chart format reference, README images
packages/       The engine as an npm package
scripts/        Build scripts for the sound bank and the tune library
soundbank-src/  Full GeneralUser GS bank the app's sound bank is built from
tests/          Unit tests
e2e/            Browser tests (Playwright)
```

The engine (`src/engine`, `src/music`, `src/styles`, `src/formats`) does not touch the DOM. It is published on npm as [`@openstand/engine`](https://www.npmjs.com/package/@openstand/engine) (MPL-2.0) for other projects: `npm install @openstand/engine`, see [its README](packages/engine/README.md).

### Use the engine in your own project

The accompaniment engine, chart parsers, and styles are packaged as [`@openstand/engine`](packages/engine/README.md) with zero dependencies and no DOM requirements. Pass a chord chart or an `irealb://` link to `backingTrack()` to generate a multi-track Standard MIDI File and timeline in Node or any JS runtime.

## Styles

A style is **data, not code**. Each one lives in `src/styles/library/` and describes three parts. The engine handles transposition, voice leading and fitting patterns to the chords.

| Part | What you describe |
| --- | --- |
| `bass` | `walking` (rule-based) or `pattern`: notes as chord degrees — `R`, `3`, `5`, `6`, `5-` (fifth below), `7`, `8` (octave), `app` (approach to the next chord) |
| `comp` | Voicing type (`rootless` or `close`), rhythms per chord length, and `pedal` for a legato piano |
| `drums` | Kit, count-in, grooves for the first / middle / last bar of the form (1 or 2 bars long; `beats: 3` for a waltz), ending |

Positions are in beats from the start of the bar or chord. Off-beat eighths are written as `x.5` and are swung automatically when the style has `swing` above `0.5`. A drum hit can carry a probability, so a groove varies on every pass. A style is written for 4/4 (or 3/4 for a waltz); the engine fits it to other meters (`src/engine/meter.ts`), the 6/8 and 12/8 patterns live in `src/styles/compound.ts`, and odd/aksak grouped meters (`5/8`, `7/8`, `9/8`, `10/8`, `11/8`) live in `src/styles/aksak.ts`.

```ts
// A bossa bass: root on 1, fifth below on the "and" of 2 and on 3, root on the "and" of 4
'4': [[
  { at: 0,   dur: 1.4,  tone: 'R'  },
  { at: 1.5, dur: 0.45, tone: '5-' },
  { at: 2,   dur: 1.4,  tone: '5-' },
  { at: 3.5, dur: 0.45, tone: 'R'  },
]]
```

**Adding a style:** copy one of the existing files, change the patterns, and register it in `src/styles/index.ts`. Types in `src/styles/types.ts` describe every field.

## Roadmap

- [x] Style format with nine styles: swing, ballad, jazz waltz, bossa nova, samba, pop rock, funk, shuffle, reggae
- [x] Import iReal Pro links and playlists
- [x] Tune library in the browser, share links
- [x] Trimmed, compressed sound bank
- [x] Works offline after the first visit (PWA), installable on phones
- [x] Every style in 3/4, 6/8, 12/8, 5/4 and 6/4, with a count-in in the tune's meter
- [x] More styles: up-tempo swing, Afro-Cuban, reggae — and beyond (Afrobeat…)
- [x] A style lab: edit a groove in the browser and hear it right away
- [x] Chart editor, and export back to iReal Pro
- [x] Practice modes: tempo ramp per chorus, loop a section, cycle through all 12 keys
- [x] Export to ChordPro and MusicXML, import both
- [x] Lyrics or practice notes under the chords
- [x] Melodies from MusicXML (MuseScore and others): shown on a staff under the chords and played with the band
- [x] Chord helper: piano keyboard, guitar diagrams, scale suggestions
- [x] Export to WAV, MP3, MIDI and PDF (print)
- [x] Engine published as a standalone package: [`@openstand/engine`](https://www.npmjs.com/package/@openstand/engine)

## Contributing

OpenStand is meant to grow as a community project, and musicians are as welcome as developers.

- **Musicians:** tell us where the band sounds stiff or wrong with a [sound feedback issue](https://github.com/canbmaj7/openstand/issues/new?template=sound.yml). No code needed. New styles are the most valuable contribution, and they are data files, not code.
- **Developers:** issues labelled [`good first issue`](https://github.com/canbmaj7/openstand/labels/good%20first%20issue) are small and say where to start.

[CONTRIBUTING.md](CONTRIBUTING.md) explains the setup, how to write a style, and what a pull request needs.

## Privacy

Your tunes, settings and library stay in your browser. There is no account and no server that stores them, and a shared tune travels inside the link itself. You can back up your whole library (tunes, setlists and custom styles) to a single file and move or restore it manually on another device.

The live site counts visitors with [Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy), so we can tell whether people find and use it. It uses no cookies and stores nothing on your device, and the counts are anonymous totals: pages viewed, country, browser and device type. Before anything is sent, the address is cut at `?` and `#`, so the tunes in share links never leave your browser. When something breaks in your browser, the live site sends an error report to [Sentry](https://sentry.io/privacy/) so it can be fixed without you having to tell us. A report holds the error message, where in the code it happened, your browser and the page address, cut at `?` and `#` like above. Sentry also works out an approximate place (country, often the city) from the internet address the report comes from, and keeps that with it. It holds no cookies, no name or account and nothing you typed, and the code that sends it is only downloaded once an error happens.

Copies of OpenStand that others run from this code send us nothing; on your own computer (`npm run dev`) nothing is counted or reported at all.

## Credits

- [SpessaSynth](https://github.com/spessasus/spessasynth_lib) by spessasus — SoundFont synthesizer and MIDI sequencer (Apache-2.0)
- [lamejs (@breezystack/lamejs)](https://github.com/shijinyu/lamejs) — pure JavaScript MP3 encoder (LGPL-3.0)
- [Petaluma](https://github.com/steinbergmedia/petaluma) by Steinberg — handwritten music font used for the chart (SIL Open Font License 1.1, see `src/assets/fonts/Petaluma-OFL.txt`)
- [Noto Sans and Noto Sans Mono](https://github.com/notofonts/latin-greek-cyrillic) — interface typefaces (SIL Open Font License 1.1)
- [GeneralUser GS](https://www.schristiancollins.com/generaluser.php) by S. Christian Collins — sound bank, trimmed and compressed for OpenStand (see `public/soundfonts/GeneralUser-GS-LICENSE.txt`)
- [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass) by Karoryfer Samples and [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) by Versilian Studios and Karoryfer Samples — the recorded double bass and drum kit (CC0)
- [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) by Alexander Holm — the recorded piano, shortened and compressed for OpenStand ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))
- [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d) by Jeff Learman — the recorded electric piano, a 1977 Rhodes Mark I, shortened, level-matched and compressed for OpenStand ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
- [Meta Nylon Guitar and Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound) — the recorded nylon-string and steel-string guitars (CC0)
- [Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar) and [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) by Karoryfer Samples — the recorded archtop guitar and brushes (CC0)
- [Versilian Community Sample Library](https://github.com/sgossner/VCSL) by Versilian Studios — the recorded vibraphone (CC0)
- [FreePats](https://freepats.zenvoid.org/Organ/electric-organ.html) — the drawbar organ, recorded from the [setBfree](http://setbfree.org/) tonewheel organ (CC0)
- The iReal Pro format notes in [ireal-musicxml](https://github.com/infojunkie/ireal-musicxml) and [ireal-reader](https://github.com/pianosnake/ireal-reader) helped with the link reader, which is written from scratch

iReal Pro is a trademark of its owner. OpenStand is not affiliated with it; it reads the share links users already have so they can practice with their own charts.

The chord charts in `public/library/` name songs that belong to their writers and are not covered by the license below. If you hold the rights to one and want it out, [open an issue](https://github.com/canbmaj7/openstand/issues) and it will be removed.

## Support

OpenStand is free for everyone. If you would like to help keep it going, you can [sponsor it on GitHub](https://github.com/sponsors/canbmaj7). It is entirely optional.

## License

[GNU Affero General Public License v3.0 or later](LICENSE).

You are free to use, study, modify and share OpenStand. If you run a modified version as a web service, you must make its source code available to its users.

The accompaniment engine and the styles (`src/engine`, `src/music`, `src/styles`, `src/formats`) will also be offered under the [Mozilla Public License 2.0](https://www.mozilla.org/en-US/MPL/2.0/) when they are published as a separate package, so other apps can use them. Contributions to those folders are accepted under both licences; see [CONTRIBUTING.md](CONTRIBUTING.md#licensing).
