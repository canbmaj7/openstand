# @openstand/engine

The accompaniment engine from [OpenStand](https://github.com/canbmaj7/openstand): turn a chord chart or `irealb://` link into a multi-track Standard MIDI File (bass, piano/guitar comping, and drums) with zero dependencies and no DOM requirement.

## Install

```bash
npm install @openstand/engine
```

Requires Node.js 20+.

## Quick start

```js
import { backingTrack } from '@openstand/engine'
import { writeFileSync } from 'node:fs'

const { midi } = backingTrack({
  ireal: 'irealb://...',
  style: 'medium-swing',
  bpm: 160,
})

writeFileSync('tune.mid', midi)
```

## API

| Export | Description |
| --- | --- |
| `backingTrack(input)` | High-level helper accepting `{ chart?, ireal?, style?, transpose?, choruses?, bpm?, practice? }` and returning `{ midi, timeline, chart, style }` |
| `arrange(chart, style, transpose, choruses, practice?, bpm?)` | Low-level MIDI and timeline generator (`BASE_BPM = 120` default) |
| `buildTimeline(chart, transpose, choruses, practice?)` | Expands repeats, endings, jumps, and count-in into `Timeline` (`slots`, `bars`, `clicks`) |
| `chartFromMeasures(meta, measures)` | Builds a `Chart` from per-bar chord lists |
| `parseIrealLinks(input)` / `irealLink(charts, playlist?)` | Parse and write `irealb://` and `irealbook://` links |
| `parseChartFile(json)` / `chartToFile(chart)` / `validateChart(data)` | Read, serialize, and validate `.openstand.json` charts |
| `chartToChordPro(chart, transpose?)` / `parseChordPro(text)` | Write a chart as a ChordPro chord grid (with lyrics); read a ChordPro song (grid or chords over lyrics) |
| `chartToMusicXml(chart)` / `parseMusicXml(xml)` | Write a chart as a MusicXML lead sheet; read the chord symbols, melody, repeats, time signatures and lyrics of a MusicXML score |
| `mxlToXml(bytes)` | Unzip a compressed `.mxl` score to MusicXML text (needs `DecompressionStream`: Node 22+ or a browser) |
| `STYLES` / `getStyle(id)` | Built-in style list and lookup by style ID |
| `parseChord` / `transposeChord` / `chordTones` / `chordLabel` | Chord symbol parsing, transposition, and voicing helpers |

## Style IDs

`STYLES` lists every built-in style with its `id` and name (36 styles, from `medium-swing`, `bossa-nova` and `funk` to `aksak`, `second-line` and `bachata`). Pass the `id` as `style`.

## License

MPL-2.0. The engine, music, styles and formats code of [OpenStand](https://github.com/canbmaj7/openstand) is offered under both the AGPL-3.0-or-later and the MPL-2.0 (see its CONTRIBUTING); this package uses the MPL-2.0. The OpenStand app itself stays AGPL-3.0-or-later.
