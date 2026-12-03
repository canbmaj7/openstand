import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { setUpdateBusyCheck } from './appUpdates'
import { loadMuted, loadVolumes, saveMuted, saveVolumes } from './audio/mixerState'
import type { Player } from './audio/player'
import { loadReverb, REVERB_KEY } from './audio/reverb'
import { loadTuning, saveTuning } from './audio/tuning'
import { arrange, BASE_BPM, CHANNELS, type Part } from './engine/arrange'
import { auditionMidi } from './engine/audition'
import { warmUpMidi } from './engine/warmup'
import { chorusKeyOffset, shouldUseSubstitution, slotAtBeat, type Timeline } from './engine/timeline'
import { parseBackup } from './formats/backup'
import { parseChartFile } from './formats/chartFile'
import { looksLikeChordPro, parseChordPro } from './formats/chordproRead'
import { looksLikeMusicXml, parseMusicXml } from './formats/musicxmlRead'
import { parseIrealLinks } from './formats/ireal'
import { irealLink } from './formats/irealWrite'
import { LanguageSelect } from './ui/LanguageSelect'
import { loadLang, saveLang, setLang, useT, type Lang, type TranslationKey } from './i18n'
import { reportError } from './errorReports'
import { chartFromHash, labFromHash, shareUrl, styleShareUrl } from './formats/share'
import { addTunes, loadTunes, removePlaylist, removeTune, restoreBackup, saveTune } from './library/db'
import { loadMyStyles, myStyleId, removeMyStyle, saveMyStyle } from './library/myStyles'
import { BPM_RANGE, clampBpm, DEFAULT_CHORUSES, MAX_CHORUSES, type TuneSettings } from './library/tuneSettings'
import type { Chart as ChartData } from './music/chart'
import { keyPrefersFlats, noteName, parseChord, transposeChord, type Chord } from './music/chords'
import { hiddenFraction, isBarHidden, loadHideChords, saveHideChords, type HideChords } from './music/hideChords'
import { distinctChords } from './music/tuneChords'
import { withSwing } from './music/swingFeel'
import { emptyChart } from './music/edit'
import { CHORD_FONT_KEY, loadChordFont, type ChordFont } from './music/chordText'
import { loadChordNames, saveChordNames, type ChordNames } from './music/degrees'
import { isInstrumentId, viewOffset, type InstrumentId } from './music/instrument'
import { EXERCISES } from './music/exercises'
import { EXAMPLES, type Tune } from './music/songs'

const BUILTIN_TUNES: Tune[] = [...EXAMPLES, ...EXERCISES]
import { getStyle, STYLES, type StyleDefinition } from './styles'
import { labFromStyle, styleFromLab, styleSource, labId, STEPS_PER_BEAT, type LabStyle } from './styles/lab'
import { loadSounds, saveSounds, withSounds, type SoundChoice } from './styles/sounds'
import { Chart } from './ui/Chart'
import { ChordDisplay } from './ui/ChordDisplay'
import { loadShowLyrics, saveShowLyrics } from './ui/lyricsSetting'
import { ChordHelper } from './ui/ChordHelper'
import { downloadBackup, downloadChartFile, downloadChordPro, downloadMidi, downloadMusicXml } from './ui/download'
import { AUDIO_EXPORT_OPTIONS, audioExportLabel, useAudioExport } from './ui/useAudioExport'
import { Editor, EditorHeader } from './ui/Editor'
import { useEditorHistory } from './ui/useEditorHistory'
import { ImportDialog, type ImportResult } from './ui/ImportDialog'
import { Library } from './ui/Library'
import { Mixer } from './ui/Mixer'
import { Popover } from './ui/Popover'
import { AddToSetlist } from './ui/AddToSetlist'
import { useSetlists } from './ui/useSetlists'
import {
  chorusBpm,
  loadCountIn,
  loadSubstitutions,
  newSubstitutionSeed,
  NO_PRACTICE,
  practiceOptions,
  saveCountIn,
  saveSubstitutions,
  startBeatFor,
  type PracticeSettings,
} from './music/practice'
import { createTapTempo, type TapTempo } from './music/tapTempo'
import { Practice } from './ui/Practice'
import { StyleLab } from './ui/StyleLab'
import { switchMode } from './music/mode'
import { Transport, type ModeOption, type Readiness } from './ui/Transport'
import { useTuneSettings } from './ui/useTuneSettings'
import { CHART_SCALES, loadChartScale, saveChartScale, stepScale, type ChartScale } from './ui/chartScale'
import { handlePracticeShortcut, isChordInputElement, isTextInputElement, type PracticeShortcuts } from './ui/shortcuts'
import { useFitScale } from './ui/useFitScale'
import { useFullscreen } from './ui/useFullscreen'
import { getScrollTarget, pageTurn, readScrollMetrics, scrollForNewTune } from './ui/pageTurn'

interface Position {
  measure: number // -1 during the count-in and the ending
  chorus: number
  beatInBar: number
  countIn: number // 1, 2, 3… during the count-in, otherwise 0
  ending: boolean
  barBeats: number
  barNumber: number // bars played since the start, -1 during the count-in
  sub?: boolean
  slotChord?: Chord
}

interface ArrangeOptions {
  styleId: string
  transpose: number
  choruses: number
  practice: PracticeSettings
  swing?: number
}

// Keeps the transposition within -5..+6 so the band's register doesn't drift
const offsetToKey = (from: number, to: number) => ((to - from + 17) % 12) - 5

// The comp instrument is named after the style's General MIDI program
const LAST_TUNE = 'openstand:last-tune'

const MASTER_KEY = 'openstand:master-volume'
const LATENCY_KEY = 'openstand:latency-offset'
const INSTRUMENT_KEY = 'openstand:instrument'
const LAB_STYLE = 'lab' // style id used while the lab is open

const isKnownStyle = (id: string | undefined, mine: LabStyle[]): id is string =>
  Boolean(id && (STYLES.some((style) => style.id === id) || mine.some((style) => myStyleId(style) === id)))

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

const noteNameFor = (pc: number) => noteName(pc, keyPrefersFlats(pc)).replace('b', '♭').replace('#', '♯')

const compLabelKey = (program: number): TranslationKey => (program >= 24 && program <= 31 ? 'mixer.part.guitar' : 'mixer.part.piano')

function firstChord(chart: ChartData, transpose: number): Chord {
  for (const bar of chart.bars) {
    for (const c of bar.chords) {
      const parsed = c.symbol ? parseChord(c.symbol) : null
      if (parsed) return transposeChord(parsed, transpose)
    }
  }
  return transposeChord(parseChord('C')!, transpose)
}

function playingChord(chart: ChartData, position: Position | null, transpose: number): Chord | null {
  if (!position || position.countIn > 0) return null
  if (position.ending) return firstChord(chart, transpose)
  const bar = chart.bars[position.measure]
  if (!bar) return null
  if (bar.chords.length > 0) {
    let at = 0
    for (const c of bar.chords) {
      at += c.beats
      if (position.beatInBar < at || c === bar.chords[bar.chords.length - 1]) {
        const parsed = c.symbol ? parseChord(c.symbol) : null
        return parsed ? transposeChord(parsed, transpose) : null
      }
    }
  }
  const held = chart.bars
    .slice(0, position.measure)
    .flatMap((b) => b.chords)
    .findLast((c) => c.symbol)?.symbol
  const parsed = held ? parseChord(held) : null
  return parsed ? transposeChord(parsed, transpose) : null
}

function positionAt(timeline: Timeline, beat: number): Position | null {
  if (beat < timeline.countIn) {
    const barBeats = timeline.countIn
    return { measure: -1, chorus: 0, beatInBar: beat, countIn: timeline.clicks.findLast((c) => c.at <= beat + 1e-6)?.count ?? 1, ending: false, barBeats, barNumber: -1 }
  }
  const barNumber = timeline.bars.findLastIndex((b) => b.start <= beat)
  const bar = timeline.bars[barNumber]
  if (!bar) return null
  const slot = slotAtBeat(timeline, beat)
  const activeSlot = slot && beat >= slot.start && beat < slot.start + slot.beats ? slot : undefined
  const chorus = activeSlot?.chorus ?? timeline.slots.findLast((s) => s.start <= beat)?.chorus ?? 0
  return {
    measure: bar.measure,
    chorus,
    beatInBar: beat - bar.start,
    countIn: 0,
    ending: bar.measure === -1,
    barBeats: bar.beats,
    barNumber,
    sub: Boolean(activeSlot?.sub),
    slotChord: activeSlot?.chord,
  }
}

export default function App() {
  const t = useT()
  const playerRef = useRef<Player | null>(null)
  const stageRef = useRef<HTMLElement | null>(null)
  const sheetRef = useRef<HTMLElement | null>(null)
  const timelineRef = useRef<Timeline | null>(null)
  const tapTempoRef = useRef<TapTempo | null>(null)
  const pointerFocusedButtonRef = useRef<HTMLElement | null>(null)
  const pendingTurnScrollRef = useRef<1 | -1 | null>(null)
  const substitutionSeedRef = useRef(0)
  const userStoppedRef = useRef(false)
  const previewingRef = useRef(false)
  const auditionSeqRef = useRef(0)
  const cancelAutoPlayRef = useRef<() => void>(() => {})
  const onTrackEndedRef = useRef<() => void>(() => {})
  const startNextRef = useRef<() => void>(() => {})

  const [readiness, setReadiness] = useState<Readiness>({ kind: 'loading', progress: 0 })
  const [tunes, setTunes] = useState<Tune[]>(BUILTIN_TUNES)
  const [myStyles, setMyStylesState] = useState<LabStyle[]>(loadMyStyles)
  const myStylesRef = useRef(myStyles)
  const {
    tuneSettings,
    tuneSettingsRef,
    styleOverrides,
    update: updateSavedTune,
    reset: resetSavedTune,
    clearStyle: clearSavedStyle,
    flush: flushSavedTunes,
  } = useTuneSettings()
  const initialTune = EXAMPLES[0]
  const initialSaved = tuneSettings[initialTune.id]
  const [songId, setSongId] = useState(initialTune.id)
  const [styleId, setStyleId] = useState(() =>
    isKnownStyle(initialSaved?.style, myStyles) ? initialSaved.style : initialTune.chart.style,
  )
  const styleRef = useRef(styleId)
  const [lab, setLabState] = useState<LabStyle | null>(null)
  const labRef = useRef<LabStyle | null>(null)
  const [labBaseline, setLabBaseline] = useState<LabStyle | null>(null)
  const labReturnStyleRef = useRef<string | null>(null)
  const labCloseActionRef = useRef<(() => void) | null>(null)
  const [labClosePrompt, setLabClosePrompt] = useState(false)
  const [labStartStyleId, setLabStartStyleId] = useState(EXAMPLES[0].chart.style)
  const [labUndo, setLabUndo] = useState<{ lab: LabStyle; startStyleId: string } | null>(null)
  const [labCopy, setLabCopy] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [labShare, setLabShare] = useState<'idle' | 'copied' | 'failed'>('idle')
  const openSharedStyleRef = useRef<(lab: LabStyle) => void>(() => {})
  const setMyStyles = (next: LabStyle[]) => {
    myStylesRef.current = next
    setMyStylesState(next)
  }
  const [sounds, setSoundsState] = useState<SoundChoice>(loadSounds)
  const soundsRef = useRef(sounds)
  const setSounds = (next: SoundChoice) => {
    soundsRef.current = next
    setSoundsState(next)
  }
  useEffect(() => {
    styleRef.current = styleId
  }, [styleId])
  const [transpose, setTranspose] = useState(() => initialSaved?.transpose ?? 0)
  const [instrument, setInstrument] = useState<InstrumentId>(() => {
    try {
      const saved = localStorage.getItem(INSTRUMENT_KEY)
      return isInstrumentId(saved) ? saved : 'C'
    } catch {
      return 'C'
    }
  })
  const [bpm, setBpm] = useState(() => initialSaved?.bpm ?? initialTune.chart.bpm)
  const bpmRef = useRef(bpm)
  useEffect(() => {
    bpmRef.current = bpm
  }, [bpm])
  const [importOpen, setImportOpen] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [choruses, setChoruses] = useState(() => initialSaved?.choruses ?? DEFAULT_CHORUSES)
  const [swing, setSwing] = useState<number | undefined>(() => initialSaved?.swing)
  const chorusesRef = useRef(choruses)
  useEffect(() => {
    chorusesRef.current = choruses
  }, [choruses])
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState<Position | null>(null)
  const [helperPosition, setHelperPosition] = useState<Position | null>(null)
  const [volumes, setVolumes] = useState<Record<Part, number>>(loadVolumes)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [muted, setMuted] = useState<Record<Part, boolean>>(loadMuted)
  // The master volume is kept in the browser: it depends on the speakers, not the tune
  const [master, setMaster] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(MASTER_KEY))
      return Number.isFinite(saved) && saved > 0 && saved <= 127 ? saved : 100
    } catch {
      return 100
    }
  })
  const [masterMuted, setMasterMuted] = useState(false)
  const [reverb, setReverb] = useState(loadReverb)
  const [tuning, setTuning] = useState(loadTuning)
  const [latencyOffset, setLatencyOffset] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(LATENCY_KEY))
      return Number.isFinite(saved) && saved >= -300 && saved <= 300 ? saved : 0
    } catch {
      return 0
    }
  })
  const [notice, setNotice] = useState<string | null>(null)
  const outputLevel = useCallback(() => playerRef.current?.level() ?? { peak: -100, rms: -100 }, [])
  const [practice, setPractice] = useState<PracticeSettings>(() => ({
    ...NO_PRACTICE,
    subs: loadSubstitutions(),
    countIn: loadCountIn(),
  }))
  const [hideChords, setHideChords] = useState<HideChords>(loadHideChords)
  const hideChordsRef = useRef(hideChords)
  const [picking, setPicking] = useState<null | 'first' | { from: number }>(null)
  const [selectedChord, setSelectedChord] = useState<Chord | null>(null)
  const [selectedChordAt, setSelectedChordAt] = useState<string | null>(null)
  const [chordsOpen, setChordsOpen] = useState(false)
  const editor = useEditorHistory()
  const draft = editor.draft
  const draftChart = editor.chart
  const { fullscreen, enter: enterFullscreen, exit: exitFullscreen, toggle: toggleFullscreen } = useFullscreen(draft !== null)
  const [irealState, setIrealState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const { audioState, exportAudio } = useAudioExport()
  const [mode, setMode] = useState<ModeOption>('original')
  const [chordFont, setChordFont] = useState<ChordFont>(loadChordFont)
  const [chordNames, setChordNames] = useState<ChordNames>(loadChordNames)
  const [showLyrics, setShowLyrics] = useState(loadShowLyrics)
  const [lang, setLangState] = useState<Lang>(loadLang)
  const [chartScale, setChartScale] = useState<ChartScale>(loadChartScale)

  const tune = tunes.find((t) => t.id === songId) ?? tunes[0] ?? EXAMPLES[0]
  const baseChart = draftChart ?? tune.chart
  const chart = useMemo(
    () => (!draft && mode !== 'original' ? switchMode(baseChart, mode) : baseChart),
    [baseChart, draft, mode],
  )
  // The lab's style is rebuilt from the grid each time it is needed
  // Saved styles are chosen as "my:<id>"
  const styleFor = (id: string, current: LabStyle | null, mine: LabStyle[]): StyleDefinition => {
    if (id === LAB_STYLE && current) return { ...styleFromLab(current), id }
    const saved = id.startsWith('my:') ? mine.find((m) => myStyleId(m) === id) : undefined
    return saved ? { ...styleFromLab(saved), id } : getStyle(id)
  }
  const resolveStyle = (id: string) => withSounds(styleFor(id, labRef.current, myStylesRef.current), soundsRef.current)
  const resolvePlayStyle = (id: string, ratio: number | undefined) => (id === LAB_STYLE ? resolveStyle(id) : withSwing(resolveStyle(id), ratio))
  const style = withSounds(draftChart ? getStyle(draftChart.style) : styleFor(styleId, lab, myStyles), sounds)
  const keyPc = (chart.key + transpose + 12) % 12

  // During practice the chorus decides the key on the stand and the tempo
  const chorus = position ? Math.min(position.chorus, choruses - 1) : 0
  const shownTranspose = playing ? chorusKeyOffset(practice, chorus, transpose) : transpose
  const viewTranspose = shownTranspose + viewOffset(instrument)
  const shownKeyPc = (chart.key + viewTranspose + 12) % 12
  const liveBpm = chorusBpm(bpm, practice.ramp, practice.rampEvery, playing ? chorus : 0)
  const fitScale = useFitScale({
    active: fullscreen,
    stageRef,
    sheetRef,
    deps: [chart, viewTranspose, chartScale, chordNames, chordFont, showLyrics, style.name, lang],
  })
  const exportRamp = practice.ramp > 0 ? { bpm: practice.ramp, every: practice.rampEvery } : undefined
  const hiddenBars = !draft && playing && hideChords !== 'off' ? (i: number) => isBarHidden(i, hiddenFraction(hideChords, chorus)) : undefined
  const shownChord = selectedChord
    ? transposeChord(selectedChord, viewTranspose)
    : (playing && helperPosition?.slotChord ? transposeChord(helperPosition.slotChord, viewOffset(instrument)) : null) ??
      (playing ? playingChord(chart, helperPosition, viewTranspose) : null) ??
      firstChord(chart, viewTranspose)
  const tuneChords = useMemo(() => distinctChords(chart, viewTranspose), [chart, viewTranspose])

  useEffect(() => {
    // The effect may run twice (StrictMode); a discarded player must not update the UI
    let active = true
    let player: Player | null = null

    void (async () => {
      try {
        const { Player } = await import('./audio/player')
        if (!active) return
        player = new Player()
        playerRef.current = player
        player.onEnded = () => {
          if (previewingRef.current) {
            previewingRef.current = false
            return
          }
          setPlaying(false)
          setPosition(null)
          setHelperPosition(null)
          if (!userStoppedRef.current) onTrackEndedRef.current()
        }
        await player.init((progress) => active && setReadiness({ kind: 'loading', progress }))
        if (!active) return
        setReadiness({ kind: 'ready' })
        // Decode the sounds in the background, the style on screen first
        // (with the saved sound choices, so a chosen bass, comping sound or kit is ready too)
        const first = getStyle(styleRef.current)
        const styles = [first, ...STYLES.filter((s) => s !== first)].map((s) => withSounds(s, soundsRef.current))
        void player.warmUp(styles.map(warmUpMidi))
      } catch (err: unknown) {
        if (!active) return
        setReadiness({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
        if (!player || player.supported) reportError(err, 'sound bank')
      }
    })()

    return () => {
      active = false
      if (player) {
        if (playerRef.current === player) playerRef.current = null
        void player.dispose()
      }
    }
  }, [])

  // Mixer settings: saved when they change, and applied to the player when it is ready.
  // Saving stays out of the effects that wait for the player, so the player becoming ready
  // never writes the settings again (over a newer value from another tab, for example).
  const store = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Storage may be disabled in private browsing
    }
  }

  useEffect(() => {
    saveVolumes(volumes)
    saveMuted(muted)
  }, [volumes, muted])
  useEffect(() => {
    const player = playerRef.current
    if (!player || readiness.kind !== 'ready') return
    for (const part of Object.keys(CHANNELS) as Part[]) {
      player.setVolume(CHANNELS[part], muted[part] ? 0 : volumes[part])
    }
  }, [volumes, muted, readiness.kind])

  useEffect(() => store(MASTER_KEY, String(master)), [master])
  useEffect(() => {
    playerRef.current?.setMasterVolume(masterMuted ? 0 : master)
  }, [master, masterMuted, readiness.kind])

  useEffect(() => store(REVERB_KEY, String(reverb)), [reverb])
  useEffect(() => {
    if (readiness.kind === 'ready') playerRef.current?.setReverb(reverb)
  }, [reverb, readiness.kind])

  useEffect(() => saveTuning(tuning), [tuning])
  useEffect(() => {
    if (readiness.kind === 'ready') playerRef.current?.setTuning(tuning)
  }, [tuning, readiness.kind])

  useEffect(() => store(LATENCY_KEY, String(latencyOffset)), [latencyOffset])
  useEffect(() => {
    playerRef.current?.setLatencyOffset(latencyOffset)
  }, [latencyOffset, readiness.kind])

  useEffect(() => {
    try {
      localStorage.setItem(INSTRUMENT_KEY, instrument)
    } catch {
      // Storage may be disabled in private browsing
    }
  }, [instrument])

  useEffect(() => {
    try {
      localStorage.setItem(CHORD_FONT_KEY, chordFont)
    } catch {
      // Storage may be disabled in private browsing
    }
    if (chordFont === 'Plain') {
      document.documentElement.dataset.chordFont = 'plain'
    } else {
      delete document.documentElement.dataset.chordFont
    }
  }, [chordFont])

  useEffect(() => {
    saveChordNames(chordNames)
  }, [chordNames])

  useEffect(() => {
    saveShowLyrics(showLyrics)
  }, [showLyrics])

  useEffect(() => {
    saveLang(lang)
    setLang(lang)
  }, [lang])

  useEffect(() => {
    saveChartScale(chartScale)
  }, [chartScale])

  useEffect(() => {
    saveSounds(sounds)
  }, [sounds])

  useEffect(() => {
    saveCountIn(practice.countIn)
  }, [practice.countIn])

  useEffect(() => {
    saveSubstitutions(practice.subs)
  }, [practice.subs])

  useEffect(() => {
    hideChordsRef.current = hideChords
    saveHideChords(hideChords)
  }, [hideChords])

  // Tempo changes only the playback rate; the arrangement is not regenerated
  useEffect(() => {
    playerRef.current?.setRate(liveBpm / BASE_BPM)
  }, [liveBpm])

  const start = async (opts: ArrangeOptions, fromSeconds = 0, chartToUse = chart, fromStartPoint = false) => {
    const player = playerRef.current
    if (!player) return
    auditionSeqRef.current += 1
    if (previewingRef.current) {
      previewingRef.current = false
      player.stop()
    }
    cancelAutoPlayRef.current()
    userStoppedRef.current = false
    setNotice(null)
    const { midi, timeline } = arrange(
      chartToUse,
      resolvePlayStyle(opts.styleId, opts.swing),
      opts.transpose,
      opts.choruses,
      practiceOptions(opts.practice, substitutionSeedRef.current),
      undefined,
      { click: true },
    )
    timelineRef.current = timeline

    let offsetSeconds = fromSeconds
    if (fromStartPoint && !opts.practice.loop && selectedChordAt) {
      const [barStr, chordStr] = selectedChordAt.split(':')
      const startBeat = startBeatFor(timeline, Number(barStr), Number(chordStr), chartToUse)
      // When starting from a selected chord, count-in is skipped and playback begins directly at the chord.
      offsetSeconds = (startBeat * 60) / BASE_BPM
    }

    try {
      await player.play(midi, offsetSeconds)
      player.setRate(liveBpm / BASE_BPM)
      setPlaying(true)
    } catch (err) {
      setPlaying(false)
      setPosition(null)
      setHelperPosition(null)
      setNotice(err instanceof Error ? err.message : t('audio.startError'))
    }
  }

  const stop = useCallback(() => {
    auditionSeqRef.current += 1
    previewingRef.current = false
    cancelAutoPlayRef.current()
    userStoppedRef.current = true
    playerRef.current?.stop()
    setPlaying(false)
    setPosition(null)
    setHelperPosition(null)
  }, [])

  const audition = async (chord: Chord, scale?: number[]) => {
    const player = playerRef.current
    if (!player || playing || readiness.kind !== 'ready') return
    const seqId = ++auditionSeqRef.current
    if (previewingRef.current) player.stop()
    previewingRef.current = true
    setNotice(null)
    const concertChord = transposeChord(chord, -viewOffset(instrument))
    const midi = auditionMidi(concertChord, {
      program: resolveStyle(styleId).comp.program,
      scale,
    })
    player.setRate(1)
    try {
      await player.play(midi)
      if (auditionSeqRef.current !== seqId || !previewingRef.current) return
      player.setRate(1)
    } catch (err) {
      if (auditionSeqRef.current === seqId) previewingRef.current = false
      setNotice(err instanceof Error ? err.message : t('audio.startError'))
    }
  }

  // Changing style, key or choruses while playing continues from the same spot with a new arrangement;
  // a new loop starts over
  const changeArrangement = (patch: Partial<ArrangeOptions>) => {
    const next = { styleId, transpose, choruses, practice, swing, ...patch }
    setStyleId(next.styleId)
    setTranspose(next.transpose)
    setChoruses(next.choruses)
    setPractice(next.practice)
    setSwing(next.swing)
    const settingsPatch: Partial<TuneSettings> = {}
    if (patch.styleId && patch.styleId !== LAB_STYLE) settingsPatch.style = patch.styleId
    if (patch.transpose !== undefined) settingsPatch.transpose = patch.transpose
    if (patch.choruses !== undefined) settingsPatch.choruses = patch.choruses
    if ('swing' in patch) settingsPatch.swing = patch.swing
    if (Object.keys(settingsPatch).length > 0) {
      updateSavedTune(tune.id, settingsPatch, { style: tune.chart.style, bpm: tune.chart.bpm })
    }
    const player = playerRef.current
    const loopChanged = String(next.practice.loop) !== String(practice.loop)
    if (playing && player) void start(next, loopChanged ? 0 : player.position)
  }

  const changeBpm = (nextBpm: number) => {
    const clamped = clampBpm(nextBpm)
    bpmRef.current = clamped
    setBpm(clamped)
    updateSavedTune(tune.id, { bpm: clamped }, { style: tune.chart.style, bpm: tune.chart.bpm }, { debounceMs: 400 })
  }

  const tapTempo = () => {
    tapTempoRef.current ??= createTapTempo()
    const next = tapTempoRef.current.tap()
    if (next !== null) changeBpm(next)
  }

  const changeMode = (nextMode: ModeOption) => {
    setMode(nextMode)
    setSelectedChord(null)
    setSelectedChordAt(null)
    const nextChart = !draft && nextMode !== 'original' ? switchMode(baseChart, nextMode) : baseChart
    const player = playerRef.current
    if (playing && player) {
      void start({ styleId, transpose, choruses, practice, swing }, player.position, nextChart)
    }
  }

  const changePractice = (next: PracticeSettings) => {
    // Going round the keys needs enough choruses to get back home (or 12 for random keys), times the choruses per key
    const keyCount = next.randomKeys ? 12 : next.keyStep ? 12 / gcd(next.keyStep, 12) : 0
    const keysNeeded = Math.min(MAX_CHORUSES, keyCount * (next.keyEvery || 1))
    const keyModeChanged =
      next.keyStep !== practice.keyStep || Boolean(next.randomKeys) !== Boolean(practice.randomKeys) || next.keyEvery !== practice.keyEvery
    const nextChoruses = keyModeChanged && choruses < keysNeeded ? keysNeeded : choruses
    changeArrangement(nextChoruses !== choruses ? { practice: next, choruses: nextChoruses } : { practice: next })
  }

  const toggle = () => {
    if (playing) {
      stop()
      return
    }
    substitutionSeedRef.current = newSubstitutionSeed()
    void start({ styleId, transpose, choruses, practice, swing }, 0, chart, true)
  }
  const shortcuts: PracticeShortcuts = {
    toggle: () => {
      if (readiness.kind === 'ready') toggle()
    },
    tempo: (delta) => changeBpm(bpmRef.current + delta),
    tapTempo,
    transpose: (delta) => changeArrangement({ transpose: offsetToKey(chart.key, (keyPc + delta + 12) % 12) }),
    clearLoop: () => {
      setPicking(null)
      if (practice.loop) changePractice({ ...practice, loop: null })
    },
    scale: (delta) => setChartScale((current) => stepScale(current, delta)),
    fullscreen: toggleFullscreen,
    pageTurn: (dir) => {
      const scroller = getScrollTarget(stageRef.current)
      const action = pageTurn(dir, readScrollMetrics(scroller), {
        playing,
        hasNext: setlists.hasAdjacent(1),
        hasPrev: setlists.hasAdjacent(-1),
      })
      if (action.kind === 'scroll') {
        scroller?.scrollTo({ top: action.to, behavior: 'smooth' })
      } else if (action.kind === 'tune') {
        pendingTurnScrollRef.current = action.dir
        if (!setlists.openAdjacent(action.dir)) pendingTurnScrollRef.current = null
      }
    },
  }
  const shortcutsRef = useRef(shortcuts)
  useEffect(() => {
    shortcutsRef.current = shortcuts
  })

  useLayoutEffect(() => {
    const dir = pendingTurnScrollRef.current
    if (dir === null) return
    pendingTurnScrollRef.current = null
    scrollForNewTune(dir, stageRef.current)
  }, [tune.id])

  // The registered listener uses the latest arrangement without accumulating handlers.
  const editing = draft !== null
  // A new version never reloads the page in the middle of playing, an edit or the style lab
  useEffect(() => setUpdateBusyCheck(() => playing || editing || lab !== null), [playing, editing, lab])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicking(null)
      handlePracticeShortcut(e, editing, shortcutsRef.current, pointerFocusedButtonRef.current)
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null
      pointerFocusedButtonRef.current = target?.closest<HTMLElement>('button, [role="button"]') ?? null
    }
    // Focus that did not come from the recorded pointer target was established
    // by keyboard navigation, script, or assistive technology.
    const onFocusIn = (e: FocusEvent) => {
      if (e.target !== pointerFocusedButtonRef.current) pointerFocusedButtonRef.current = null
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('focusin', onFocusIn)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('keydown', onKey)
    }
  }, [editing])

  // Follow the audio clock to highlight the current bar
  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = () => {
      const player = playerRef.current
      const timeline = timelineRef.current
      if (player && timeline) {
        const pos = positionAt(timeline, (player.heardPosition * BASE_BPM) / 60)
        setPosition(pos)
        const posChorus = pos ? Math.min(pos.chorus, chorusesRef.current - 1) : 0
        const posHidden = Boolean(pos && pos.measure >= 0 && isBarHidden(pos.measure, hiddenFraction(hideChordsRef.current, posChorus)))
        if (!posHidden) setHelperPosition(pos)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const showTune = useCallback((next: Tune) => {
    flushSavedTunes()
    auditionSeqRef.current += 1
    previewingRef.current = false
    cancelAutoPlayRef.current()
    userStoppedRef.current = true
    playerRef.current?.stop()
    setPlaying(false)
    setPosition(null)
    setHelperPosition(null)
    setSongId(next.id)
    const saved = tuneSettingsRef.current[next.id]
    setStyleId(labRef.current ? LAB_STYLE : isKnownStyle(saved?.style, myStylesRef.current) ? saved.style : next.chart.style)
    setTranspose(saved?.transpose ?? 0)
    setMode('original')
    const nextBpm = saved?.bpm ?? next.chart.bpm
    bpmRef.current = nextBpm
    setBpm(nextBpm)
    tapTempoRef.current?.reset()
    if (saved?.choruses !== undefined) setChoruses(saved.choruses)
    setSwing(saved?.swing)
    setPractice((p) => ({ ...p, loop: null }))
    setPicking(null)
    setSelectedChord(null)
    setSelectedChordAt(null)
    setChordsOpen(false)
    setLibraryOpen(false)
    try {
      localStorage.setItem(LAST_TUNE, next.id)
    } catch {
      // Storage may be disabled in private browsing
    }
  }, [flushSavedTunes, tuneSettingsRef])

  const resetTune = () => {
    resetSavedTune(tune.id)
    const nextStyleId = labRef.current ? LAB_STYLE : tune.chart.style
    if (labRef.current) labReturnStyleRef.current = tune.chart.style
    setStyleId(nextStyleId)
    setTranspose(0)
    bpmRef.current = tune.chart.bpm
    setBpm(tune.chart.bpm)
    tapTempoRef.current?.reset()
    setChoruses(DEFAULT_CHORUSES)
    setSwing(undefined)
    const player = playerRef.current
    if (playing && player) {
      void start({ styleId: nextStyleId, transpose: 0, choruses: DEFAULT_CHORUSES, practice, swing: undefined }, player.position)
    }
  }

  const setlists = useSetlists({
    tunes,
    songId: tune.id,
    showTune,
    startNext: () => startNextRef.current(),
    onError: setNotice,
  })
  useEffect(() => {
    cancelAutoPlayRef.current = setlists.cancelAutoPlay
    onTrackEndedRef.current = () => {
      void setlists.onTrackEnded()
    }
    startNextRef.current = () => {
      substitutionSeedRef.current = newSubstitutionSeed()
      void start({ styleId, transpose, choruses, practice, swing }, 0, chart, false)
    }
  })

  const { clearActive: clearSetlist, reload: reloadSetlists } = setlists
  const selectSong = (id: string) => {
    const next = tunes.find((t) => t.id === id)
    if (next) {
      clearSetlist()
      showTune(next)
    }
  }

  // Load the saved library, then open a shared tune from the URL or the last tune played
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const saved = await loadTunes()
      let all = [...BUILTIN_TUNES, ...saved]
      const shared = await chartFromHash(window.location.hash)
      const sharedStyle = await labFromHash(window.location.hash)
      if (sharedStyle) openSharedStyleRef.current(sharedStyle)
      let open: Tune | undefined
      if (shared) {
        const [added] = await addTunes([shared], 'link', 'Shared with me', setNotice)
        all = [...all.filter((t) => t.id !== added.id), added]
        open = added
        history.replaceState(null, '', window.location.pathname)
      } else {
        try {
          open = all.find((t) => t.id === localStorage.getItem(LAST_TUNE))
        } catch {
          open = undefined
        }
      }
      if (cancelled) return
      setTunes(all)
      if (open) showTune(open)
    })()
    return () => {
      cancelled = true
    }
  }, [showTune])

  // A share link opened while the app is already open only changes the URL fragment
  useEffect(() => {
    const onHash = async () => {
      // A style link may carry a tune too; read both before the fragment is cleared
      const sharedStyle = await labFromHash(window.location.hash)
      const shared = await chartFromHash(window.location.hash)
      if (sharedStyle) openSharedStyleRef.current(sharedStyle)
      if (!shared) return
      const [added] = await addTunes([shared], 'link', 'Shared with me', setNotice)
      setTunes((all) => [...all.filter((t) => t.id !== added.id), added])
      clearSetlist()
      showTune(added)
      history.replaceState(null, '', window.location.pathname)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [clearSetlist, showTune])

  const importText = useCallback(
    async (text: string, filename?: string): Promise<ImportResult> => {
      if (filename?.toLowerCase().endsWith('.json') || /^\s*\{\s*"/.test(text)) {
        let isBackup = false
        try {
          const parsed = JSON.parse(text) as unknown
          isBackup =
            typeof parsed === 'object' &&
            parsed !== null &&
            !Array.isArray(parsed) &&
            (parsed as Record<string, unknown>).format === 'openstand-backup'
        } catch {
          isBackup = false
        }
        if (isBackup) {
          const backup = parseBackup(text)
          const summary = await restoreBackup(backup, setNotice)
          const saved = await loadTunes()
          setTunes([...BUILTIN_TUNES, ...saved])
          await reloadSetlists()
          setMyStyles(loadMyStyles())
          return { kind: 'backup', summary }
        }
        const imported = parseChartFile(text)
        const [added] = await addTunes([imported], 'import', 'Imported tunes', setNotice)
        setTunes((all) => [...all.filter((t) => t.id !== added.id), added])
        clearSetlist()
        showTune(added)
        return { kind: 'tunes', tunes: 1, playlists: ['Imported tunes'] }
      }
      const isMusicXml = /\.(musicxml|xml)$/i.test(filename ?? '') || looksLikeMusicXml(text)
      if (isMusicXml || /\.(cho|chordpro|chopro|crd|pro)$/i.test(filename ?? '') || looksLikeChordPro(text)) {
        const imported = isMusicXml ? parseMusicXml(text) : parseChordPro(text)
        const [added] = await addTunes([imported], 'import', 'Imported tunes', setNotice)
        setTunes((all) => [...all.filter((t) => t.id !== added.id), added])
        clearSetlist()
        showTune(added)
        return { kind: 'tunes', tunes: 1, playlists: ['Imported tunes'] }
      }
      const lists = parseIrealLinks(text)
      const added: Tune[] = []
      for (const list of lists) added.push(...(await addTunes(list.charts, 'import', list.name, setNotice)))
      if (added.length) {
        const ids = new Set(added.map((t) => t.id))
        setTunes((all) => [...all.filter((t) => !ids.has(t.id)), ...added])
        clearSetlist()
        showTune(added[0])
      }
      return {
        kind: 'tunes',
        tunes: added.length,
        playlists: [...new Set(lists.filter((l) => l.charts.length).map((l) => l.name))],
      }
    },
    [clearSetlist, reloadSetlists, showTune],
  )

  // Pasting an iReal Pro link outside a text field imports it; in the editor, pasting bars takes priority
  const pasteEditorRef = useRef({ editing: false, canPaste: false, isCopiedText: (text: string): boolean => text === '', paste: () => {} })
  useEffect(() => {
    pasteEditorRef.current = { editing, canPaste: editor.canPaste, isCopiedText: editor.isCopiedText, paste: editor.pasteAtSelection }
  })
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      const text = e.clipboardData?.getData('text') ?? ''
      if (/irealb(ook)?:\/\//.test(text)) {
        if (target?.closest('input, textarea')) return
        e.preventDefault()
        void importText(text)
        return
      }
      const current = pasteEditorRef.current
      // A ChordPro song or MusicXML score pasted outside text fields (and not while editing) is imported too
      if (!current.editing && !target?.closest('input, textarea, [contenteditable]') && (looksLikeChordPro(text) || looksLikeMusicXml(text))) {
        e.preventDefault()
        void importText(text).catch((err: unknown) => setNotice(err instanceof Error ? err.message : String(err)))
        return
      }
      if (!current.editing || !current.canPaste) return
      if (isTextInputElement(target) && !isChordInputElement(target)) return
      // In a chord field, text copied from elsewhere is typed in as usual
      if (isChordInputElement(target) && !current.isCopiedText(text)) return
      e.preventDefault()
      current.paste()
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [importText])

  const copy = async (text: () => Promise<string> | string, set: (s: 'idle' | 'copied' | 'failed') => void) => {
    try {
      await navigator.clipboard.writeText(await text())
      set('copied')
    } catch {
      set('failed')
    }
    setTimeout(() => set('idle'), 2200)
  }

  // ---- Style lab ----

  const labTimer = useRef(0)
  const rearrangeRef = useRef(() => {})
  useEffect(() => {
    rearrangeRef.current = () => changeArrangement({})
  })

  const setLab = (next: LabStyle) => {
    labRef.current = next
    setLabState(next)
    // While playing, the change is heard from the same spot; quick clicks are gathered into one update
    window.clearTimeout(labTimer.current)
    labTimer.current = window.setTimeout(() => rearrangeRef.current(), 120)
  }

  const openLab = () => {
    setLibraryOpen(false)
    const saved = myStylesRef.current.find((item) => myStyleId(item) === styleId)
    const starting = saved ?? labFromStyle(getStyle(styleId))
    setLabBaseline(starting)
    labReturnStyleRef.current = styleId
    setLabClosePrompt(false)
    setLabStartStyleId(styleId)
    setLab(starting)
    setStyleId(LAB_STYLE)
  }

  const labDirty = !!lab && !!labBaseline && JSON.stringify(lab) !== JSON.stringify(labBaseline)

  function closeLab(afterClose?: () => void) {
    const current = labRef.current
    if (!current) return
    labCloseActionRef.current = null
    window.clearTimeout(labTimer.current)
    labRef.current = null
    setLabBaseline(null)
    const returnStyle = labReturnStyleRef.current ?? current.base
    labReturnStyleRef.current = null
    setLabState(null)
    setLabClosePrompt(false)
    setLabUndo(null)
    changeArrangement({ styleId: returnStyle })
    afterClose?.()
  }

  const requestCloseLab = (afterClose?: () => void) => {
    if (!labRef.current) return afterClose?.()
    if (!labDirty) return closeLab(afterClose)
    labCloseActionRef.current = afterClose ?? null
    setLabClosePrompt(true)
  }

  const saveLab = () => {
    const current = labRef.current
    if (!current) return
    setMyStyles(saveMyStyle(myStylesRef.current, current))
    setLabBaseline(current)
    labReturnStyleRef.current = myStyleId(current)
    setLabStartStyleId(myStyleId(current))
  }

  // A style link: the style is saved to My styles and opened in the lab
  useEffect(() => {
    openSharedStyleRef.current = (shared: LabStyle) => {
      setMyStyles(saveMyStyle(myStylesRef.current, shared))
      setLabBaseline(shared)
      labReturnStyleRef.current = myStyleId(shared)
      setLabStartStyleId(myStyleId(shared))
      setLabUndo(null)
      setLab(shared)
      setStyleId(LAB_STYLE)
      history.replaceState(null, '', window.location.pathname)
    }
  })

  const labStep = (() => {
    if (!lab || !position || position.countIn || position.ending) return null
    const groovebar = position.barNumber - (lab.fills ? 1 : 0)
    if (groovebar < 0) return null
    return Math.floor(((groovebar % lab.bars) * lab.beats + position.beatInBar) * STEPS_PER_BEAT)
  })()

  // Copies the style as a file and opens GitHub's new-file page in the style folder.
  // The clipboard is written before the new tab takes the focus.
  const sendLab = () => {
    if (!lab) return
    const written = navigator.clipboard.writeText(styleSource(styleFromLab(lab), getStyle(lab.base).name))
    const file = `src/styles/library/${labId(lab)}.ts`
    window.open(`https://github.com/canbmaj7/openstand/new/main?filename=${encodeURIComponent(file)}`, '_blank', 'noopener')
    written.then(
      () => setLabCopy('copied'),
      () => setLabCopy('failed'),
    )
    setTimeout(() => setLabCopy('idle'), 2200)
  }

  // ---- Editing ----

  const startEditing = (from: Tune | null) => {
    const start = () => {
      stop()
      setPicking(null)
      setSelectedChord(null)
      setSelectedChordAt(null)
      setChordsOpen(false)
      setLibraryOpen(false)
      editor.open(from ? from.chart : emptyChart(), from)
    }
    if (labRef.current) requestCloseLab(start)
    else start()
  }

  const saveDraft = async () => {
    if (!draft || !draftChart) return
    const chart = { ...draftChart, title: draftChart.title.trim() || t('editor.untitled') }
    let saved: Tune
    if (draft.from && draft.from.source !== 'example') {
      saved = { ...draft.from, chart }
      await saveTune(saved, setNotice)
    } else {
      ;[saved] = await addTunes([chart], 'own', 'My tunes', setNotice)
    }
    setTunes((all) => [...all.filter((t) => t.id !== saved.id), saved])
    editor.close()
    clearSetlist()
    showTune(saved)
  }

  const deleteDraftTune = async () => {
    if (!draft?.from) return
    await removeTune(draft.from.id)
    setTunes((all) => all.filter((t) => t.id !== draft.from?.id))
    editor.close()
    clearSetlist()
    showTune(EXAMPLES[0])
  }

  // ---- Loop picking: tap the first bar, then the last ----

  const pickBar = (index: number) => {
    if (picking === 'first') setPicking({ from: index })
    else if (picking) {
      setPicking(null)
      const from = picking.from
      changePractice({ ...practice, loop: [Math.min(from, index), Math.max(from, index)] })
    }
  }

  const loopLabel = practice.loop
    ? practice.loop[0] === practice.loop[1]
      ? t('practice.barSingle', { n: practice.loop[0] + 1 })
      : t('practice.barRange', { from: practice.loop[0] + 1, to: practice.loop[1] + 1 })
    : null

  const readout = (() => {
    if (picking) return picking === 'first' ? t('transport.pickLoopFirst') : t('transport.pickLoopLast')
    const extras = [
      (practice.keyStep || practice.randomKeys) && position && !position.countIn
        ? t('transport.inKey', { key: noteNameFor((chart.key + shownTranspose + 12) % 12) })
        : '',
      practice.ramp && position ? t('transport.bpmValue', { bpm: liveBpm }) : '',
    ]
      .filter(Boolean)
      .join('  ')
    if (!position) {
      const rangeText = loopLabel ?? t('transport.barsCount', { count: chart.bars.filter((b) => !b.spacer).length })
      return t('transport.readoutIdle', { range: rangeText, choruses })
    }
    if (position.countIn) return t('transport.countInReadout', { count: position.countIn })
    if (position.ending) return t('transport.ending')
    // Non-breaking spaces keep each part on one line when the readout wraps on phones
    const base = t('transport.playingReadout', { chorus: position.chorus + 1, total: choruses, bar: position.measure + 1 })
    return `${base}${extras ? `  ${extras}` : ''}`
  })()

  return (
    <div
      className="app"
      data-chord-font={chordFont === 'Plain' ? 'plain' : undefined}
      data-fullscreen={fullscreen ? 'true' : undefined}
    >
      <header className="topbar">
        <a className="wordmark" href="/" aria-label={t('topbar.homeAria')}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M6 4h20l-2 11H8z" />
            <path d="M5 15h22" />
            <path d="M16 15v12M16 27l-6 3M16 27l6 3" />
          </svg>
          <span className="wordmark-name">OpenStand</span>
        </a>
        <span className="topbar-tag">{t('topbar.tagline')}</span>
        <span className="topbar-spacer" />
        {!editing && (
          <>
            <button
              className="topbar-button topbar-lab"
              aria-pressed={!!lab}
              onClick={() => (lab ? requestCloseLab() : openLab())}
              title={t('topbar.styleLabTitle')}
            >
              <span className="topbar-long">{t('topbar.styleLab')}</span>
              <span className="topbar-short">{t('topbar.styleLabShort')}</span>
            </button>
            <button className="topbar-button" onClick={() => startEditing(tune)} title={t('topbar.editTitle')}>
              {t('topbar.edit')}
            </button>
            <AddToSetlist
              tuneId={tune.id}
              tunes={tunes}
              setlists={setlists.setlists}
              onAdd={setlists.add}
              onCreateAndAdd={(name, id) => {
                setlists.create(name, id)
              }}
            />
            <Popover id="share" className="share" label={t('share.button')}>
              {(close) => (
                <div className="share-panel">
                  <button className="share-option" onClick={() => void copy(() => shareUrl(baseChart), setShareState)}>
                    <span className="share-name">
                      {shareState === 'copied'
                        ? t('share.linkCopied')
                        : shareState === 'failed'
                          ? t('share.copyFailed')
                          : t('share.copyOpenStand')}
                    </span>
                    <span className="share-desc">{t('share.copyOpenStandDesc')}</span>
                  </button>
                  <button className="share-option" onClick={() => void copy(() => irealLink([baseChart]), setIrealState)}>
                    <span className="share-name">
                      {irealState === 'copied'
                        ? t('share.linkCopied')
                        : irealState === 'failed'
                          ? t('share.copyFailed')
                          : t('share.copyIreal')}
                    </span>
                    <span className="share-desc">{t('share.copyIrealDesc')}</span>
                  </button>
                  <button
                    className="share-option"
                    onClick={() => {
                      downloadMidi(chart, resolvePlayStyle(styleId, swing), transpose, choruses, practiceOptions(practice), bpm, {
                        click: !muted.click,
                        ramp: exportRamp,
                      })
                      close()
                    }}
                  >
                    <span className="share-name">{t('share.downloadMidi')}</span>
                    <span className="share-desc">{t('share.downloadMidiDesc')}</span>
                  </button>
                  {AUDIO_EXPORT_OPTIONS.map(({ format, labelKey, descKey }) => (
                    <button
                      key={format}
                      className="share-option"
                      disabled={audioState.kind === 'rendering'}
                      onClick={() => {
                        void exportAudio(
                          format,
                          {
                            chart,
                            style: resolvePlayStyle(styleId, swing),
                            transpose,
                            choruses,
                            practice: practiceOptions(practice),
                            bpm,
                            mixer: { volumes, muted, master, masterMuted, reverb, tuning },
                            soundBank: playerRef.current?.soundBank,
                            ramp: exportRamp,
                          },
                          close,
                        )
                      }}
                    >
                      <span className="share-name">{audioExportLabel(audioState, format, t(labelKey), t)}</span>
                      <span className="share-desc">{t(descKey)}</span>
                    </button>
                  ))}
                  <button
                    className="share-option"
                    onClick={() => {
                      downloadChordPro(chart, transpose)
                      close()
                    }}
                  >
                    <span className="share-name">{t('share.downloadChordPro')}</span>
                    <span className="share-desc">{t('share.downloadChordProDesc')}</span>
                  </button>
                  <button
                    className="share-option"
                    onClick={() => {
                      downloadMusicXml(chart, transpose)
                      close()
                    }}
                  >
                    <span className="share-name">{t('share.downloadMusicXml')}</span>
                    <span className="share-desc">{t('share.downloadMusicXmlDesc')}</span>
                  </button>
                  <button
                    className="share-option"
                    onClick={() => {
                      close()
                      // Let the menu close before the print dialog takes a snapshot of the page
                      window.setTimeout(() => window.print(), 50)
                    }}
                  >
                    <span className="share-name">{t('share.print')}</span>
                    <span className="share-desc">{t('share.printDesc')}</span>
                  </button>
                  <button
                    className="share-option"
                    onClick={() => {
                      downloadChartFile(baseChart)
                      close()
                    }}
                  >
                    <span className="share-name">{t('share.saveFile')}</span>
                    <span className="share-desc">{t('share.saveFileDesc')}</span>
                  </button>
                </div>
              )}
            </Popover>
          </>
        )}
        <div className="topbar-scale" role="group" aria-label={t('topbar.chartSizeAria')}>
          <button
            type="button"
            className="topbar-button topbar-scale-button"
            aria-label={t('topbar.smallerChart')}
            title={t('topbar.smallerChartTitle', { scale: chartScale })}
            disabled={chartScale <= CHART_SCALES[0]}
            onClick={() => setChartScale((s) => stepScale(s, -1))}
          >
            A−
          </button>
          <button
            type="button"
            className="topbar-button topbar-scale-button"
            aria-label={t('topbar.largerChart')}
            title={t('topbar.largerChartTitle', { scale: chartScale })}
            disabled={chartScale >= CHART_SCALES[CHART_SCALES.length - 1]}
            onClick={() => setChartScale((s) => stepScale(s, 1))}
          >
            A+
          </button>
        </div>
        <button
          type="button"
          className="topbar-button topbar-fullscreen"
          aria-label={t('topbar.fullscreen')}
          title={t('topbar.fullscreenTitle')}
          disabled={editing}
          onClick={enterFullscreen}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.5 5.5v-3h3M10.5 2.5h3v3M2.5 10.5v3h3M13.5 10.5v3h-3" />
          </svg>
        </button>
        <ChordDisplay
          chordFont={chordFont}
          onChordFont={setChordFont}
          chordNames={chordNames}
          onChordNames={setChordNames}
          showLyrics={showLyrics}
          onShowLyrics={setShowLyrics}
          language={<LanguageSelect lang={lang} onLang={setLangState} variant="menu" />}
        />
        <button className="tunes-toggle" aria-expanded={libraryOpen} onClick={() => setLibraryOpen(!libraryOpen)}>
          {t('topbar.tunes')}
        </button>
        <a
          className="topbar-link topbar-whatsnew"
          href="https://github.com/canbmaj7/openstand/blob/main/CHANGELOG.md"
          target="_blank"
          rel="noreferrer"
        >
          {t('topbar.whatsNew')}
        </a>
        <LanguageSelect lang={lang} onLang={setLangState} />
        <a className="topbar-link topbar-github" href="https://github.com/canbmaj7/openstand" target="_blank" rel="noreferrer" aria-label="GitHub">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          <span className="topbar-link-text">GitHub</span>
        </a>
      </header>

      <div className={libraryOpen ? 'workspace library-open' : 'workspace'}>
        <Library
          tunes={tunes}
          selectedId={tune.id}
          styleOverrides={styleOverrides}
          styleNames={Object.fromEntries([
            ...STYLES.map((item) => [item.id, item.name]),
            ...myStyles.map((item) => [myStyleId(item), item.name]),
          ])}
          onSelect={selectSong}
          onImport={() => setImportOpen(true)}
          onNew={() => startEditing(null)}
          disabled={editing}
          onRemovePlaylist={(name) => {
            void removePlaylist(name)
            setTunes((all) => all.filter((t) => t.source === 'example' || t.playlist !== name))
          }}
          setlists={{
            setlists: setlists.setlists,
            openSetlistId: setlists.openSetlistId,
            activeSetlistId: setlists.activeSetlistId,
            playThrough: setlists.playThrough,
            shuffle: setlists.shuffle,
            repeat: setlists.repeat,
            onOpenSetlist: setlists.setOpenSetlistId,
            onCreate: setlists.create,
            onRename: setlists.rename,
            onDelete: setlists.remove,
            onSelectTune: setlists.selectTune,
            onMoveTune: setlists.moveTune,
            onRemoveTune: setlists.removeTuneAt,
            onTogglePlayThrough: setlists.togglePlayThrough,
            onToggleShuffle: setlists.toggleShuffle,
            onToggleRepeat: setlists.toggleRepeat,
            onAddTune: setlists.add,
          }}
        />

        <main
          ref={stageRef}
          className={['stage', editing && 'stage-editing', picking && 'stage-picking'].filter(Boolean).join(' ')}
          onClick={() => setLibraryOpen(false)}
        >
          <Chart
            chart={chart}
            style={style}
            transpose={draft ? 0 : viewTranspose}
            activeMeasure={position && position.measure >= 0 ? position.measure : null}
            activeSubstitution={
              playing
                ? (measure, chordIndex) =>
                    shouldUseSubstitution(practice.subs, chorus, measure, chordIndex, substitutionSeedRef.current)
                : undefined
            }
            beatInBar={position?.beatInBar ?? 0}
            barBeats={position?.barBeats ?? 4}
            range={picking && picking !== 'first' ? [picking.from, picking.from] : draft ? null : practice.loop}
            selectedBar={draft ? editor.editBar : null}
            selectedRange={draft ? editor.selectionRange : null}
            plain={chordFont === 'Plain'}
            chordNames={draft ? 'letters' : chordNames}
            scale={chartScale}
            fitScale={fullscreen ? fitScale : undefined}
            sheetRef={sheetRef}
            startAt={!playing ? selectedChordAt : null}
            hiddenBars={hiddenBars}
            showLyrics={draft ? true : showLyrics}
            onBarClick={draft ? editor.selectBar : picking ? pickBar : undefined}
            onChordClick={
              !draft && !picking
                ? (c, barIndex, chordIndex) => {
                    const at = `${barIndex}:${chordIndex}`
                    // Clicking the open chord again closes the helper and clears the start point
                    if (chordsOpen && selectedChordAt === at) {
                      setChordsOpen(false)
                      setSelectedChord(null)
                      setSelectedChordAt(null)
                      return
                    }
                    setSelectedChord(transposeChord(c, -viewTranspose))
                    setSelectedChordAt(at)
                    setChordsOpen(true)
                  }
                : undefined
            }
            header={draftChart ? <EditorHeader chart={draftChart} onChange={editor.commit} /> : undefined}
          />
        </main>
      </div>

      {draft && draftChart ? (
        <Editor
          chart={draftChart}
          onChange={editor.commit}
          selected={editor.editBar}
          selectionRange={editor.selectionRange}
          focusInputOnSelect={editor.focusInputOnSelect}
          focusTick={editor.focusTick}
          onSelect={(i) => editor.selectBar(i, false)}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          canPaste={editor.canPaste}
          onUndo={editor.undo}
          onRedo={editor.redo}
          onCopyBars={editor.copySelected}
          onPasteBars={editor.pasteAtSelection}
          onRegisterUncommitted={editor.registerUncommittedCheck}
          saveLabel={draft.from && draft.from.source !== 'example' ? t('editor.save') : t('editor.saveToMyTunes')}
          canDelete={!!draft.from && draft.from.source !== 'example'}
          onSave={() => void saveDraft()}
          onCancel={editor.close}
          onDelete={() => void deleteDraftTune()}
        />
      ) : (
      <>
      {lab && (
        <StyleLab
          lab={lab}
          startFromId={labStartStyleId}
          dirty={labDirty}
          confirmClose={labClosePrompt}
          onChange={(next) => {
            setLab(next)
            setLabUndo(null)
          }}
          onStartFrom={(id) => {
            setLabUndo({ lab, startStyleId: labStartStyleId })
            setLabStartStyleId(id)
            const saved = myStyles.find((m) => myStyleId(m) === id)
            setLab(saved ?? labFromStyle(getStyle(id)))
          }}
          myStyles={myStyles.map((m) => ({ id: myStyleId(m), name: m.name }))}
          isSaved={myStyles.some((m) => myStyleId(m) === myStyleId(lab))}
          onShare={() => void copy(() => styleShareUrl(lab, baseChart), setLabShare)}
          shareState={labShare}
          onDelete={() => {
            const id = myStyleId(lab)
            setMyStyles(removeMyStyle(myStyles, id))
            clearSavedStyle(id)
            setLabBaseline(lab)
            if (labReturnStyleRef.current === id) labReturnStyleRef.current = tune.chart.style
            if (labStartStyleId === id) setLabStartStyleId(lab.base)
            if (styleId === id) changeArrangement({ styleId: LAB_STYLE })
          }}
          canUndo={labUndo !== null}
          onUndo={() => {
            if (labUndo) {
              setLab(labUndo.lab)
              setLabStartStyleId(labUndo.startStyleId)
            }
            setLabUndo(null)
          }}
          step={playing ? labStep : null}
          onCopy={() => void copy(() => styleSource(styleFromLab(lab), getStyle(lab.base).name), setLabCopy)}
          copyState={labCopy}
          onSend={sendLab}
          onClose={() => requestCloseLab()}
          onSaveAndClose={() => {
            saveLab()
            const afterClose = labCloseActionRef.current
            labCloseActionRef.current = null
            closeLab(afterClose ?? undefined)
          }}
          onDiscardClose={() => {
            const afterClose = labCloseActionRef.current
            labCloseActionRef.current = null
            closeLab(afterClose ?? undefined)
          }}
          onKeepEditing={() => {
            labCloseActionRef.current = null
            setLabClosePrompt(false)
          }}
        />
      )}
      <Transport
        readiness={readiness}
        playing={playing}
        onToggle={toggle}
        position={readout}
        setlistStatus={
          setlists.activePosition
            ? `${setlists.activePosition.name} · ${setlists.activePosition.index + 1}/${setlists.activePosition.total}${
                setlists.playThrough && setlists.shuffle
                  ? t('setlist.statusShuffle')
                  : setlists.playThrough && setlists.repeat
                    ? t('setlist.statusRepeat')
                    : ''
              }`
            : null
        }
        notice={notice}
        styleId={styleId}
        extraStyles={[
          ...(lab
            ? [{ id: LAB_STYLE, name: t('styleLab.activeSuffix', { name: lab.name.trim() || t('styleLab.defaultName') }) }]
            : []),
          ...myStyles.map((m) => ({ id: myStyleId(m), name: m.name })),
        ]}
        onStyle={(id) => {
          const nextBpm = resolveStyle(id).tempo.default
          bpmRef.current = nextBpm
          setBpm(nextBpm)
          changeArrangement({ styleId: id })
        }}
        keyPc={keyPc}
        onKey={(pc) => changeArrangement({ transpose: offsetToKey(chart.key, pc) })}
        mode={mode}
        originalMinor={tune.chart.minor}
        onMode={changeMode}
        instrument={instrument}
        onInstrument={setInstrument}
        bpm={bpm}
        bpmRange={BPM_RANGE}
        onBpm={changeBpm}
        onTapTempo={tapTempo}
        choruses={choruses}
        maxChoruses={MAX_CHORUSES}
        onChoruses={(n) => changeArrangement({ choruses: n })}
        hasTuneSettings={Boolean(tuneSettings[tune.id])}
        onResetTune={resetTune}
        onExitFullscreen={exitFullscreen}
      >
        <Practice
          chart={chart}
          settings={practice}
          onChange={changePractice}
          onPickLoop={() => setPicking('first')}
          hideChords={hideChords}
          onHideChords={setHideChords}
          swing={swing}
          styleSwing={style.swing}
          swingDisabled={styleId === LAB_STYLE}
          onSwing={(nextSwing) => changeArrangement({ swing: nextSwing })}
        />
        <ChordHelper
          chord={shownChord}
          tuneChords={tuneChords}
          keyPc={shownKeyPc}
          following={selectedChord === null}
          onFollowChange={(follow) => {
            setSelectedChord(follow ? null : transposeChord(shownChord, -viewTranspose))
            setSelectedChordAt(null)
          }}
          onPickChord={(c) => {
            setSelectedChord(transposeChord(c, -viewTranspose))
            setSelectedChordAt(null)
          }}
          open={chordsOpen}
          onOpenChange={setChordsOpen}
          canAudition={readiness.kind === 'ready' && !playing}
          onAudition={(c, scale) => void audition(c, scale)}
        />
        <Mixer
          labels={{
            bass: t('mixer.part.bass'),
            comp: t(compLabelKey(style.comp.program)),
            drums: t('mixer.part.drums'),
            click: t('mixer.part.click'),
          }}
          volumes={volumes}
          muted={muted}
          sounds={sounds}
          onVolume={(part, v) => setVolumes((all) => ({ ...all, [part]: v }))}
          onMute={(part) => setMuted((all) => ({ ...all, [part]: !all[part] }))}
          onSound={(part, program) => {
            setSounds({ ...soundsRef.current, [part]: program })
            changeArrangement({})
          }}
          master={master}
          masterMuted={masterMuted}
          onMaster={setMaster}
          onMasterMute={() => setMasterMuted((m) => !m)}
          reverb={reverb}
          onReverb={setReverb}
          tuning={tuning}
          onTuning={setTuning}
          sync={latencyOffset}
          onSync={setLatencyOffset}
          level={outputLevel}
        />
      </Transport>
      </>
      )}

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={importText}
        onBackup={() => downloadBackup(tunes, setlists.setlists, myStyles)}
      />
    </div>
  )
}
