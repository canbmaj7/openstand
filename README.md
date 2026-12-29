# OpenStand

[![Open OpenStand](https://img.shields.io/badge/open-openstand--eta.vercel.app-1f1d1a)](https://openstand-eta.vercel.app)
[![CI](https://github.com/canbmaj7/openstand/actions/workflows/ci.yml/badge.svg)](https://github.com/canbmaj7/openstand/actions/workflows/ci.yml)
[![License: AGPL v3+](https://img.shields.io/badge/license-AGPL--3.0--or--later-1f1d1a)](LICENSE)

**An open-source band that lives in your browser.** Pick a tune, set the key and tempo, and practice over a rhythm section — bass, piano and drums — generated live from a chord chart.

> An open music stand: put a chart on it and the band starts playing.

No install, no account, no subscription. Just open the page and play.

**[Open OpenStand](https://openstand-eta.vercel.app)**

![OpenStand playing a jazz blues: the current bar is highlighted, and changing the key re-spells every chord](docs/images/demo.gif)

<table>
  <tr>
    <td width="70%"><img src="docs/images/editor.png" alt="The chart editor: chords typed as text, with section, repeat and ending options below" /></td>
    <td width="30%"><img src="docs/images/phone-dark.png" alt="OpenStand on a phone in dark mode" /></td>
  </tr>
  <tr>
    <td>Type chords the way you say them</td>
    <td>On a phone, in dark mode</td>
  </tr>
</table>

![The style lab: drum hits added on a grid while the band plays, then groove B, the fill, a written bass line and the chord rhythm](docs/images/style-lab.gif)

*The style lab: change a groove on a grid and hear it while the band plays.*

---

## Status

OpenStand is an **early but usable** practice tool (see the [changelog](CHANGELOG.md) for what changed and when). What works today:

- **Import from iReal Pro, ChordPro, MusicXML or OpenStand files.** Paste an `irealb://` link or a whole playlist (or choose an iReal Pro HTML export, a ChordPro `.cho` song, a MusicXML lead sheet or an `.openstand.json` chart file) and the tunes land in your library. ChordPro chords over lyrics come in with the words under the bars, and a MusicXML melody (from MuseScore, for example) on a staff under the chords, transposed and played with the band. Sections, repeats, first and second endings, D.C./D.S. al Coda/Fine, time signatures and N.C. bars are all read and played in the right order. Tested against public playlists of almost 2,000 tunes.
- **Write your own charts.** Type chords the way you would say them (`Dm7 G7`, `Cmaj7`, `Bø`, `F#dim7`) and press Enter for the next bar. Add sections, repeats, endings, segno and coda, D.C./D.S. jumps, time signature (for the whole tune or a single bar), key (changing it moves the chords too), style and tempo. Edit any tune in the library the same way.
- **Export to WAV, MP3, MIDI, ChordPro, MusicXML, `.openstand.json`, and iReal Pro.** Download the generated band as 16-bit WAV or 192 kbps MP3 audio (at the current key, tempo and mixer levels), a Standard MIDI File (bass, piano and drums on separate tracks at the current tempo), a ChordPro chord grid (`.cho`) for songbook apps, a MusicXML lead sheet (`.musicxml`) for MuseScore, Finale, Dorico or Sibelius, an `.openstand.json` file you can reopen or share, copy an `irealb://` link that opens in iReal Pro, or print the chart (or save it as PDF) on a clean page. All ~2,000 test tunes come back unchanged after going out and in again.
- **A tune library in your browser.** It comes with 5,100+ tunes ready to play (jazz standards, modern, gypsy and trad jazz, Brazilian, choro, tango, Latin, blues, bluegrass, fiddle tunes, country, pop, French chansons, film music and Christmas; chords only, no melodies or lyrics), and an **Exercises** playlist (ii–V–I progressions in major and minor, blues, turnarounds and a dominant cycle across all 12 keys). Search by title, composer or style, filter by playlist, and group tunes into **setlists** to play straight through (in order or shuffled, once or on repeat) or copy as one iReal Pro link. Everything is stored locally (IndexedDB); there is no server and no account.
- **Your own sheet music.** Add a PDF or photos of the pages to a tune and read from them while the band plays. The files stay on your device.
- **A practice log.** The library's Practice tab keeps the time, choruses, tempo and keys of every tune you play with the band, and takes you back to the last one. It stays in your browser.
- **Share a tune as a link.** The whole chart is compressed into the URL, so whoever opens it sees and hears the same tune.
- **Sixty styles:** Medium Swing, Slow Swing, Medium Up Swing, Trad Jazz (two-beat bass, press rolls), New Orleans Swing, Latin Jazz, **Latin / Swing and Bossa / Swing** (the A sections in one feel, the others in the other), Even 16ths, Ballad Even 8ths, Ballad Double Time, Electric Bossa, Son Montuno in both directions of the clave, Guitar Trio, Cool Cats Swing (hi-hat and a two-beat bass), Soul Jazz (a straight bass figure), Even 8ths Open, Long Notes (every chord held), Ballad Melodic, Glam Funk, Virtual Funk, Rock, Slow Rock, R&B, House, Swing Two/Four (two-feel on the head, walking four after), Up-Tempo Swing, Ballad (brushes), Jazz Waltz (3/4), Gypsy Jazz (la pompe steel guitar), Second Line (New Orleans street beat, ghosted snare), Even 8ths (straight-eighth modern jazz ride), Bossa Nova (nylon guitar), Samba, Partido Alto (nylon guitar, pandeiro), Baião (accordion, zabumba, triangle), Choro (cavaquinho, 7-string guitar bass, pandeiro), Afro-Cuban (montuno piano, 2-3 clave), Bolero (nylon guitar, bongo martillo), Tango (marcato piano, staccato bass), Cha-Cha-Chá (cowbell, güiro, tumbao bass), Bachata (steel guitar, bongo martillo, güira), Merengue (tambora, güira, piano), Cumbia (accordion, guacharaca, alegre), Calypso (syncopated piano, cowbell, claves, shaker), Pop Rock, Smooth Jazz (electric piano, sixteenth-note closed hi-hat, syncopated electric bass), Disco (four-on-the-floor kick, octave bass, clean guitar), Funk (electric piano, sixteenth-note groove), Soul (Motown backbeat, tambourine, melodic bass), Hip-Hop (boom-bap drums, Rhodes chords), Gospel (piano chords, ghost-snare backbeat), Shuffle (boogie bass), Slow Blues (12/8 triplet feel), Rock 12/8 (12/8 triplet rock feel, rolling piano), Reggae (one drop), Ska (walking bass, off-beat piano skank), Country (train-beat drums, boom-chick steel guitar) and Bluegrass (upright bass, mandolin-style guitar chop, no drums). Imported tunes get the closest style automatically, and you can switch styles while the band is playing.
- **Every style in every meter.** In 3/4, 5/4 or 6/4 a style's 4/4 patterns are rearranged so the accents stay right (a rock beat in 3/4 becomes boom-chick-chick). 6/8 and 12/8 are felt in dotted quarters with straight eighths, with their own grooves for jazz, Latin and pop styles. Odd meters (5/8, 7/8, 9/8, 10/8, 11/8) use eighth-note beat groupings (`2+2+2+3`, `3+2+2`, etc.) so every style accents the group starts.
- **Generated accompaniment:**
  - **Bass** walks through chord tones in swing, or plays style patterns (bossa root–fifth, rock eighths), always approaching the next chord smoothly
  - **Piano / guitar** comps with rootless jazz voicings or close-position chords, choosing the shape whose notes move least from the previous one (voice leading); ballad and pop piano use the sustain pedal so chords ring into each other
  - In swing, waltz, ballad and bossa styles the comping is played **in phrases** of two or four bars: a figure, its answer, a pause, with pushes into the next chord. A bossa guitar keeps to one figure and one shape for each chord, with the thumb on one and three, until you set it free
  - **Drums** pick grooves by position in the form: a set-up on the first bar, two-bar figures in the middle, a fill on the last bar
  - Every chorus is played a little differently
- **A real-looking lead sheet.** Chord symbols in a handwritten jazz hand (Petaluma), rehearsal marks, repeat signs, endings, segno and coda, correct flat/sharp spelling in every key, and the current bar marked with a highlighter stroke as it plays.
- **Plain chord font option for easier reading on small screens.**
- **Roman numerals and Nashville numbers:** display any chart as scale degrees relative to the tune's key from the `Aa` menu.
- **Practice controls:** tempo (40–360 BPM, changes instantly; tap the tempo number or press <kbd>T</kbd> for tap tempo), transpose to any key while playing, number of choruses, and a count-in in the tune's meter (4/4 "1 . 2 . 1 2 3 4", 6/8 two pulses then six eighths). Keyboard shortcuts: <kbd>Space</kbd> to play/stop, <kbd>↑</kbd>/<kbd>↓</kbd> for ±5 BPM, <kbd>T</kbd> for tap tempo, <kbd>→</kbd>/<kbd>←</kbd> to transpose by a half step, <kbd>L</kbd> to clear the loop, <kbd>F</kbd> for full-screen mode (also from the top bar button), and <kbd>Page Down</kbd>/<kbd>Page Up</kbd> to turn the page (for page-turner pedals) or move to the next/previous tune in a setlist. Shortcuts are inactive while editing a chart or typing in a form control; after clicking a button with the mouse, Space still plays and stops. Click a chord before pressing Play to start from it.
- **Practice modes:** loop any bars or a rehearsal section, go round all 12 keys (fourths, fifths, half/whole steps, minor/major thirds, or random keys with all 12 per block), changing key every 1–4 choruses, speed up a few BPM every 1–4 choruses (and back down), adjust the swing feel (straight to heavy), trade fours or eights with the band, comp in long chords, optionally have the band play chord substitutions (every other chorus or at random), and hide chords (gradually or all) to practice from memory.
- **Switch a tune between major and minor (same tonic) with one click.**
- **Transposing instruments:** read the chart in Bb or Eb while the band plays in concert pitch.
- **Chord and scale helper:** keyboard, guitar and ukulele diagrams and fitting scales for any chord, plus a **This tune** view showing diagrams for every chord in the chart.
- **Style lab:** change a style's drums (a main groove, a variation the band switches to, and a fill for the end of the form), bass line and chord rhythm on a grid (each with an optional second pattern the band switches to) and hear it while the band plays. Save your styles and pick them from the style menu, share one as a link, or send it to the project as a new style.
- **Mixer** with per-instrument volume and mute, a metronome Click channel (off by default), a master volume and an output level meter. You can also pick the bass, comping and drum kit sounds from the mixer, and your choices are remembered; when you pick a guitar sound for comping, it switches to guitar voicings (and four-to-the-bar strumming in swing styles). Also includes reverb, Bluetooth sync, and master tuning (A4 = 430–450 Hz, applied live and in audio exports).
- **An interface in 35 languages**: English, Bahasa Indonesia, Bahasa Melayu, Català, Čeština, Dansk, Deutsch, Español, Filipino, Français, Hrvatski, Italiano, Magyar, Nederlands, Norsk bokmål, Polski, Română, Slovenčina, Slovenščina, Suomi, Svenska, Tiếng Việt, Türkçe, Ελληνικά, Български, Русский, Српски, Українська, हिन्दी, বাংলা, ไทย, 日本語, 한국어, 简体中文 and 繁體中文. A first visit has the language of your browser; it is changed in the settings. Most are machine translations, so corrections are welcome, and so are other languages: see [Adding a language](CONTRIBUTING.md#adding-a-language).
- **Light and dark themes** that follow your system setting, and a layout that works on phones.
- **Small download, works offline.** The sound bank is trimmed to the instruments OpenStand uses and compressed to 6.5 MB. After the first visit the app works without a connection and can be installed on a phone's home screen.

## Quick start

Requires Node.js 22+.

```bash
git clone https://github.com/canbmaj7/openstand.git
cd openstand
npm install
npm run dev
```

Open <http://localhost:5173> and press play. The first load downloads a 6.5 MB sound bank.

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
├── formats/    iReal Pro links, ChordPro grids, MusicXML, .openstand.json files, share links
├── library/    Tune library stored in the browser (IndexedDB)
├── music/      Chart format, chord parsing, voicings, exercises
├── styles/     Style format and the style library
├── ui/         Chart, editor, transport, library, practice and mixer components
└── App.tsx     App state and playback wiring
docs/           Chart format reference, README images
scripts/        Sound bank build script
soundbank-src/  Full GeneralUser GS bank the app's sound bank is built from
tests/          Unit tests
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
- [ ] Engine published as a standalone package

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

## License

[GNU Affero General Public License v3.0 or later](LICENSE).

You are free to use, study, modify and share OpenStand. If you run a modified version as a web service, you must make its source code available to its users.

The accompaniment engine and the styles (`src/engine`, `src/music`, `src/styles`, `src/formats`) will also be offered under the [Mozilla Public License 2.0](https://www.mozilla.org/en-US/MPL/2.0/) when they are published as a separate package, so other apps can use them. Contributions to those folders are accepted under both licences; see [CONTRIBUTING.md](CONTRIBUTING.md#licensing).
