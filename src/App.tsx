import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { setUpdateBusyCheck } from './appUpdates'
import { DEFAULT_MUTED, DEFAULT_VOLUMES, loadMuted, loadVolumes, saveMuted, saveVolumes } from './audio/mixerState'
import type { Player } from './audio/player'
import { DEFAULT_REVERB, loadReverb, REVERB_KEY } from './audio/reverb'
import { DEFAULT_A4, loadTuning, saveTuning } from './audio/tuning'
import { atTempo } from './engine/byTempo'
import { arrange, BASE_BPM, CHANNELS, type Part } from './engine/arrange'
import { auditionMidi } from './engine/audition'
import { warmUpMidi } from './engine/warmup'
import { fetchSounds, openingFiles, throughLostConnections } from './audio/soundBank'
import { canEndThisChorus, chorusKeyOffset, shouldUseSubstitution, type BarLength, type Timeline } from './engine/timeline'
import { parseBackup } from './formats/backup'
import { parseChartFile } from './formats/chartFile'
import { looksLikeChordPro, parseChordPro } from './formats/chordproRead'
import { looksLikeMusicXml, parseMusicXml } from './formats/musicxmlRead'
import { parseIrealLinks } from './formats/ireal'
import { irealForumCode, irealLink } from './formats/irealWrite'
import { loadLang, saveLang, setLang, t as say, useT, type Lang, type TranslationKey } from './i18n'
import { reportError } from './errorReports'
import { chartFromHash, isShareHash, labFromHash, sessionFromHash, setlistFromHash, shareUrl, styleShareUrl } from './formats/share'
import { makeSession, type Session } from './formats/session'
import { addTunes, emptyTrash, keepVersion, loadTrash, loadTunes, removePlaylist, removeTunes, restoreBackup, restoreTrash, saveTune, type TrashedTune } from './library/db'
import { onOtherTab } from './library/otherTabs'
import { addRecent, loadRecents, RECENTS_KEY } from './library/recents'
import { loadMyStyles, MY_STYLES_KEY, myStyleId, removeMyStyle, saveMyStyle } from './library/myStyles'
import { TUNE_SETTINGS_KEY, BPM_RANGE, clampBpm, DEFAULT_CHORUSES, MAX_CHORUSES, type TuneSettings } from './library/tuneSettings'
import { transposeChord, type Chord, keyName, spellingKey } from './music/chords'
import { sectionLabel } from './music/sections'
import { hiddenFraction, hideOrder, isBarHidden, loadHideChords, saveHideChords, type HideChords } from './music/hideChords'
import { findTwoFives } from './music/findChords'
import { distinctChords } from './music/tuneChords'
import { withSwing } from './music/swingFeel'
import { emptyChart } from './music/edit'
import { CHORD_FONT_KEY, loadChordFont, type ChordFont } from './music/chordText'
import { loadChordNames, saveChordNames, type ChordNames } from './music/degrees'
import { backingMuted, backingOf, loadPlayer, playerSetup, savePlayer, type Backing, type PlayerInstrument } from './music/player'
import { isInstrumentId, viewOffset, type InstrumentId } from './music/instrument'
import { stepAt, tuneSteps } from './music/guitarPath'
import { EXERCISES } from './music/exercises'
import type { Tune } from './music/songs'
import { OPENING_TUNE } from './library/openingTune'
import { FAVORITES_KEY, KNOWN_KEY, loadFavorites, loadKnown, mark, saveFavorites, saveKnown } from './library/favorites'
import { browserLang, isFirstVisit, saveWelcomed } from './library/firstVisit'
import { recallStartTunes, rememberStartTunes, startTunes } from './library/startTunes'
import { isLibraryTune, loadTuneLibrary, recallLibraryTune, rememberLibraryTune, withoutImported } from './library/tuneLibrary'

const BUILTIN_TUNES: Tune[] = EXERCISES
import { playsBossaGuitar } from './engine/bossaGuitar'
import { inTwo } from './styles/inTwo'
import { getStyle, STYLES, type StyleDefinition } from './styles'
import { labFromStyle, styleFromLab, styleSource, labId, STEPS_PER_BEAT, type LabStyle } from './styles/lab'
import { DEFAULT_SOUNDS, loadSounds, saveSounds, withSounds, type SoundChoice, type SoundPart } from './styles/sounds'
import { Chart } from './ui/Chart'
import { loadShowMelody, saveShowMelody } from './ui/melodySetting'
import { loadShowLyrics, saveShowLyrics } from './ui/lyricsSetting'
import { useBackButton } from './ui/useBackButton'
import { dropDraft, keepDraft, loadDrafts, type SavedDraft } from './library/drafts'
import { useLibraryMenu } from './ui/useLibraryMenu'
import { loadOpen, saveOpen } from './ui/listOpen'
import { PhoneTopBar } from './ui/PhoneTopBar'
import { StartPage } from './ui/StartPage'
import { beginsAtStart, savePlace } from './ui/startPlace'
import { HistoryDialog } from './ui/HistoryDialog'
import { SideEdge } from './ui/SideEdge'
import { PANEL_WIDTH, USUAL_PANEL_WIDTH } from './ui/sideWidth'
import { ShortcutsDialog } from './ui/ShortcutsDialog'
import { WelcomeDialog } from './ui/WelcomeDialog'
import { WhatsNewDialog } from './ui/WhatsNewDialog'
import { StatusBar } from './ui/StatusBar'
import { TopBar } from './ui/TopBar'
import { loadChordsPinned } from './ui/chordsPin'
import { ChordHelper } from './ui/ChordHelper'
import { downloadBackup } from './ui/download'
import { useAudioExport } from './ui/useAudioExport'
import { ShareMenu } from './ui/ShareMenu'
import { Editor } from './ui/Editor'
import { useEditorHistory } from './ui/useEditorHistory'
import { FullscreenBar } from './ui/FullscreenBar'
import { ImportDialog, type ImportResult } from './ui/ImportDialog'
import type { ClickBeats, ClickSound } from './engine/click'
import { loadCountInSound, saveCountInSound } from './audio/countInSound'
import type { NoteEvent } from './engine/events'
import { heardAt } from './ui/bandHeard'
import { bandRoll, type BandRoll } from './ui/bandRoll'
import { ChartLookContext, DEFAULT_LOOK, loadLook, saveLook } from './ui/chartLook'
import { TuneNote } from './ui/TuneNote'
import { send } from './ui/sendTo'
import { loadTuneNotes } from './library/tuneNotes'
import { loadClickSound, saveClickSound } from './audio/clickSound'
import { holdLockScreen, leaveLockScreen, onInterrupted } from './audio/lockScreen'
import { loadWakeDelay, saveWakeDelay } from './audio/wakeDelay'
import { loadClickBeats, saveClickBeats } from './audio/clickBeats'
import { Library, type LibraryTab } from './ui/Library'
import { PlayBar, PlayPanel, type DeskProps, type PlayPanelProps } from './ui/PlayPanel'
import { PhoneChrome } from './ui/PhoneChrome'
import { PhoneNowPlaying } from './ui/PhoneNowPlaying'
import type { PhoneSheetTab } from './ui/PhoneSheet'
import type { ModeOption, Readiness } from './ui/playbackTypes'
import { SettingsDialog } from './ui/SettingsDialog'
import { useKeepAwake } from './ui/useKeepAwake'
import { useLockScreen } from './ui/useLockScreen'
import { usePracticeLog } from './ui/usePracticeLog'
import { useSetlists } from './ui/useSetlists'
import './ui/phoneLayout.css'
import './ui/phoneLibrary.css'
import './ui/phoneSheet.css'
import './ui/phoneTopBar.css'
import {
  chorusBpm,
  loadCountIn,
  loadSubstitutions,
  newSubstitutionSeed,
  NO_PRACTICE,
  practiceOptions,
  saveCountIn,
  saveSubstitutions,
  roundsFor,
  startBeatFor,
  type PracticeSettings,
} from './music/practice'
import { createTapTempo, type TapTempo } from './music/tapTempo'
import { PrintDialog } from './ui/PrintDialog'
import { TuneMenuButton, type TuneActions } from './ui/TuneMenu'
import { reportUrl } from './ui/reportChord'
import type { PrintItem } from './ui/PrintPages'
import { StyleLab } from './ui/StyleLab'
import { switchMode } from './music/mode'
import { useTuneSettings } from './ui/useTuneSettings'
import { DEFAULT_CHART_SCALE, loadChartScale, saveChartScale, stepScale, type ChartScale } from './ui/chartScale'
import { applyTheme, DEFAULT_ACCENT, DEFAULT_THEME, loadAccent, loadTheme, saveAccent, saveTheme, type AccentColor, type ThemeMode } from './ui/themeSetting'
import { resetKeys } from './ui/ownKeys'
import { handlePracticeShortcut, isChordInputElement, isTextInputElement, type PracticeShortcuts } from './ui/shortcuts'
import { useMidiPedal } from './ui/useMidiPedal'
import { SheetMusicPages } from './ui/SheetMusicPages'
import { SheetMusicPanel } from './ui/SheetMusicPanel'
import { TakesPanel } from './ui/TakesPanel'
import { useDragLoop } from './ui/useDragLoop'
import { useFileDrop } from './ui/useFileDrop'
import { slideIn, useSwipe } from './ui/useSwipe'
import { useSheetMusic } from './ui/useSheetMusic'
import { useTakes } from './ui/useTakes'
import { useFitScale } from './ui/useFitScale'
import { useSheetFit } from './ui/useSheetFit'
import { useFullscreen } from './ui/useFullscreen'
import { useWideLayout } from './ui/useWideLayout'
import { getScrollTarget, pageTurn, readScrollMetrics, scrollForNewTune } from './ui/pageTurn'

import { firstChord, playingChord, positionAt, type Position, sameMoment } from './ui/playbackPosition'

interface ArrangeOptions {
  styleId: string
  transpose: number
  choruses: number
  practice: PracticeSettings
  swing?: number
  barLength: BarLength
}

// Keeps the transposition within -5..+6 so the band's register doesn't drift
const offsetToKey = (from: number, to: number) => ((to - from + 17) % 12) - 5

// The comp instrument is named after the style's General MIDI program
const LAST_TUNE = 'openstand:last-tune'

/** Whether another tune than the opening one is about to be opened: from a link, or the one played last. */
function opensAnotherTune(): boolean {
  try {
    const last = localStorage.getItem(LAST_TUNE)
    return Boolean(window.location.hash) || (last !== null && last !== OPENING_TUNE.id)
  } catch {
    return false
  }
}

const MASTER_KEY = 'openstand:master-volume'
const LATENCY_KEY = 'openstand:latency-offset'
const INSTRUMENT_KEY = 'openstand:instrument'
const LAB_STYLE = 'lab' // style id used while the lab is open

const isKnownStyle = (id: string | undefined, mine: LabStyle[]): id is string =>
  Boolean(id && (STYLES.some((style) => style.id === id) || mine.some((style) => myStyleId(style) === id)))

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

const LOST_TOO_OFTEN = 5 // downloads cut off in a row
const noteNameFor = (pc: number, minor = false) => keyName(pc, minor).replace('b', '♭').replace('#', '♯')

// Two guitars, when the player gives the first part the sound of the second
const secondLabel = (first: string, second: string) => (first === second ? `${second} 2` : second)
const compLabelKey = (program: number): TranslationKey => (program >= 24 && program <= 31 ? 'mixer.part.guitar' : program >= 16 && program <= 20 ? 'mixer.part.organ' : program >= 48 && program <= 51 ? 'mixer.part.strings' : 'mixer.part.piano')

export default function App() {
  const t = useT()
  const playerRef = useRef<Player | null>(null)
  const stageRef = useRef<HTMLElement | null>(null)
  const sheetRef = useRef<HTMLElement | null>(null)
  const timelineRef = useRef<Timeline | null>(null)
  const bandRef = useRef<readonly NoteEvent[]>([])
  // What the roll shows: the arrangement being played, or until something changes the last one, or one written to be read
  const rollRef = useRef<{ made: readonly unknown[]; band: readonly NoteEvent[]; roll: BandRoll } | null>(null)
  const tapTempoRef = useRef<TapTempo | null>(null)
  const pointerFocusedButtonRef = useRef<HTMLElement | null>(null)
  const pendingTurnScrollRef = useRef<1 | -1 | null>(null)
  const substitutionSeedRef = useRef(0)
  const userStoppedRef = useRef(false)
  const previewingRef = useRef(false)
  const auditionSeqRef = useRef(0)
  const cancelAutoPlayRef = useRef<() => void>(() => {})
  const editingRef = useRef(false)
  const onTrackEndedRef = useRef<() => void>(() => {})
  const startNextRef = useRef<() => void>(() => {})

  const [readiness, setReadiness] = useState<Readiness>({ kind: 'loading', progress: 0 })
  const [awaited, setAwaited] = useState<Player['awaited']>(null) // the sounds the tune on the stand still waits for
  const [queued, setQueued] = useState(false) // play was pressed before they were in
  const queueRef = useRef<() => void>(() => {})
  const toggleRef = useRef<() => void>(() => {})
  const startRef = useRef<(opts: ArrangeOptions, fromSeconds?: number, chartToUse?: Tune['chart'], startAt?: string | null, last?: number | null) => Promise<void>>(async () => {})
  const [ownRead, setOwnRead] = useState(false)
  const [returning] = useState(opensAnotherTune) // until it is read, the opening tune is not shown in its place
  const [ownTunes, setTunes] = useState<Tune[]>(BUILTIN_TUNES) // exercises and everything saved in this browser
  const [tuneLibrary, setTuneLibrary] = useState<Tune[]>(() => {
    const last = recallLibraryTune()
    return last.length ? last : [OPENING_TUNE]
  })
  const [startOnes] = useState(recallStartTunes) // those of the start page, until the library brings them
  const tunes = useMemo(() => {
    const known = [...ownTunes, ...tuneLibrary]
    const ids = new Set(known.map((t) => t.id))
    return [...known, ...startOnes.filter((t) => !ids.has(t.id))]
  }, [ownTunes, tuneLibrary, startOnes])
  // Only the list leaves doubles out: a setlist may still hold the library's copy
  const listedTunes = useMemo(() => [...ownTunes, ...withoutImported(tuneLibrary, ownTunes)], [ownTunes, tuneLibrary])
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
    adopt: adoptSavedTunes,
  } = useTuneSettings()
  const initialTune = OPENING_TUNE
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
  const [labStartStyleId, setLabStartStyleId] = useState(OPENING_TUNE.chart.style)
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
  const [iPlay, setIPlay] = useState(loadPlayer)
  const [bpm, setBpm] = useState(() => initialSaved?.bpm ?? initialTune.chart.bpm)
  const bpmRef = useRef(bpm)
  useEffect(() => {
    bpmRef.current = bpm
  }, [bpm])
  const [importOpen, setImportOpen] = useState(false)
  const [asked, setAsked] = useState<'history' | 'find' | 'news' | 'keys' | null>(null)
  const [panelWidth, setPanelWidth] = useState(PANEL_WIDTH.load)
  const [offered, setOffered] = useState('') // charts from the forum, to choose from
  const [printing, setPrinting] = useState<{ title: string; items: PrintItem[] } | null>(null)
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [choruses, setChoruses] = useState(() => initialSaved?.choruses ?? DEFAULT_CHORUSES)
  const arrangedBpmRef = useRef(0) // the tempo the band was asked to play at
  const [swing, setSwing] = useState<number | undefined>(() => initialSaved?.swing)
  const [barLength, setBarLength] = useState<BarLength>(() => initialSaved?.barLength ?? 'normal')
  const endlessRef = useRef(false)
  const [lastRound, setLastRound] = useState<number | null>(null)
  const chorusesRef = useRef(choruses)
  useEffect(() => {
    chorusesRef.current = choruses
  }, [choruses])
  const [playing, setPlaying] = useState(false)
  const [heldAt, setHeldAt] = useState<Position | null>(null) // the same as a place in the tune
  const [pausedAt, setPausedAt] = useState<number | null>(null) // where the band waits, in seconds of the arrangement
  const [timelineBarCount, setTimelineBarCount] = useState(0)
  const [position, setPosition] = useState<Position | null>(null)
  const [helperPosition, setHelperPosition] = useState<Position | null>(null)
  const [clickBeats, setClickBeats] = useState<ClickBeats>(loadClickBeats)
  const clickBeatsRef = useRef(clickBeats)
  const [favorites, setFavorites] = useState<string[]>(loadFavorites)
  const [known, setKnown] = useState<string[]>(loadKnown)
  const [recents, setRecents] = useState<string[]>(loadRecents)
  const [trash, setTrash] = useState<TrashedTune[]>([])
  const reloadTrash = useCallback(() => void loadTrash().then(setTrash), [])
  useEffect(reloadTrash, [reloadTrash])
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
  const [notice, setNoticeText] = useState<string | null>(null)
  const [noticeIsNews, setNoticeIsNews] = useState(false) // something done, not something wrong
  const setNotice = useCallback((text: string | null, news = false) => {
    setNoticeText(text)
    setNoticeIsNews(news)
  }, [])
  const outputLevel = useCallback(() => playerRef.current?.level() ?? { peak: -100, rms: -100 }, [])
  const [practice, setPractice] = useState<PracticeSettings>(() => ({
    ...NO_PRACTICE,
    subs: loadSubstitutions(),
    countIn: loadCountIn(),
  }))
  const [hideChords, setHideChords] = useState<HideChords>(loadHideChords)
  const hideChordsRef = useRef(hideChords)
  const [picking, setPicking] = useState<null | 'first' | { from: number }>(null)
  const [loopStart, setLoopStart] = useState<number | null>(null) // marked while playing, waiting for the end
  const [selectedChord, setSelectedChord] = useState<(Chord & { seen?: { spelled: Chord['spelled']; at: number } }) | null>(null)
  const [selectedChordAt, setSelectedChordAt] = useState<string | null>(null)
  const [chordsOpen, setChordsOpen] = useState(false)
  const editor = useEditorHistory()
  const draft = editor.draft
  const draftChart = editor.chart
  const { fullscreen, enter: enterFullscreen, exit: exitFullscreen, toggle: toggleFullscreen } = useFullscreen(draft !== null)
  const [irealState, setIrealState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [forumState, setForumState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [sessionState, setSessionState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const { audioState, exportAudio } = useAudioExport()
  const [mode, setMode] = useState<ModeOption>('original')
  const [chordFont, setChordFont] = useState<ChordFont>(loadChordFont)
  const [chordNames, setChordNames] = useState<ChordNames>(loadChordNames)
  const [look, setLook] = useState(loadLook)
  const [countInSound, setCountInSound] = useState(loadCountInSound)
  const countInSoundRef = useRef(countInSound)
  const [clickSound, setClickSound] = useState(loadClickSound)
  const clickSoundRef = useRef(clickSound)
  const [showLyrics, setShowLyrics] = useState(loadShowLyrics)
  const [showMelody, setShowMelody] = useState(loadShowMelody)
  // A first visit that opens on the start page, and not on a chart someone shared
  const [welcome, setWelcome] = useState(() => beginsAtStart() && !window.location.hash && isFirstVisit())
  const [lang, setLangState] = useState<Lang>(() => (welcome && browserLang(navigator.languages)) || loadLang())
  const [chartScale, setChartScale] = useState<ChartScale>(loadChartScale)
  const [theme, setTheme] = useState<ThemeMode>(loadTheme)
  const [accent, setAccent] = useState<AccentColor>(loadAccent)
  const [settingsOpen, setSettingsOpen] = useState<boolean | 'player'>(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('tunes')
  const [phoneSheet, setPhoneSheet] = useState<PhoneSheetTab | null>(null)
  const wide = useWideLayout()
  const libraryMenu = useLibraryMenu()
  const [listOpen, setListOpen] = useState(() => loadOpen('tune-list'))
  const [panelOpen, setPanelOpen] = useState(() => loadOpen('play-panel'))
  const showPanel = (open: boolean) => {
    setPanelOpen(open)
    saveOpen('play-panel', open)
  }
  const showList = (open: boolean) => {
    setListOpen(open)
    saveOpen('tune-list', open)
  }
  // The start page is for a wide screen; whatever puts a tune on the stand leaves it
  const [home, setHome] = useState(() => beginsAtStart() && !window.location.hash)
  if (home && (!wide || playing || draft || lab)) setHome(false)
  const atStart = home && wide
  // Where the editor and the style lab were opened from, and where leaving them goes
  const [homeAfter, setHomeAfter] = useState(false)
  const startsHome = home || (homeAfter && (draft !== null || lab !== null))
  useEffect(() => savePlace(startsHome), [startsHome])
  const [drafts, setDrafts] = useState(loadDrafts)
  const [draftId, setDraftId] = useState('')
  const [resumed, setResumed] = useState(false)
  const styleNames = useMemo<Record<string, string>>(
    () =>
      Object.fromEntries([
        ...STYLES.map((item) => [item.id, item.name]),
        ...myStyles.map((item) => [myStyleId(item), item.name]),
      ]),
    [myStyles],
  )
  useKeepAwake(playing)

  const tune = useMemo(() => tunes.find((t) => t.id === songId) ?? OPENING_TUNE, [songId, tunes])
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
  // "Until stopped" has no last chorus until the player asks for it
  useEffect(() => {
    endlessRef.current = Boolean(practice.endless)
  }, [practice.endless])
  const rounds = practice.endless ? (lastRound ?? Infinity) : choruses
  const chorus = position ? Math.min(position.chorus, rounds - 1) : 0
  const shownTranspose = playing ? chorusKeyOffset(practice, chorus, transpose) : transpose
  const viewTranspose = shownTranspose + viewOffset(instrument)
  const shownKeyPc = (chart.key + viewTranspose + 12) % 12
  const liveBpm = draftChart ? draftChart.bpm : chorusBpm(bpm, practice.ramp, practice.rampEvery, playing ? chorus : 0, practice.rampBack && !practice.endless ? choruses : undefined, practice.rampTop)
  const { log: practiceLog, reload: reloadPracticeLog } = usePracticeLog({
    playing: playing && !draft,
    tuneId: tune.id,
    bpm: liveBpm,
    key: (chart.key + shownTranspose + 120) % 12,
    chorus: position?.ending ? position.chorus : chorus,
    looping: !!practice.loop,
  })
  const sheetMusic = useSheetMusic(tune.id)
  const takes = useTakes({ player: () => playerRef.current, playing, tuneId: tune.id, title: chart.title, bpm })
  // On a phone or an upright tablet a tune that leaves room is drawn larger, and a long one scrolls
  const fittingNarrow = !wide && !fullscreen && !draft && !(sheetMusic.sheet && sheetMusic.shown && !picking)
  const fitScale = useFitScale({
    active: fullscreen || fittingNarrow,
    max: fullscreen ? undefined : 1.3,
    anyWidth: !fullscreen,
    stageRef,
    sheetRef,
    deps: [chart, viewTranspose, chartScale, chordNames, chordFont, showLyrics, showMelody, style.name, lang],
  })
  const fitting = wide && !fullscreen && !(sheetMusic.sheet && sheetMusic.shown && !draft && !picking)
  useSheetFit({
    active: fitting,
    writing: Boolean(draft),
    stageRef,
    sheetRef,
    deps: [chart, viewTranspose, chordNames, chordFont, showLyrics, showMelody, style.name, lang, atStart],
  })
  const exportRamp = practice.ramp !== 0 ? { bpm: practice.ramp, every: practice.rampEvery, ...(practice.rampBack ? { back: true } : {}), ...(practice.rampTop ? { top: practice.rampTop } : {}) } : undefined
  const barsToHide = useMemo(() => hideOrder(chart), [chart])
  const barsToHideRef = useRef(barsToHide)
  useEffect(() => {
    barsToHideRef.current = barsToHide
  }, [barsToHide])
  // A tap looks at a hidden bar; the next chorus hides it again
  const lookedAt = `${tune.id}:${chorus}`
  const [looked, setLooked] = useState<{ at: string; bars: number[] }>({ at: '', bars: [] })
  const seen = looked.at === lookedAt ? looked.bars : []
  // With the chords hidden, the section to come is named one beat ahead
  const nextSection =
    hideChords !== 'off' && position && position.measure >= 0 && position.nextMeasure !== undefined && position.barBeats - position.beatInBar <= 1
      ? chart.bars[position.nextMeasure]?.section
      : undefined
  const hiddenBars = !draft && playing && hideChords !== 'off' ? (i: number) => !seen.includes(i) && isBarHidden(barsToHide, i, hiddenFraction(hideChords, chorus)) : undefined
  const keptChord = (c: Chord) => ({ ...transposeChord(c, -viewTranspose), seen: { spelled: c.spelled, at: viewTranspose } })
  const shownChord = selectedChord
    ? {
        ...transposeChord(selectedChord, viewTranspose),
        // Named as it was on the sheet, until the tune is moved to another key
        ...(selectedChord.seen?.at === viewTranspose && selectedChord.seen.spelled ? { spelled: selectedChord.seen.spelled } : {}),
      }
    : (playing && helperPosition?.slotChord ? transposeChord(helperPosition.slotChord, viewOffset(instrument)) : null) ??
      (playing ? playingChord(chart, helperPosition, viewTranspose) : null) ??
      firstChord(chart, viewTranspose)
  const tuneChords = useMemo(() => distinctChords(chart, viewTranspose), [chart, viewTranspose])
  const steps = useMemo(() => tuneSteps(chart, viewTranspose), [chart, viewTranspose])
  const playingStep =
    playing && helperPosition && helperPosition.measure >= 0 && !helperPosition.ending
      ? stepAt(steps, helperPosition.measure, helperPosition.barBeats > 0 ? helperPosition.beatInBar / helperPosition.barBeats : 0)
      : -1
  const twoFives = useMemo(
    () => findTwoFives(chart).map((p) => ({ ...p, chords: p.chords.map((c) => transposeChord(c, viewTranspose)) })),
    [chart, viewTranspose],
  )

  useEffect(() => {
    // The effect may run twice (StrictMode); a discarded player must not update the UI
    let active = true
    let player: Player | null = null

    // The sounds of the style on screen come first (with the saved sound choices, so a chosen bass,
    // comping sound or kit is ready too), while the player itself is still on its way
    const first = getStyle(styleRef.current)
    const opening = warmUpMidi(withSounds(first, soundsRef.current))
    const stop = new AbortController()
    const sounds = openingFiles(opening).then((names) =>
      throughLostConnections(
        () => fetchSounds(names, { signal: stop.signal, onProgress: (progress) => active && setReadiness({ kind: 'loading', progress }) }),
        (times) => {
          if (!active) return
          setReadiness({ kind: 'error', message: say('audio.connectionLost') })
          // Once is a phone being a phone; again and again, with the page on screen, is something to look into
          if (times === LOST_TOO_OFTEN && document.visibilityState === 'visible' && navigator.onLine) reportError(new Error('Sounds cannot be downloaded'), 'sound bank')
        },
        stop.signal,
      ),
    )
    sounds.catch(() => {}) // reported below, where the player waits for them

    void (async () => {
      try {
        const module = (await import('./audio/player')) as typeof import('./audio/player') | undefined
        // Nothing comes back when the page is about to reload into a new version (see appUpdates.ts)
        if (!active || !module) return
        player = new module.Player()
        playerRef.current = player
        player.onSounds = () => {
          const now = player?.awaited ?? null
          const next = now && { ...now, progress: Math.round(now.progress * 100) / 100 }
          if (active) setAwaited((before) => (before && next && before.progress === next.progress && before.trouble === next.trouble ? before : next))
        }
        player.onEnded = () => {
          if (previewingRef.current) {
            previewingRef.current = false
            return
          }
          setPlaying(false)
          setPosition(null)
          setHelperPosition(null)
          if (!userStoppedRef.current && !editingRef.current) onTrackEndedRef.current()
        }
        await player.init(sounds)
        if (!active) return
        setReadiness({ kind: 'ready' })
        // In the background: decode those sounds, bring the other instruments, then decode them too
        const ready = player
        void ready
          .warmUp([opening])
          .then(() => ready.loadRest())
          .then(() => ready.warmUp([first, ...STYLES.filter((s) => s !== first)].map((s) => warmUpMidi(withSounds(s, soundsRef.current)))))
          .catch(() => {}) // offline: a tune that needs a missing sound asks for it again
      } catch (err: unknown) {
        if (!active) return
        setReadiness({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
        if (!player || player.supported) reportError(err, 'sound bank')
      }
    })()

    return () => {
      active = false
      stop.abort()
      if (player) {
        if (playerRef.current === player) playerRef.current = null
        void player.dispose()
      }
    }
  }, [])

  // Mixer settings: saved when they change, and applied to the player when it is ready.
  // Saving stays out of the effects that wait for the player, so the player becoming ready
  // never writes the settings again (over a newer value from another tab, for example).
  const [wakeDelay, setWakeDelay] = useState(loadWakeDelay)
  useEffect(() => {
    playerRef.current?.setWakeDelay(wakeDelay)
  }, [wakeDelay, readiness.kind])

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
    void setLang(lang)
  }, [lang])

  useEffect(() => {
    saveChartScale(chartScale)
  }, [chartScale])

  useEffect(() => {
    saveTheme(theme)
    saveAccent(accent)
    applyTheme(theme, accent)
  }, [theme, accent])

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

  // The sounds of the tune on the stand come before those of the other styles
  const draftStyle = draftChart?.style
  useEffect(() => {
    if (readiness.kind === 'ready') playerRef.current?.want(warmUpMidi(style))
    // The style itself is made anew with every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readiness.kind, styleId, draftStyle, lab, myStyles, sounds])

  // Play was pressed too early: the band starts by itself once the sounds are in
  useEffect(() => {
    if (!queued || readiness.kind !== 'ready' || awaited) return
    const timer = window.setTimeout(() => {
      if (playerRef.current?.awaited) return
      setQueued(false)
      queueRef.current()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [queued, readiness.kind, awaited])

  const shownReadiness: Readiness =
    readiness.kind === 'loading' ? { ...readiness, queued }
    : readiness.kind === 'error' || playing || !awaited ? readiness
    : awaited.trouble ? { kind: 'error', message: awaited.trouble }
    : { kind: 'loading', progress: awaited.progress, queued }

  const start = async (opts: ArrangeOptions, fromSeconds = 0, chartToUse = chart, startAt: string | null = null, last: number | null = null) => {
    // Asked again when it can be, with the settings as they are by then
    const queue = () => {
      queueRef.current = draft ? () => void startRef.current(opts, fromSeconds, chartToUse, startAt, last) : () => toggleRef.current()
      setQueued(true)
    }
    if (readiness.kind === 'loading') return queue()
    const player = playerRef.current
    if (!player || readiness.kind === 'error') return
    auditionSeqRef.current += 1
    if (previewingRef.current) {
      previewingRef.current = false
      player.stop()
    }
    cancelAutoPlayRef.current()
    userStoppedRef.current = false
    holdLockScreen()
    setNotice(null)
    setPausedAt(null)
    setLastRound(last)
    const { midi, timeline, band } = arrange(
      chartToUse,
      resolvePlayStyle(opts.styleId, opts.swing),
      opts.transpose,
      last ?? roundsFor(chartToUse, opts.practice, opts.choruses),
      practiceOptions(opts.practice, substitutionSeedRef.current, opts.barLength),
      undefined,
      { click: true, clickBeats: clickBeatsRef.current, clickSound: clickSoundRef.current, countInSound: countInSoundRef.current, countInApart: true, tempo: liveBpm },
    )
    arrangedBpmRef.current = liveBpm
    timelineRef.current = timeline
    bandRef.current = band
    setTimelineBarCount(timeline.bars.length)

    if (!playing) {
      // This arrangement may ask for more than the style does, such as strings
      player.want(midi)
      if (player.awaited) {
        leaveLockScreen()
        if (fromSeconds) setPausedAt(fromSeconds)
        return queue()
      }
    }

    let offsetSeconds = fromSeconds
    if (startAt && !opts.practice.loop) {
      const [barStr, chordStr] = startAt.split(':')
      const startBeat = startBeatFor(timeline, Number(barStr), Number(chordStr), chartToUse)
      // When starting from a selected chord, count-in is skipped and playback begins directly at the chord.
      offsetSeconds = (startBeat * 60) / BASE_BPM
    }

    try {
      if (!(await player.play(midi, offsetSeconds))) {
        leaveLockScreen()
        return
      }
      player.setRate(liveBpm / BASE_BPM)
      setPlaying(true)
    } catch (err) {
      leaveLockScreen()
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
    setQueued(false)
    setPausedAt(null)
    setPosition(null)
    setHelperPosition(null)
  }, [])

  const pause = () => {
    const at = playerRef.current?.position ?? 0
    setHeldAt(position)
    stop()
    setPausedAt(at)
  }

  const audition = async (chord: Chord, scale?: number[], notes?: number[]) => {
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
      notes: notes?.map((note) => note - viewOffset(instrument)),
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
    // Fewer choruses than have been played: the one being played becomes the last
    const played = playing && position && patch.choruses && !practice.endless && !practice.loop ? position.chorus + (canEndThisChorus(chart, null, position.measure, position.chorus === 0) ? 1 : 2) : 0
    if (patch.choruses && position && patch.choruses < played && patch.choruses <= position.chorus + 1) patch = { ...patch, choruses: played }
    const next = { styleId, transpose, choruses, practice, swing, barLength, ...patch }
    setStyleId(next.styleId)
    setTranspose(next.transpose)
    setChoruses(next.choruses)
    setPractice(next.practice)
    setSwing(next.swing)
    setBarLength(next.barLength)
    const settingsPatch: Partial<TuneSettings> = {}
    if (patch.styleId && patch.styleId !== LAB_STYLE) settingsPatch.style = patch.styleId
    if (patch.transpose !== undefined) settingsPatch.transpose = patch.transpose
    if (patch.choruses !== undefined) settingsPatch.choruses = patch.choruses
    if ('swing' in patch) settingsPatch.swing = patch.swing
    if (patch.barLength !== undefined) settingsPatch.barLength = patch.barLength
    if (Object.keys(settingsPatch).length > 0) {
      updateSavedTune(tune.id, settingsPatch, { style: tune.chart.style, bpm: tune.chart.bpm })
    }
    const player = playerRef.current
    const loopChanged = String(next.practice.loop) !== String(practice.loop)
    if (playing && player) void start(next, loopChanged ? 0 : player.position)
    else if (loopChanged) setPausedAt(null)
  }

  const changeBpm = (nextBpm: number) => {
    const clamped = clampBpm(nextBpm)
    bpmRef.current = clamped
    setBpm(clamped)
    updateSavedTune(tune.id, { bpm: clamped }, { style: tune.chart.style, bpm: tune.chart.bpm }, { debounceMs: 400 })
  }

  // The swing depends on the tempo: once a new one has settled, the band goes on from the same spot with it
  const followTempo = () => {
    const player = playerRef.current
    if (!playing || !player || draft || practice.ramp) return
    const played = resolvePlayStyle(styleId, swing)
    if (Math.abs(atTempo(played, bpm).swing - atTempo(played, arrangedBpmRef.current).swing) < 0.02) return
    void start({ styleId, transpose, choruses, practice, swing, barLength }, player.position, chart, null, lastRound)
  }
  const followTempoRef = useRef(followTempo)
  useEffect(() => {
    followTempoRef.current = followTempo
  })
  useEffect(() => {
    const timer = window.setTimeout(() => followTempoRef.current(), 700)
    return () => window.clearTimeout(timer)
  }, [bpm])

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
      void start({ styleId, transpose, choruses, practice, swing, barLength }, player.position, nextChart)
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
    if (queued && shownReadiness.kind === 'loading') {
      setQueued(false)
      return
    }
    const options = { styleId, transpose, choruses, practice, swing, barLength }
    // A chord picked while the band waits says where to go on instead
    if (pausedAt !== null && !selectedChordAt) {
      void start(options, pausedAt, chart, null, lastRound)
      return
    }
    substitutionSeedRef.current = newSubstitutionSeed()
    void start(options, 0, chart, selectedChordAt)
  }
  useEffect(() => {
    toggleRef.current = toggle
    startRef.current = start
  })
  // Playing until stopped: this chorus becomes the last one, and the band ends it together
  const playLastChorus = () => {
    const player = playerRef.current
    if (!player || !position || position.ending) return
    void start({ styleId, transpose, choruses, practice, swing, barLength }, player.position, chart, null, position.chorus + (canEndThisChorus(chart, practice.loop, position.measure, position.chorus === 0) ? 1 : 2))
  }

  const shortcuts: PracticeShortcuts = {
    toggle: () => {
      if (shownReadiness.kind !== 'error') toggle()
    },
    pause: () => {
      if (playing) pause()
      else if (pausedAt !== null) toggle()
    },
    choruses: (delta) => {
      const next = Math.max(1, Math.min(MAX_CHORUSES, choruses + delta))
      if (!practice.endless && next !== choruses) changeArrangement({ choruses: next })
    },
    search: () => {
      if (wide) showList(true)
      else setLibraryOpen(true)
      // On a phone the library has to be on screen first
      window.setTimeout(() => document.querySelector<HTMLInputElement>('.list-search input, .library input[type="search"]')?.focus(), 0)
    },
    help: () => setAsked('keys'),
    edit: () => startEditing(tune),
    favorite: () => markFavorite([tune.id], !favorites.includes(tune.id)),
    memorize: () => setHideChords((mode) => (mode === 'off' ? 'all' : 'off')),
    tempo: (delta) => changeBpm(bpmRef.current + delta),
    tapTempo,
    transpose: (delta) => changeArrangement({ transpose: offsetToKey(chart.key, (keyPc + delta + 12) % 12) }),
    clearLoop: () => {
      setPicking(null)
      setLoopStart(null)
      if (practice.loop) changePractice({ ...practice, loop: null })
    },
    // Like a looper pedal: the first press starts the loop at the bar being played, the second ends it, the third lets go
    markLoop: () => {
      const bar = playing && position && position.measure >= 0 ? position.measure : null
      if (practice.loop) changePractice({ ...practice, loop: null })
      else if (bar === null) setLoopStart(null)
      else if (loopStart === null) setLoopStart(bar)
      else {
        setLoopStart(null)
        changePractice({ ...practice, loop: [Math.min(loopStart, bar), Math.max(loopStart, bar)] })
      }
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
    // On the start page there is no tune in view for the others to act on
    const none = Object.fromEntries(Object.keys(shortcuts).map((name) => [name, () => {}])) as unknown as PracticeShortcuts
    shortcutsRef.current = atStart ? { ...none, search: shortcuts.search, help: shortcuts.help } : shortcuts
  })

  useLayoutEffect(() => {
    const dir = pendingTurnScrollRef.current
    if (dir === null) return
    pendingTurnScrollRef.current = null
    scrollForNewTune(dir, stageRef.current)
  }, [tune.id])

  // The registered listener uses the latest arrangement without accumulating handlers.
  const editing = draft !== null
  useEffect(() => {
    editingRef.current = editing
  }, [editing])
  const modalOpen = Boolean(settingsOpen) || importOpen || welcome || asked !== null
  const pedal = useMidiPedal((action) => {
    if (editing || modalOpen || atStart) return
    if (action === 'toggle') shortcuts.toggle()
    else if (action === 'tap') shortcuts.tapTempo()
    else if (action === 'loop') shortcuts.markLoop()
    else shortcuts.pageTurn(action === 'next' ? 1 : -1)
  })
  // A new version never reloads the page in the middle of playing, an edit or the style lab
  useEffect(() => setUpdateBusyCheck(() => playing || editing || lab !== null), [playing, editing, lab])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicking(null)
      handlePracticeShortcut(e, editing || modalOpen, shortcutsRef.current, pointerFocusedButtonRef.current)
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
  }, [editing, modalOpen])

  const readBand = useCallback(() => {
    const player = playerRef.current
    return player && playing ? heardAt(bandRef.current, (player.heardPosition * BASE_BPM) / 60) : null
  }, [playing])

  // Follow the audio clock to highlight the current bar
  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = () => {
      const player = playerRef.current
      const timeline = timelineRef.current
      if (player && timeline) {
        const pos = positionAt(timeline, (player.heardPosition * BASE_BPM) / 60)
        // Drawing the app sixty times a second would keep a phone busy for nothing
        setPosition((before) => (sameMoment(before, pos) ? before : pos))
        const posChorus = pos ? (endlessRef.current ? pos.chorus : Math.min(pos.chorus, chorusesRef.current - 1)) : 0
        const posHidden = Boolean(pos && pos.measure >= 0 && isBarHidden(barsToHideRef.current, pos.measure, hiddenFraction(hideChordsRef.current, posChorus)))
        if (!posHidden) setHelperPosition((before) => (sameMoment(before, pos) ? before : pos))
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
    setQueued(false)
    setPausedAt(null)
    setPosition(null)
    setHelperPosition(null)
    setSongId(next.id)
    setHome(false)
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
    setBarLength(saved?.barLength ?? 'normal')
    setPractice((p) => ({ ...p, loop: null }))
    setLoopStart(null)
    setPicking(null)
    setSelectedChord(null)
    setSelectedChordAt(null)
    if (!loadChordsPinned()) setChordsOpen(false)
    setPhoneSheet(null)
    setLibraryOpen(false)
    try {
      localStorage.setItem(LAST_TUNE, next.id)
    } catch {
      // Storage may be disabled in private browsing
    }
    rememberLibraryTune(next)
    setRecents((ids) => addRecent(ids, next.id))
  }, [flushSavedTunes, tuneSettingsRef])

  // A practice link: the tune with the tempo, key, loop and the rest its sender set
  const openSession = useCallback(
    (next: Tune, session: Session | null) => {
      if (session) {
        const { practice: shared, ...settings } = session
        updateSavedTune(next.id, settings, { style: next.chart.style, bpm: next.chart.bpm })
        showTune(next)
        setPractice((p) => ({ ...NO_PRACTICE, countIn: p.countIn, ...shared }))
      } else showTune(next)
    },
    [showTune, updateSavedTune],
  )

  // What a reset took away, until the player changes something or opens another tune
  const [beforeReset, setBeforeReset] = useState<{ tuneId: string; settings: TuneSettings; styleId: string; transpose: number; bpm: number; choruses: number; swing: typeof swing; barLength: typeof barLength } | null>(null)

  const arrangeTune = (next: Omit<NonNullable<typeof beforeReset>, 'tuneId' | 'settings'>) => {
    setStyleId(next.styleId)
    setTranspose(next.transpose)
    bpmRef.current = next.bpm
    setBpm(next.bpm)
    tapTempoRef.current?.reset()
    setChoruses(next.choruses)
    setSwing(next.swing)
    setBarLength(next.barLength)
    const player = playerRef.current
    if (playing && player) {
      void start({ styleId: next.styleId, transpose: next.transpose, choruses: next.choruses, practice, swing: next.swing, barLength: next.barLength }, player.position)
    }
  }

  const resetTune = () => {
    const settings = tuneSettings[tune.id]
    if (settings) setBeforeReset({ tuneId: tune.id, settings, styleId, transpose, bpm, choruses, swing, barLength })
    resetSavedTune(tune.id)
    if (labRef.current) labReturnStyleRef.current = tune.chart.style
    arrangeTune({ styleId: labRef.current ? LAB_STYLE : tune.chart.style, transpose: 0, bpm: tune.chart.bpm, choruses: DEFAULT_CHORUSES, swing: undefined, barLength: 'normal' })
  }

  const undoReset = () => {
    if (!beforeReset) return
    updateSavedTune(tune.id, beforeReset.settings, { style: tune.chart.style, bpm: tune.chart.bpm })
    if (labRef.current && beforeReset.settings.style) labReturnStyleRef.current = beforeReset.settings.style
    arrangeTune({ ...beforeReset, styleId: labRef.current ? LAB_STYLE : beforeReset.styleId })
    setBeforeReset(null)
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
      void start({ styleId, transpose, choruses, practice, swing, barLength })
    }
  })

  const skipTune = (dir: 1 | -1) => {
    const opened = setlists.openAdjacent(dir)
    // The next tune is on the stand by then
    if (opened && playing) window.setTimeout(() => startNextRef.current(), 300)
  }
  useLockScreen({
    title: chart.title,
    artist: chart.composer ?? '',
    album: setlists.activePosition?.name ?? 'OpenStand',
    state: playing ? 'playing' : pausedAt !== null ? 'paused' : 'stopped',
    inSetlist: (setlists.activePosition?.total ?? 0) > 1,
    actions: {
      play: () => !playing && shortcuts.toggle(),
      pause: () => playing && pause(),
      stop,
      nexttrack: () => skipTune(1),
      previoustrack: () => skipTune(-1),
    },
  })

  // The phone stopped the silent recording, so the band stops too. An iPhone does that as well when the
  // microphone opens: then the recording just goes on.
  useEffect(() => {
    onInterrupted(() => {
      if (!playing) return
      if (takes.armed) holdLockScreen()
      else pause()
    })
  })

  const { clearActive: clearSetlist, reload: reloadSetlists, addShared: addSharedSetlist } = setlists

  // What another tab saved, before this one saves over it
  useEffect(
    () =>
      onOtherTab((what) => {
        if (what === 'tunes') {
          void loadTunes().then((saved) => setTunes([...BUILTIN_TUNES, ...saved]))
          reloadTrash()
        } else if (what === 'setlists') void reloadSetlists()
        else if (what === FAVORITES_KEY) setFavorites(loadFavorites())
        else if (what === KNOWN_KEY) setKnown(loadKnown())
        else if (what === RECENTS_KEY) setRecents(loadRecents())
        else if (what === TUNE_SETTINGS_KEY) adoptSavedTunes()
        else if (what === MY_STYLES_KEY) {
          myStylesRef.current = loadMyStyles()
          setMyStylesState(myStylesRef.current)
        }
      }),
    [adoptSavedTunes, reloadSetlists, reloadTrash],
  )

  // A setlist from a link: its tunes are saved, and it opens on the first one
  const openSharedSetlist = useCallback(
    async (hash: string): Promise<Tune[]> => {
      const shared = await setlistFromHash(hash)
      if (!shared) return []
      const added = await addTunes(shared.charts, 'link', 'Shared with me', setNotice)
      await addSharedSetlist(shared.name, added.map((t) => t.id))
      setLibraryTab('setlists')
      history.replaceState(history.state, '', window.location.pathname)
      return added
    },
    [addSharedSetlist, setLibraryTab, setNotice],
  )
  const goHome = () => {
    const leave = () => {
      if (playing || queued) stop()
      setHome(true)
    }
    if (labRef.current) requestCloseLab(leave)
    else leave()
  }
  const selectSong = (id: string) => {
    const next = tunes.find((t) => t.id === id)
    if (next) {
      clearSetlist()
      showTune(next)
    }
  }

  // A swipe goes through the setlist that is open, or the library's list as it was last seen
  const listedRef = useRef<Tune[]>([])
  const keepListed = useCallback((list: Tune[]) => {
    listedRef.current = list
  }, [])
  const swipe = (dir: 1 | -1) => {
    if (setlists.activePosition) {
      if (!setlists.openAdjacent(dir)) return
    } else {
      const list = listedRef.current
      const at = list.findIndex((item) => item.id === tune.id)
      const next = at < 0 ? undefined : list[at + dir]
      if (!next) return
      showTune(next)
    }
    stageRef.current?.scrollTo({ top: 0 })
    slideIn(sheetRef.current, dir)
  }
  useSwipe(stageRef, !playing && !draft && !picking, swipe)

  const sayUnreadableRef = useRef(() => {})
  useEffect(() => {
    sayUnreadableRef.current = () => {
      setNotice(t('share.unreadable'))
      history.replaceState(history.state, '', window.location.pathname)
    }
  })

  // Load the saved library, then open a shared tune from the URL or the last tune played
  useEffect(() => {
    let cancelled = false
    const stays = beginsAtStart() && !window.location.hash
    void (async () => {
      const saved = await loadTunes()
      let all = [...BUILTIN_TUNES, ...saved]
      const shared = await chartFromHash(window.location.hash)
      const sharedStyle = await labFromHash(window.location.hash)
      if (sharedStyle) openSharedStyleRef.current(sharedStyle)
      const setlistTunes = shared ? [] : await openSharedSetlist(window.location.hash)
      let open: Tune | undefined
      let session: Session | null = null
      if (shared) {
        const [added] = await addTunes([shared], 'link', 'Shared with me', setNotice)
        all = [...all.filter((t) => t.id !== added.id), added]
        open = added
        session = await sessionFromHash(window.location.hash, shared)
        history.replaceState(history.state, '', window.location.pathname)
      } else if (setlistTunes.length) {
        all = [...all.filter((t) => !setlistTunes.some((s) => s.id === t.id)), ...setlistTunes]
        open = setlistTunes[0]
      } else {
        try {
          open = [...all, ...recallLibraryTune()].find((t) => t.id === localStorage.getItem(LAST_TUNE))
        } catch {
          open = undefined
        }
      }
      if (cancelled) return
      setTunes(all)
      if (isShareHash(window.location.hash)) sayUnreadableRef.current()
      if (open) openSession(open, session)
      if (stays) setHome(true) // the tune played last waits behind the start page
      setOwnRead(true)
    })()
    return () => {
      cancelled = true
    }
  }, [openSession, openSharedSetlist, setNotice])

  // The tune library comes after the first sounds: together they would only slow each other down
  // On a wide screen the list is in view, so it doesn't wait
  const loadNow = wide || readiness.kind !== 'loading'
  const [libraryTries, setLibraryTries] = useState(0)
  const [libraryFailed, setLibraryFailed] = useState(false)
  const listReady = ownRead && (tuneLibrary.length > 1 || libraryFailed)
  const startRows = useMemo(() => (ownRead ? startTunes(tunes, practiceLog, listReady) : null), [ownRead, tunes, practiceLog, listReady])
  useEffect(() => {
    if (startRows) rememberStartTunes(startRows)
  }, [startRows])
  const retryLibrary = useCallback(() => {
    setLibraryFailed(false)
    setLibraryTries((n) => n + 1)
  }, [])
  useEffect(() => {
    if (!loadNow) return
    let cancelled = false
    void loadTuneLibrary().then((library) => {
      if (cancelled) return
      if (library.length) setTuneLibrary(library)
      else setLibraryFailed(true)
    })
    return () => {
      cancelled = true
    }
  }, [loadNow, libraryTries])
  useEffect(() => {
    if (!libraryFailed) return
    window.addEventListener('online', retryLibrary)
    return () => window.removeEventListener('online', retryLibrary)
  }, [libraryFailed, retryLibrary])

  // A share link opened while the app is already open only changes the URL fragment
  useEffect(() => {
    const onHash = async () => {
      // A style link may carry a tune too; read both before the fragment is cleared
      const sharedStyle = await labFromHash(window.location.hash)
      const shared = await chartFromHash(window.location.hash)
      if (sharedStyle) openSharedStyleRef.current(sharedStyle)
      if (!shared) {
        const added = await openSharedSetlist(window.location.hash)
        if (!added.length) {
          if (!sharedStyle && isShareHash(window.location.hash)) sayUnreadableRef.current()
          return
        }
        setTunes((all) => [...all.filter((t) => !added.some((s) => s.id === t.id)), ...added])
        showTune(added[0])
        return
      }
      const [added] = await addTunes([shared], 'link', 'Shared with me', setNotice)
      setTunes((all) => [...all.filter((t) => t.id !== added.id), added])
      clearSetlist()
      openSession(added, await sessionFromHash(window.location.hash, shared))
      history.replaceState(history.state, '', window.location.pathname)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [clearSetlist, openSession, openSharedSetlist, showTune, setNotice])

  const importText = useCallback(
    async (text: string, filename?: string, wanted?: (list: number, tune: number) => boolean): Promise<ImportResult> => {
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
          setFavorites(loadFavorites())
          setKnown(loadKnown())
          reloadPracticeLog()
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
      const lists = parseIrealLinks(text).map((list, l) => (wanted ? { ...list, charts: list.charts.filter((_, i) => wanted(l, i)) } : list))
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
    [clearSetlist, reloadPracticeLog, reloadSetlists, showTune, setNotice],
  )

  // One chart opens at once; from a thread with several, the player chooses
  const takeForumCharts = async (links: string) => {
    if (parseIrealLinks(links).reduce((n, list) => n + list.charts.length, 0) > 1) {
      setOffered(links)
      setImportOpen(true)
    } else {
      await importText(links)
    }
  }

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
        // A search field has no use for a link; what the player types elsewhere is left alone
        if (target?.closest('input:not([type=search]), textarea')) return
        e.preventDefault()
        void importText(text).catch((err: unknown) => setNotice(err instanceof Error ? err.message : String(err)))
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
  }, [importText, setNotice])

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
    if (!atStart) setHomeAfter(false)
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
    if (afterClose) afterClose()
    else if (homeAfter) setHome(true)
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
      history.replaceState(history.state, '', window.location.pathname)
    }
  })

  const labStep = (() => {
    if (!lab || !position || position.countIn || position.ending) return null
    const groovebar = position.barNumber - (lab.fills ? 1 : 0)
    if (groovebar < 0) return null
    const beatInPlayed = position.playedBeatInBar ?? position.beatInBar
    return Math.floor(((groovebar % lab.bars) * lab.beats + beatInPlayed) * STEPS_PER_BEAT)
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

  const startEditing = (from: Tune | null, initial: Tune['chart'] = { ...emptyChart(), title: '' }, saved?: SavedDraft) => {
    const start = () => {
      setDrafts(loadDrafts())
      setDraftId(saved?.id ?? crypto.randomUUID())
      setResumed(Boolean(saved))
      if (!draft) setHomeAfter(atStart)
      stop()
      setPicking(null)
      setSelectedChord(null)
      setSelectedChordAt(null)
      setChordsOpen(false)
      setLibraryOpen(false)
      editor.open(saved?.chart ?? (from ? from.chart : initial), from)
    }
    if (labRef.current) requestCloseLab(start)
    else start()
  }

  // The tune as it is being written, once through from the selected bar
  const listenToDraft = () => {
    if (playing) return stop()
    if (!draftChart) return
    const at = editor.editBar > 0 ? `${editor.editBar}:0` : null
    void start({ styleId: draftChart.style, transpose: 0, choruses: 1, practice: NO_PRACTICE, swing: undefined, barLength: 'normal' }, 0, draftChart, at)
  }

  const changeDraft = (...change: Parameters<typeof editor.commit>) => {
    if (playing) stop()
    editor.commit(...change)
  }

  const openDraft = (saved: SavedDraft) => startEditing(tunes.find((item) => item.id === saved.from) ?? null, undefined, saved)
  const draftTitle = (saved: SavedDraft) => saved.chart.title.trim() || t('editor.untitled')
  const earlierDraft = draft && drafts.find((d) => d.id !== draftId && d.from === (draft.from?.id ?? null))

  const unsaved = !!draft && (editor.canUndo || resumed)
  // Written down as it is typed; closing the tab, or the battery, loses nothing
  const keepRef = useRef(() => {})
  useEffect(() => {
    keepRef.current = () => {
      if (draft && draftChart && editor.canUndo) keepDraft({ id: draftId, from: draft.from?.id ?? null, chart: draftChart, at: Date.now() })
    }
  })
  useEffect(() => {
    const timer = window.setTimeout(() => keepRef.current(), 400)
    return () => window.clearTimeout(timer)
  }, [draftChart])
  useEffect(() => {
    const keep = () => keepRef.current()
    window.addEventListener('pagehide', keep)
    return () => window.removeEventListener('pagehide', keep)
  }, [])

  /** Leaves the editor for where it was opened from. */
  const leaveEditor = (keep: boolean) => {
    stop()
    if (keep) keepRef.current()
    else dropDraft(draftId)
    if (keep && unsaved) setNotice(t('editor.draftKept'), true)
    setDrafts(loadDrafts())
    editor.close()
    if (homeAfter) setHome(true)
  }

  // The back button closes a window, then the editor or the style lab, then the tune
  const windowOpen = asked !== null || Boolean(settingsOpen) || importOpen || welcome
  const layers = [wide && !home && 'tune', lab !== null && 'lab', draft !== null && 'editor', windowOpen && 'window'].filter((layer) => layer !== false)
  useBackButton(layers.length, ownRead, (depth) => {
    for (const layer of layers.slice(depth).reverse()) {
      if (layer === 'window') {
        // Each window has its own way of closing
        const open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)
        open?.close()
      } else if (layer === 'editor') leaveEditor(true)
      else if (layer === 'lab') requestCloseLab()
      else goHome()
    }
  })

  const saveDraft = async (asCopy = false) => {
    if (!draft || !draftChart) return
    stop()
    const title = draftChart.title.trim() || t('editor.untitled')
    // A copy left with its old title would be hard to tell from the tune it was made from
    const chart = { ...draftChart, title: asCopy && title === draft.from?.chart.title ? t('editor.copyTitle', { title }) : title }
    let saved: Tune
    if (draft.from && draft.from.source !== 'example' && !asCopy) {
      saved = { ...draft.from, chart, editedAt: Date.now() }
      if (JSON.stringify(chart) !== JSON.stringify(draft.from.chart)) await keepVersion(draft.from)
      await saveTune(saved, setNotice)
    } else {
      const [added] = await addTunes([chart], 'own', 'My tunes', setNotice)
      saved = { ...added, editedAt: Date.now() }
      await saveTune(saved, setNotice)
    }
    setTunes((all) => [...all.filter((t) => t.id !== saved.id), saved])
    dropDraft(draftId)
    setDrafts(loadDrafts())
    editor.close()
    clearSetlist()
    showTune(saved)
  }

  const markFavorite = (ids: string[], on: boolean) => {
    const next = mark(favorites, ids, on)
    setFavorites(next)
    saveFavorites(next)
  }
  const markKnown = (ids: string[], on: boolean) => {
    const next = mark(known, ids, on)
    setKnown(next)
    saveKnown(next)
  }

  /** A copy of the player's own, with the tempo, key and style the tune is played with. */
  const duplicateTune = async (from: Tune) => {
    const [added] = await addTunes([{ ...from.chart, title: t('editor.copyTitle', { title: from.chart.title }) }], 'own', 'My tunes', setNotice)
    const settings = tuneSettings[from.id]
    if (settings) updateSavedTune(added.id, settings, { style: added.chart.style, bpm: added.chart.bpm })
    setTunes((all) => [...all, added])
    clearSetlist()
    showTune(added)
    setNotice(t('tuneMenu.duplicated', { title: added.chart.title }), true)
  }

  // Into the trash, where it can be brought back from
  const trashTunes = async (ids: string[]) => {
    await removeTunes(ids)
    reloadTrash()
    setTunes((all) => all.filter((t) => !ids.includes(t.id)))
  }

  const deleteFromList = async (picked: Tune[]) => {
    const ids = picked.map((item) => item.id)
    await trashTunes(ids)
    setNotice(picked.length === 1 ? t('tuneMenu.deleted', { title: picked[0].chart.title }) : t('tuneMenu.deletedMany', { count: picked.length }), true)
    if (!ids.includes(tune.id)) return
    clearSetlist()
    showTune(OPENING_TUNE)
    setHome(true)
  }

  const deleteDraftTune = async () => {
    if (!draft?.from) return
    await trashTunes([draft.from.id])
    dropDraft(draftId)
    setDrafts(loadDrafts())
    editor.close()
    clearSetlist()
    showTune(OPENING_TUNE)
    setHome(true)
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

  const markedLoop: [number, number] | null =
    playing && loopStart !== null ? [loopStart, position && position.measure > loopStart ? position.measure : loopStart] : null
  const dragged = useDragLoop(stageRef, !draft && !picking, (loop) => {
    if (String(loop) !== String(practice.loop)) changePractice({ ...practice, loop })
  })
  const [dropped, setDropped] = useState<File[]>([])
  const fileOver = useFileDrop(!editing && !modalOpen, (files) => {
    setDropped(files)
    setImportOpen(true)
  })

  const loopLabel = practice.loop
    ? practice.loop[0] === practice.loop[1]
      ? t('practice.barSingle', { n: practice.loop[0] + 1 })
      : t('practice.barRange', { from: practice.loop[0] + 1, to: practice.loop[1] + 1 })
    : null

  const readout = (() => {
    if (picking) return picking === 'first' ? t('transport.pickLoopFirst') : t('transport.pickLoopLast')
    const extras = [
      position?.solo && !position.silent ? t('transport.yourTurn') : '',
      position?.drumSolo && !position.silent ? t('transport.drumSolo') : '',
      position?.silent ? t('transport.silent') : '',
      (practice.keyStep || practice.randomKeys) && position && !position.countIn
        ? t('transport.inKey', { key: noteNameFor((chart.key + shownTranspose + 12) % 12, chart.minor) })
        : '',
      practice.ramp && position ? t('transport.bpmValue', { bpm: liveBpm }) : '',
    ]
      .filter(Boolean)
      .join('  ')
    if (pausedAt !== null && !position) return heldAt && heldAt.measure >= 0 ? t('transport.pausedAt', { bar: heldAt.measure + 1 }) : t('transport.paused')
    if (!position) {
      const rangeText = loopLabel ?? t('transport.barsCount', { count: chart.bars.filter((b) => !b.spacer).length })
      return t('transport.readoutIdle', { range: rangeText, choruses: practice.endless ? '∞' : choruses })
    }
    if (position.countIn) return t('transport.countInReadout', { count: position.countIn })
    if (position.ending) return t('transport.ending')
    // Non-breaking spaces keep each part on one line when the readout wraps on phones
    const base = position.intro
      ? t('transport.intro')
      : practice.endless && !lastRound
        ? t('transport.playingReadoutEndless', { chorus: position.chorus + 1, bar: position.measure + 1 })
        : t('transport.playingReadout', { chorus: position.chorus + 1, total: rounds, bar: position.measure + 1 })
    return `${base}${extras ? `  ${extras}` : ''}`
  })()

  const playsHere = wide && !fullscreen && !draft && !atStart
  const showRightPanel = playsHere && panelOpen
  const showPlayBar = playsHere && !panelOpen
  // Escape closes the tune when nothing else is there for it to close
  const escapeRef = useRef<() => void>(() => {})
  useEffect(() => {
    escapeRef.current = playsHere && !playing && !picking && !modalOpen && !lab && !printing ? goHome : () => {}
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return
      if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return
      if (document.querySelector('dialog[open], .popover-panel, .chords-window, .tune-menu, .library-chosen, [role="menu"]')) return
      escapeRef.current()
    }
    // Before the menus hear it, while they can still be seen to be open
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  // Paused, the sheet and the line keep the place the band waits at
  const shownPosition = position ?? (pausedAt !== null ? heldAt : null)
  const totalTimelineBars = timelineBarCount || chart.bars.length * choruses
  const progressRatio = !shownPosition
    ? 0
    : practice.endless && !shownPosition.ending
      ? Math.max(0, shownPosition.measure) / Math.max(1, chart.bars.length)
    : shownPosition.ending
      ? 1
      : shownPosition.countIn > 0
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              (shownPosition.barNumber + (shownPosition.playedBeatInBar ?? shownPosition.beatInBar) / Math.max(1, shownPosition.playedBarBeats ?? shownPosition.barBeats)) /
                Math.max(1, totalTimelineBars),
            ),
          )

  const setlistStatusText = setlists.activePosition
    ? `${setlists.activePosition.name} · ${setlists.activePosition.index + 1}/${setlists.activePosition.total}${
        setlists.playThrough && setlists.shuffle
          ? t('setlist.statusShuffle')
          : setlists.playThrough && setlists.repeat
            ? t('setlist.statusRepeat')
            : ''
      }`
    : null

  const extraStylesList = [
    ...(lab ? [{ id: LAB_STYLE, name: t('styleLab.activeSuffix', { name: lab.name.trim() || t('styleLab.defaultName') }) }] : []),
    ...myStyles.map((m) => ({ id: myStyleId(m), name: m.name })),
  ]

  const resetMixer = () => {
    setVolumes((all) => ({ ...DEFAULT_VOLUMES, click: all.click, count: all.count }))
    setMuted((all) => ({ ...DEFAULT_MUTED, click: all.click }))
    setMaster(100)
    setMasterMuted(false)
    setReverb(DEFAULT_REVERB)
  }

  const choosePlayer = (player: PlayerInstrument) => {
    setIPlay(player)
    savePlayer(player)
    setInstrument(playerSetup(player).instrument)
  }

  const chooseBacking = (backing: Backing, player: PlayerInstrument | null) => {
    const hadClickOnly = backingOf(muted, iPlay) === 'click'
    setMuted((all) => ({ ...all, ...backingMuted(backing, player), click: backing === 'click' ? false : hadClickOnly || all.click }))
    if (backing === 'click') chooseClickBeats('backbeat')
  }

  const resetAllSettings = () => {
    resetKeys()
    setIPlay(null)
    savePlayer(null)
    setLook(DEFAULT_LOOK)
    saveLook(DEFAULT_LOOK)
    countInSoundRef.current = 'sidestick'
    setCountInSound('sidestick')
    saveCountInSound('sidestick')
    clickSoundRef.current = 'metronome'
    setClickSound('metronome')
    saveClickSound('metronome')
    setTheme(DEFAULT_THEME)
    setAccent(DEFAULT_ACCENT)
    setChartScale(DEFAULT_CHART_SCALE)
    setChordFont('Handwritten')
    setChordNames('letters')
    setShowLyrics(true)
    setInstrument('C')
    setSounds({ ...DEFAULT_SOUNDS })
    setTuning(DEFAULT_A4)
    setLatencyOffset(0)
    setWakeDelay(0)
    saveWakeDelay(0)
    setVolumes({ ...DEFAULT_VOLUMES })
    setMuted({ ...DEFAULT_MUTED })
    setMaster(100)
    setMasterMuted(false)
    setReverb(DEFAULT_REVERB)
    setHideChords('off')
  }

  const readBeat = useCallback(() => {
    const player = playerRef.current
    return player && playing ? (player.heardPosition * BASE_BPM) / 60 : null
  }, [playing])
  const bandForRoll = () => {
    const made = [chart, styleId, swing, sounds, lab, transpose, choruses, practice, barLength]
    const kept = rollRef.current
    const played = playing ? timelineRef.current : null
    if (played) {
      if (kept?.band !== bandRef.current) rollRef.current = { made, band: bandRef.current, roll: bandRoll(bandRef.current, played) }
    } else if (!kept?.made.every((v, i) => v === made[i])) {
      const { band, timeline } = arrange(chart, style, transpose, Math.min(choruses, 3), practiceOptions(practice, substitutionSeedRef.current, barLength), undefined, { tempo: liveBpm })
      rollRef.current = { made, band, roll: bandRoll(band, timeline) }
    }
    return {
      roll: rollRef.current!.roll,
      shift: viewOffset(instrument),
      keyPcOf: (c: number) => (chart.key + chorusKeyOffset(practice, c, transpose) + viewOffset(instrument) + 24 + (chart.minor ? 3 : 0)) % 12,
      readBeat,
      playing,
      // Playing starts with a new arrangement, but its bars are in the same places
      onPlayFrom: practice.loop || readiness.kind !== 'ready' ? undefined : (beat: number) => void start({ styleId, transpose, choruses, practice, swing, barLength }, (beat * 60) / BASE_BPM),
    }
  }

  const chordPanelProps = {
    chord: shownChord,
    tuneChords,
    twoFives,
    steps,
    playingStep,
    loop: practice.loop,
    onLoop: (loop: [number, number] | null) => changePractice({ ...practice, loop }),
    keyPc: spellingKey(shownKeyPc, chart.minor),
    following: selectedChord === null,
    onFollowChange: (follow: boolean) => {
      setSelectedChord(follow ? null : keptChord(shownChord))
      setSelectedChordAt(null)
    },
    onPickChord: (c: Chord) => {
      setSelectedChord(keptChord(c))
      setSelectedChordAt(null)
    },
    clef: iPlay === 'bass' || iPlay === 'trombone' ? ('bass' as const) : ('treble' as const),
    canAudition: readiness.kind === 'ready' && !playing,
    readBand,
    band: bandForRoll,
    onAudition: (c: Chord, scale?: number[], notes?: number[]) => void audition(c, scale, notes),
  }

  const renderShareMenu = (close: () => void) => (
    <ShareMenu
      baseChart={baseChart}
      chart={chart}
      style={swing === undefined || styleId === LAB_STYLE ? style : withSwing(style, swing)}
      transpose={transpose}
      choruses={choruses}
      practice={practice}
      barLength={barLength}
      bpm={bpm}
      clickOn={!muted.click}
      exportRamp={exportRamp}
      volumes={volumes}
      muted={muted}
      master={master}
      masterMuted={masterMuted}
      reverb={reverb}
      tuning={tuning}
      shareState={shareState}
      irealState={irealState}
      forumState={forumState}
      audioState={audioState}
      onCopyOpenStand={() => void copy(() => shareUrl(baseChart), setShareState)}
      onSend={() => {
        void shareUrl(baseChart).then((url) => send({ title: baseChart.title, url }))
        close()
      }}
      sessionState={sessionState}
      reportLink={isLibraryTune(tune.id) ? reportUrl(tune.chart, position && position.measure >= 0 ? position.measure : (practice.loop?.[0] ?? null)) : undefined}
      onPrint={() => {
        setPrinting({ title: chart.title, items: [{ chart, style, transpose: viewTranspose }] })
        close()
      }}
      onCopySession={() =>
        void copy(() => shareUrl(baseChart, makeSession({ style: styleId, bpm, transpose, choruses, swing, barLength }, practice)), setSessionState)
      }
      onCopyIreal={() => void copy(() => irealLink([baseChart]), setIrealState)}
      onCopyForum={() => void copy(() => irealForumCode(baseChart), setForumState)}
      onExportAudio={exportAudio}
      onClose={close}
    />
  )

  const playProps: PlayPanelProps = {
    takes: (
      <>
        <TakesPanel takes={takes} bandPlaying={playing} />
        <SheetMusicPanel music={sheetMusic} />
        <TuneNote key={tune.id} tuneId={tune.id} />
      </>
    ),
    readiness: shownReadiness,
    playing,
    paused: pausedAt !== null,
    onToggle: toggle,
    onStop: stop,
    onPause: pause,
    position: readout,
    progress: progressRatio,
    picking: picking !== null,
    chorusNum: position && !position.countIn && !position.ending && !position.intro ? position.chorus + 1 : undefined,
    chorusText: nextSection
      ? t('transport.nextSection', { section: sectionLabel(nextSection, t) })
      : rounds > 1 && chorus === rounds - 1
        ? t('transport.lastChorus', { chorus: chorus + 1 })
        : rounds === Infinity
          ? t('transport.chorusEndless', { chorus: chorus + 1 })
          : t('transport.chorusProgress', { chorus: chorus + 1, total: rounds }),
    onLastChorus: playing && practice.endless && !lastRound ? playLastChorus : undefined,
    canPlayInTwo: Boolean(inTwo(style) ?? style.firstChorus),
    bossaGuitar: playsBossaGuitar(style.comp),
    barNum: position && position.measure >= 0 ? position.measure + 1 : undefined,
    turn: position?.silent ? 'silent' : position?.solo ? 'solo' : position?.drumSolo ? 'drums' : undefined,
    setlistStatus: setlistStatusText,
    notice,
    noticeIsNews,
    styleId,
    extraStyles: extraStylesList,
    onStyle: (id) => {
      const nextBpm = resolveStyle(id).tempo.default
      bpmRef.current = nextBpm
      setBpm(nextBpm)
      changeArrangement({ styleId: id })
    },
    keyPc,
    minor: chart.minor,
    onKey: (pc) => changeArrangement({ transpose: offsetToKey(chart.key, pc) }),
    onTransposeStep: (delta) => changeArrangement({ transpose: offsetToKey(chart.key, (keyPc + delta + 12) % 12) }),
    mode,
    originalMinor: tune.chart.minor,
    onMode: changeMode,
    instrument,
    bpm,
    bpmRange: BPM_RANGE,
    onBpm: changeBpm,
    onTapTempo: tapTempo,
    choruses,
    maxChoruses: MAX_CHORUSES,
    onChoruses: (n) => changeArrangement({ choruses: n }),
    hasTuneSettings: Boolean(tuneSettings[tune.id]),
    onResetTune: resetTune,
    onUndoReset: beforeReset?.tuneId === tune.id ? undoReset : undefined,
    barLength,
    onBarLength: (next) => changeArrangement({ barLength: next }),
    mixer: {
      labels: {
        bass: t('mixer.part.bass'),
        comp: t(compLabelKey(style.comp.program)),
        drums: t('mixer.part.drums'),
        melody: t('mixer.part.melody'),
        pad: t('mixer.part.pad'),
        second: style.second ? secondLabel(t(compLabelKey(style.comp.program)), t(compLabelKey(style.second.program))) : '',
        click: t('mixer.part.click'),
        count: t('settings.countInVolume'),
      },
      volumes,
      muted,
      onVolume: (part, v) => setVolumes((all) => ({ ...all, [part]: v })),
      onMute: (part) => setMuted((all) => ({ ...all, [part]: !all[part] })),
      master,
      masterMuted,
      onMaster: setMaster,
      onMasterMute: () => setMasterMuted((m) => !m),
      reverb,
      onReverb: setReverb,
      onReset: resetMixer,
      level: outputLevel,
    },
    chart,
    practice,
    onPracticeChange: changePractice,
    onPickLoop: () => setPicking('first'),
    hideChords,
    onHideChords: setHideChords,
    hasSecond: Boolean(style.second),
  }

  const chooseClickBeats = (beats: ClickBeats) => {
    clickBeatsRef.current = beats
    setClickBeats(beats)
    saveClickBeats(beats)
    changeArrangement({})
  }
  const chooseClickSound = (sound: ClickSound) => {
    clickSoundRef.current = sound
    setClickSound(sound)
    saveClickSound(sound)
    changeArrangement({})
  }
  const chooseSound = (part: SoundPart, program: number | null) => {
    setSounds({ ...soundsRef.current, [part]: program })
    changeArrangement({})
  }

  const desk: DeskProps = {
    recorder: takes,
    sound: { sounds, onSound: chooseSound },
    labOpen: !!lab,
    onLab: () => (lab ? requestCloseLab() : openLab()),
    click: muted.click ? 'off' : clickBeats,
    onClick: (mode) => {
      setMuted((all) => ({ ...all, click: mode === 'off' }))
      if (mode !== 'off' && mode !== clickBeats) chooseClickBeats(mode)
    },
    clickSound,
    onClickSound: chooseClickSound,
    tuneId: tune.id,
    sheetMusic: <SheetMusicPanel music={sheetMusic} />,
    note: <TuneNote key={tune.id} tuneId={tune.id} />,
    hasNote: () => Boolean(loadTuneNotes()[tune.id]),
  }

  const createSetlistWith = (name: string, ids: string[]) => setlists.addAll(setlists.create(name).id, ids)
  const tuneActions: TuneActions = {
    favorites,
    known,
    setlists: setlists.setlists,
    onFavorite: markFavorite,
    onKnown: markKnown,
    onAddToSetlist: setlists.addAll,
    onCreateAndAddToSetlist: createSetlistWith,
    onEdit: (picked) => startEditing(picked),
    onDuplicate: (picked) => void duplicateTune(picked),
    onCopyLink: ({ chart: picked }) => void copy(() => shareUrl(picked), (state) => state !== 'idle' && setNotice(t(state === 'failed' ? 'share.copyFailed' : 'tuneMenu.linkCopied'), state !== 'failed')),
    reportLink: (picked) => (isLibraryTune(picked.id) ? reportUrl(picked.chart, null) : undefined),
    onDelete: (picked) => void deleteFromList(picked),
  }

  return (
    <ChartLookContext value={look}>
    <div
      className="app"
      data-editing={editing || undefined}
      data-chord-font={chordFont === 'Plain' ? 'plain' : undefined}
      data-fullscreen={fullscreen ? 'true' : undefined}
    >
      {!wide && !libraryOpen && !fullscreen && !editing && (
        <PhoneTopBar
          title={chart.title}
          subtitle={chart.composer || style.name}
          editing={editing}
          labOpen={!!lab}
          onToggleLab={() => (lab ? requestCloseLab() : openLab())}
          onEdit={() => startEditing(tune)}
          favorite={favorites.includes(tune.id)}
          onToggleFavorite={() => markFavorite([tune.id], !favorites.includes(tune.id))}
          known={known.includes(tune.id)}
          onToggleKnown={() => markKnown([tune.id], !known.includes(tune.id))}
          onDuplicate={() => void duplicateTune(tune)}
          tuneId={tune.id}
          tunes={tunes}
          setlists={setlists.setlists}
          onAddToSetlist={setlists.addAll}
          onCreateAndAddToSetlist={createSetlistWith}
          onBackToLibrary={() => setLibraryOpen(true)}
          onEnterFullscreen={enterFullscreen}
          onOpenSettings={() => setSettingsOpen(true)}
          onWhatsNew={() => setAsked('news')}
          lang={lang}
          onLang={setLangState}
          shareMenu={renderShareMenu}
        />
      )}

      <div className={['workspace', libraryOpen && 'library-open', showRightPanel && 'workspace-has-panel', showPlayBar && 'workspace-has-bar'].filter(Boolean).join(' ')} style={panelWidth === null ? undefined : ({ '--panel-w': `${panelWidth}px` } as CSSProperties)}>
        <Library
          tunes={listedTunes}
          selectedId={atStart ? '' : tune.id}
          styleOverrides={styleOverrides}
          styleNames={styleNames}
          onSelect={selectSong}
          tuneActions={tuneActions}
          onListed={keepListed}
          onImport={() => setImportOpen(true)}
          onForumCharts={takeForumCharts}
          onRetryLibrary={libraryFailed ? retryLibrary : undefined}
          onNew={() => startEditing(null)}
          disabled={editing}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          finding={asked === 'find'}
          onFinding={(open) => setAsked(open ? 'find' : null)}
          loading={!listReady}
          menuState={libraryMenu}
          listOpen={listOpen || atStart || !wide}
          onShowList={() => showList(true)}
          onHome={goHome}
          wide={wide}
          tab={libraryTab}
          onTabChange={setLibraryTab}
          practiceLog={practiceLog}
          favorites={favorites}
          recents={recents}
          trash={trash}
          onRestore={(ids) => {
            void restoreTrash(ids).then(async () => {
              setTunes([...BUILTIN_TUNES, ...(await loadTunes())])
              reloadTrash()
            })
          }}
          onEmptyTrash={() => void emptyTrash().then(reloadTrash)}
          nowPlaying={
            <PhoneNowPlaying
              title={chart.title}
              styleName={style.name}
              keyName={`${keyName(shownKeyPc, chart.minor)}${chart.minor ? '−' : ''}`}
              bpm={liveBpm}
              playing={playing}
              chorusNum={playProps.chorusNum}
              totalChoruses={rounds === Infinity ? '∞' : rounds}
              barNum={playProps.barNum}
              readiness={shownReadiness}
              onOpenStand={() => setLibraryOpen(false)}
              onTogglePlay={toggle}
            />
          }
          onRemovePlaylist={(name) => {
            void removePlaylist(name).then(reloadTrash)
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
            onDuplicate: setlists.duplicate,
            onSort: setlists.sort,
            onSelectTune: setlists.selectTune,
            onMoveTune: setlists.moveTune,
            onRemoveTune: setlists.removeTuneAt,
            onRestoreTune: setlists.restoreTuneAt,
            onTogglePlayThrough: setlists.togglePlayThrough,
            onToggleShuffle: setlists.toggleShuffle,
            onToggleRepeat: setlists.toggleRepeat,
            onAddTune: setlists.add,
            onAddTunes: setlists.addAll,
            onMoveSetlist: setlists.moveSetlist,
            onPrint: (title, list) =>
              setPrinting({
                title,
                items: list.map((tune) => ({ chart: tune.chart, style: getStyle(tune.chart.style), transpose: (tuneSettings[tune.id]?.transpose ?? 0) + viewOffset(instrument) })),
              }),
          }}
        />

        {wide && !fullscreen && !editing && !atStart && (
          <TopBar
            onEdit={() => startEditing(tune)}
            favorite={favorites.includes(tune.id)}
            onToggleFavorite={() => markFavorite([tune.id], !favorites.includes(tune.id))}
            tuneId={tune.id}
            tunes={tunes}
            setlists={setlists.setlists}
            onAddToSetlist={setlists.addAll}
            onCreateAndAddToSetlist={createSetlistWith}
            tuneMenu={
              <TuneMenuButton
                {...tuneActions}
                key={tune.id}
                className="topbar-button topbar-icon"
                picked={[tune]}
                tunes={tunes}
                onReset={beforeReset?.tuneId === tune.id ? { label: t('transport.undoReset'), run: undoReset } : tuneSettings[tune.id] ? { label: t('transport.resetTune'), run: resetTune } : undefined}
              />
            }
            shareMenu={renderShareMenu}
            menuState={libraryMenu}
            listOpen={listOpen}
            onToggleList={() => showList(!listOpen)}
            onCloseTune={goHome}
            onEnterFullscreen={enterFullscreen}
            hideChords={hideChords}
            onHideChords={setHideChords}
            chordsHelper={
              <ChordHelper
                {...chordPanelProps}
                open={chordsOpen}
                onOpenChange={setChordsOpen}
                className="chords-right-panel"
                buttonLabel={
                  <>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 4h14v16H5zM5 9.3h14M5 14.6h14M9.7 4v16M14.3 4v16" />
                    </svg>
                    <span className="chords-label">{t('chords.diagramsAndScales')}</span>
                  </>
                }
              />
            }
            panelOpen={panelOpen}
            onTogglePanel={() => showPanel(!panelOpen)}
          />
        )}

        {atStart && (
          <StartPage
            rows={startRows}
            log={practiceLog}
            styleNameOf={(item) => styleNames[styleOverrides[item.id]] ?? item.chart.sourceStyle ?? getStyle(item.chart.style).name}
            canPlay={readiness.kind !== 'error'}
            onOpen={selectSong}
            onPlay={(id) => {
              selectSong(id)
              // The tune is on the stand by then
              window.setTimeout(() => startNextRef.current(), 300)
            }}
            draft={ownRead && drafts.length ? { title: draftTitle(drafts[0]), onOpen: () => openDraft(drafts[0]) } : null}
            onHistory={() => setAsked('history')}
            onFindByChords={() => setAsked('find')}
            onStyleLab={() => {
              setHomeAfter(true)
              openLab()
            }}
          />
        )}

        <main
          ref={stageRef}
          hidden={atStart}
          className={['stage', returning && !ownRead && 'stage-waiting', editing && 'stage-editing', fitting && 'stage-fit', picking && 'stage-picking', dragged && 'stage-looping'].filter(Boolean).join(' ')}
          onClick={() => setLibraryOpen(false)}
        >
          {position?.countIn ? (
            <div className="count-in-big" aria-hidden="true">
              <span>{position.countIn}</span>
            </div>
          ) : null}
          {sheetMusic.sheet && sheetMusic.shown && !editing && !picking ? (
            <SheetMusicPages sheet={sheetMusic.sheet} title={chart.title} />
          ) : (
            <Chart
              chart={draft && !chart.title.trim() ? { ...chart, title: t('editor.untitled') } : chart}
              style={style}
              transpose={draft ? 0 : viewTranspose}
              activeMeasure={shownPosition && shownPosition.measure >= 0 ? shownPosition.measure : null}
              activeSubstitution={
                playing
                  ? (measure, chordIndex) =>
                      shouldUseSubstitution(practice.subs, chorus, measure, chordIndex, substitutionSeedRef.current)
                  : undefined
              }
              beatInBar={shownPosition?.beatInBar ?? 0}
              bpm={liveBpm}
              barBeats={shownPosition?.barBeats ?? 4}
              range={picking && picking !== 'first' ? [picking.from, picking.from] : draft ? null : (dragged ?? markedLoop ?? practice.loop)}
              loop={draft || picking || markedLoop ? null : practice.loop}
              selectedBar={draft ? editor.editBar : null}
              selectedRange={draft ? editor.selectionRange : null}
              plain={chordFont === 'Plain'}
              chordNames={draft ? 'letters' : chordNames}
              scale={chartScale}
              fitScale={fullscreen ? fitScale : undefined}
              sheetRef={sheetRef}
              startAt={!playing ? selectedChordAt : null}
              hiddenBars={hiddenBars}
              onReveal={(i) => setLooked({ at: lookedAt, bars: [...seen, i] })}
              showLyrics={draft ? true : showLyrics}
              showMelody={showMelody}
              roomy={!wide}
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
                      setPhoneSheet(null)
                      setSelectedChord(keptChord(c))
                      setSelectedChordAt(at)
                      setChordsOpen(true)
                    }
                  : undefined
              }
            />
          )}
        </main>

        {showRightPanel && <PlayPanel {...playProps} desk={desk} />}
        {showRightPanel && <SideEdge of={PANEL_WIDTH} label={t('panel.widthAria')} width={panelWidth ?? USUAL_PANEL_WIDTH} onWidth={setPanelWidth} />}
        {showPlayBar && <PlayBar {...playProps} recorder={takes} onOpenPanel={() => showPanel(true)} />}
      </div>

      {draft && draftChart ? (
        <Editor
          key={draftId}
          chart={draftChart}
          onChange={changeDraft}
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
          onInsertCopied={editor.insertCopied}
          playing={playing}
          canPlay={readiness.kind === 'ready'}
          onListen={listenToDraft}
          isNew={!draft.from}
          onImport={() => {
            stop()
            editor.close()
            setImportOpen(true)
          }}
          tuneId={draft.from?.id}
          onSaveCopy={draft.from && draft.from.source !== 'example' ? () => void saveDraft(true) : null}
          onRegisterUncommitted={editor.registerUncommittedCheck}
          saveLabel={draft.from && draft.from.source !== 'example' ? t('editor.save') : t('editor.saveToMyTunes')}
          canDelete={!!draft.from && draft.from.source !== 'example'}
          onSave={() => void saveDraft()}
          changed={unsaved}
          onDiscard={() => leaveEditor(false)}
          onKeepDraft={() => leaveEditor(true)}
          earlier={earlierDraft ? { title: draftTitle(earlierDraft), onOpen: () => openDraft(earlierDraft) } : null}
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
      {fullscreen && (
        <FullscreenBar
          readiness={shownReadiness}
          playing={playing}
          paused={pausedAt !== null}
          onToggle={toggle}
          onStop={stop}
          onPause={pause}
          position={readout}
          setlistStatus={setlistStatusText}
          notice={notice}
          noticeIsNews={noticeIsNews}
          bpm={bpm}
          onTapTempo={tapTempo}
          onExitFullscreen={exitFullscreen}
        />
      )}
      {!wide && !fullscreen && (
        <PhoneChrome
          playProps={playProps}
          chordPanelProps={chordPanelProps}
          libraryOpen={libraryOpen}
          libraryTab={libraryTab}
          settingsOpen={Boolean(settingsOpen)}
          labOpen={!!lab}
          chordsOpen={chordsOpen}
          phoneSheet={phoneSheet}
          onPhoneSheetChange={setPhoneSheet}
          onChordsOpenChange={setChordsOpen}
          onSelectLibrary={() => {
            setLibraryTab('tunes')
            setLibraryOpen(true)
          }}
          onSelectStand={() => setLibraryOpen(false)}
          onSelectSetlists={() => {
            setSearchQuery('')
            setLibraryTab('setlists')
            setLibraryOpen(true)
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}
      </>
      )}

      {wide && !fullscreen && !editing && (
        <StatusBar
          notice={atStart ? notice : null}
          lang={lang}
          onLang={setLangState}
          tuneTitle={atStart ? null : chart.title}
          onWhatsNew={() => setAsked('news')}
          onShortcuts={() => setAsked('keys')}
          onSettings={() => setSettingsOpen(true)}
        />
      )}

      {fileOver && <div className="file-drop">{t('import.drop')}</div>}
      <ImportDialog
        open={importOpen}
        offered={offered}
        dropped={dropped}
        onClose={() => {
          setImportOpen(false)
          setDropped([])
          setOffered('')
        }}
        onImport={importText}
        tunes={tunes}
        onBackup={() => downloadBackup(tunes, setlists.setlists, myStyles)}
      />

      {welcome && (
        <WelcomeDialog
          lang={lang}
          onLang={setLangState}
          theme={theme}
          onTheme={setTheme}
          onClose={() => {
            saveWelcomed()
            setWelcome(false)
          }}
          onStart={(player, backing) => {
            saveWelcomed()
            setWelcome(false)
            if (player) choosePlayer(player)
            chooseBacking(backing, player)
          }}
        />
      )}
      {asked === 'history' && (
        <HistoryDialog
          log={practiceLog}
          tunes={tunes}
          favorites={favorites}
          onClose={() => setAsked(null)}
          onSelect={(id) => {
            setAsked(null)
            selectSong(id)
          }}
        />
      )}
      {asked === 'news' && <WhatsNewDialog lang={lang} onClose={() => setAsked(null)} />}
      {asked === 'keys' && <ShortcutsDialog onClose={() => setAsked(null)} />}
      {settingsOpen && (
        <SettingsDialog
          at={settingsOpen === true ? undefined : settingsOpen}
          player={iPlay}
          onPlayer={(player) => {
            choosePlayer(player)
            setMuted((all) => ({ ...all, ...playerSetup(player).muted }))
          }}
          backing={backingOf(muted, iPlay)}
          onBacking={(backing) => chooseBacking(backing, iPlay)}
          onClose={() => setSettingsOpen(false)}
          theme={theme}
          onTheme={setTheme}
          accent={accent}
          onAccent={setAccent}
          chartScale={chartScale}
          onChartScale={setChartScale}
          chordFont={chordFont}
          onChordFont={setChordFont}
          chordNames={chordNames}
          onChordNames={setChordNames}
          look={look}
          onLook={(next) => {
            setLook(next)
            saveLook(next)
          }}
          countInSound={countInSound}
          onCountInSound={(sound) => {
            countInSoundRef.current = sound
            setCountInSound(sound)
            saveCountInSound(sound)
          }}
          countInVolume={volumes.count}
          onCountInVolume={(v) => setVolumes((all) => ({ ...all, count: v }))}
          onOutput={(id) => playerRef.current?.setOutput(id) ?? Promise.resolve(false)}
          showLyrics={showLyrics}
          onShowLyrics={setShowLyrics}
          showMelody={showMelody}
          onShowMelody={(show) => {
            setShowMelody(show)
            saveShowMelody(show)
          }}
          instrument={instrument}
          onInstrument={setInstrument}
          keyPc={keyPc}
          minor={chart.minor}
          swing={swing}
          styleSwing={atTempo(style, bpm).swing}
          swingDisabled={styleId === LAB_STYLE}
          onSwing={(nextSwing) => changeArrangement({ swing: nextSwing })}
          countIn={practice.countIn}
          onCountIn={(countIn) => changePractice({ ...practice, countIn })}
          pedal={pedal}
          clickBeats={clickBeats}
          onClickBeats={chooseClickBeats}
          clickSound={clickSound}
          onClickSound={chooseClickSound}
          clickMuted={muted.click}
          clickVolume={volumes.click}
          onToggleClick={() => setMuted((all) => ({ ...all, click: !all.click }))}
          onClickVolume={(v) => setVolumes((all) => ({ ...all, click: v }))}
          sounds={sounds}
          onSound={chooseSound}
          tuning={tuning}
          onTuning={setTuning}
          sync={latencyOffset}
          onSync={setLatencyOffset}
          wakeDelay={wakeDelay}
          onWakeDelay={(ms) => {
            setWakeDelay(ms)
            saveWakeDelay(ms)
          }}
          lang={lang}
          onLang={setLangState}
          onBackup={() => downloadBackup(tunes, setlists.setlists, myStyles)}
          onRestore={() => {
            setSettingsOpen(false)
            setImportOpen(true)
          }}
          onShortcuts={() => {
            setSettingsOpen(false)
            setAsked('keys')
          }}
          onWhatsNew={() => {
            setSettingsOpen(false)
            setAsked('news')
          }}
          onResetAll={resetAllSettings}
        />
      )}
    </div>
      {printing && <PrintDialog {...printing} chordNames={chordNames} plain={chordFont === 'Plain'} onClose={() => setPrinting(null)} />}
    </ChartLookContext>
  )
}
