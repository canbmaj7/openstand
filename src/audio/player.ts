import { t } from '../i18n'
import { applyOutput, loadOutput } from './audioOutput'
import { MIDIControllers } from 'spessasynth_core'
import { Sequencer, WorkletSynthesizer } from 'spessasynth_lib'
import processorUrl from 'spessasynth_lib/dist/spessasynth_processor.min.js?url'
import { masterGainFor } from './constants'
import { applyReverb, DEFAULT_REVERB } from './reverb'
import { coveredByOpening, fetchSounds, soundFilesFor, throughLostConnections, type LoadedSounds } from './soundBank'
import { OPENING, SOUND_FILES } from './soundFiles'
import { checkHeadphones, type Heard } from './headphoneCheck'
import { startTake, type RunningTake } from './takeRecorder'
import { applyTuning, centsForA4, clampA4, DEFAULT_A4 } from './tuning'
import { wakeSpeaker } from './wakeDelay'

export { masterGainFor }
const STAYS_AWAKE = 15_000 // ms a speaker is taken to stay on after the last note
const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown'] as const

// Thin layer over SpessaSynth: sound bank loading, MIDI playback, mixer
// A browser doesn't match a worklet to a file the page asked for early (see preloadPlayer in vite.config.ts),
// but it does match a plain download: take the code that way and hand it over.
async function addProcessor(ctx: AudioContext): Promise<void> {
  let url: string | undefined
  let lost: unknown
  try {
    const response = await fetch(processorUrl)
    if (!response.ok) throw new Error(`${response.status}`)
    url = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'text/javascript' }))
    await ctx.audioWorklet.addModule(url)
  } catch (err) {
    if (err instanceof TypeError) lost = err
    // Whatever the second way says, a lost connection was the reason: that is worth another try
    await ctx.audioWorklet.addModule(processorUrl).catch((second: unknown) => {
      throw lost ?? second
    })
  } finally {
    if (url) URL.revokeObjectURL(url)
  }
}

export class Player {
  private ctx: AudioContext | null = null
  private synth: WorkletSynthesizer | null = null
  private seq: Sequencer | null = null
  private volumes = new Map<number, number>()
  private reverb = DEFAULT_REVERB
  private tuning = DEFAULT_A4
  // Loads go one at a time, so a warm-up load can't replace the song the user asked for
  private loading: Promise<void> = Promise.resolve()
  private playRequested = false
  private gone = new AbortController() // stops what still waits when the player is given up
  private heldAt: { seconds: number; until: number } | null = null
  private startedAt = 0 // where the song was entered: the clock can't be before it
  private latencyOffset = 0
  private removeUnlock: () => void = () => {}
  private added = new Set<string>() // sound files the synthesizer has
  private here = new Map<string, LoadedSounds>() // downloaded, not given to the synthesizer yet
  private coming = new Map<string, Promise<LoadedSounds[]>>() // on their way, or waiting for the band to stop
  private arrived = new Map<string, number>() // how much of each file is in, 0 to 1
  private wanted: string[] = [] // what the tune on the stand can't play without
  private next: string[] = [] // all of its files: the first of the rest to come
  private pursued = new Set<string>()
  private trouble: string | null = null
  private stops = 0
  onSounds: () => void = () => {} // something changed in what `awaited` tells
  private wakeDelay = 0
  private lastSound = -Infinity
  private asked = 0 // counts plays and stops: a play that waited checks that it is still wanted
  onEnded: () => void = () => {}

  constructor() {
    if (typeof AudioContext === 'undefined') return
    try {
      this.ctx = new AudioContext({ sampleRate: 44100 })
    } catch {
      return
    }
    const chosen = loadOutput()
    if (chosen) void applyOutput(this.ctx, chosen)
    // On iPhone, Web Audio is silenced by the ring/silent switch unless the session is "playback"
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    // Phones open the audio output on the first touch; doing it then, rather than on play, saves that wait
    const ctx = this.ctx
    const unlock = () => {
      if (ctx.state === 'running' || ctx.state === 'closed') {
        this.removeUnlock()
        return
      }
      void ctx.resume().then(
        () => {
          if (ctx.state === 'running') this.removeUnlock()
        },
        () => {},
      )
    }
    this.removeUnlock = () => {
      for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, true)
    }
    for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, true)
  }

  get supported(): boolean {
    return this.ctx !== null
  }

  // The output stage: the General MIDI sound bank plays well below full scale, so the band is
  // raised by about 10 dB, and a fast limiter catches the peaks so nothing distorts.
  // The mixer's master fader sets `masterGain`; the meter reads what leaves the limiter.
  private masterGain: GainNode | null = null
  private masterVolume = 100
  private meter: AnalyserNode | null = null
  private output: AudioNode | null = null
  private meterBuffer = new Float32Array(1024)

  setOutput(id: string): Promise<boolean> {
    return this.ctx ? applyOutput(this.ctx, id) : Promise.resolve(false)
  }

  private master(ctx: AudioContext): AudioNode {
    this.masterGain = new GainNode(ctx, { gain: masterGainFor(this.masterVolume) })
    this.meter = new AnalyserNode(ctx, { fftSize: 1024 })
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -8, knee: 4, ratio: 12, attack: 0.002, release: 0.15 })
    this.masterGain.connect(limiter).connect(ctx.destination)
    limiter.connect(this.meter)
    this.output = limiter
    return this.masterGain
  }

  // Master volume on the mixer's 0-127 scale; 100 is the normal level, 127 about 4 dB more
  setMasterVolume(volume: number): void {
    this.masterVolume = volume
    if (this.ctx) this.masterGain?.gain.setTargetAtTime(masterGainFor(volume), this.ctx.currentTime, 0.02)
  }

  // Records the microphone, with the band mixed in when it can't be heard by the microphone
  record(mic: MediaStream, withBand: boolean): RunningTake | null {
    if (!this.ctx || !this.output) return null
    const latency = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0) + this.latencyOffset
    return startTake(this.ctx, mic, withBand ? { output: this.output, latency } : null)
  }

  /** Whether the microphone hears what the band plays through, at the volume it plays now. */
  async hears(mic: MediaStream): Promise<Heard | null> {
    return this.ctx && this.masterGain ? checkHeadphones(this.ctx, mic, this.masterGain) : null
  }

  // Output level now, in dBFS: the peak and the average (RMS) of the last 23 ms
  level(): { peak: number; rms: number } {
    const buffer = this.meterBuffer
    if (!this.meter) return { peak: -100, rms: -100 }
    this.meter.getFloatTimeDomainData(buffer)
    let peak = 0
    let sum = 0
    for (const v of buffer) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
    const db = (x: number) => (x > 1e-5 ? 20 * Math.log10(x) : -100)
    return { peak: db(peak), rms: db(Math.sqrt(sum / buffer.length)) }
  }

  /** Ready to play once the first tune's sounds are in; loadRest brings the others. */
  async init(sounds: Promise<LoadedSounds[]>): Promise<void> {
    const ctx = this.ctx
    if (!ctx || !ctx.audioWorklet) throw new Error("This browser can't play audio.")
    const [first] = await Promise.all([sounds, throughLostConnections(() => addProcessor(ctx), () => {}, this.gone.signal)])
    const synth = new WorkletSynthesizer(ctx)
    synth.connect(this.master(ctx))
    this.synth = synth
    for (const file of first) await this.add(file)
    await synth.isReady

    const seq = new Sequencer(synth, { skipToFirstNoteOn: false })
    seq.loopCount = 0
    seq.eventHandler.addEvent('songEnded', 'player', () => {
      this.lastSound = performance.now()
      this.onEnded()
    })

    this.seq = seq
    this.applyTuning()
  }

  // Adding a file resets the synthesizer, so it happens between songs
  private async add({ name, data }: LoadedSounds): Promise<void> {
    if (!this.synth || this.added.has(name)) return
    this.added.add(name)
    this.coming.delete(name)
    this.here.delete(name)
    const banks = this.synth.soundBankManager
    await banks.addSoundBank(data, name)
    // The first bank in the list wins: the full sounds go before the ones that stood in for them
    if (name !== OPENING && this.added.has(OPENING)) banks.priorityOrder = [...[...this.added].filter((n) => n !== OPENING), OPENING]
  }

  private fetch(name: string, priority: RequestPriority = 'high'): Promise<LoadedSounds[]> {
    let job = this.coming.get(name)
    if (!job) {
      job = fetchSounds([name], {
        priority,
        onProgress: (ratio) => {
          this.arrived.set(name, ratio)
          if (this.wanted.includes(name)) this.onSounds()
        },
      })
      this.coming.set(name, job)
      job.then(
        (files) => files.forEach((file) => this.here.set(file.name, file)),
        () => {},
      )
      job.catch(() => this.coming.delete(name)) // asked for again when a tune needs it
    }
    return job
  }

  /** The tune on the stand plays this: its sounds come before all others. */
  want(midi: Uint8Array): void {
    const standIn = this.added.has(OPENING) ? coveredByOpening(midi) : []
    this.next = soundFilesFor(midi)
    this.wanted = this.next.filter((name) => !standIn.includes(name))
    this.trouble = null
    for (const name of this.missing()) this.pursue(name)
    this.onSounds()
  }

  /** The sounds the tune still waits for, how far they are, and what is in the way; null when it can play. */
  get awaited(): { progress: number; trouble: string | null } | null {
    if (!this.missing().length) return null
    const progress = this.wanted.reduce((sum, name) => sum + (this.has(name) ? 1 : (this.arrived.get(name) ?? 0)), 0) / this.wanted.length
    return { progress, trouble: this.trouble }
  }

  private has(name: string): boolean {
    return this.added.has(name) || this.here.has(name)
  }

  private missing(): string[] {
    return this.wanted.filter((name) => !this.has(name))
  }

  // Keeps at a file until it is in, also through a lost connection
  private pursue(name: string): void {
    if (this.pursued.has(name)) return
    this.pursued.add(name)
    const lost = () => {
      this.trouble = t('audio.connectionLost')
      this.onSounds()
    }
    throughLostConnections(() => this.fetch(name), lost, this.gone.signal)
      .then(
        () => {
          this.trouble = null
        },
        (err: unknown) => {
          this.trouble = err instanceof Error ? err.message : String(err)
        },
      )
      .finally(() => {
        this.pursued.delete(name)
        this.onSounds()
      })
  }

  /** Brings the instruments the first tune didn't need, one file at a time, for the next styles and for playing offline. */
  async loadRest(): Promise<void> {
    const left = new Set(SOUND_FILES.map((f) => f.name))
    while (left.size) {
      // On a slow connection two downloads take turns: the tune on the stand goes first
      await Promise.allSettled(this.missing().map((name) => this.coming.get(name)))
      const name = this.next.find((n) => left.has(n)) ?? [...left][0]
      left.delete(name)
      if (this.added.has(name)) continue
      const files = await this.fetch(name, 'low')
      this.loading = this.loading.then(async () => {
        if (!this.isPlaying) for (const file of files) await this.add(file)
      })
      await this.loading
    }
  }

  /** Time for a sleeping Bluetooth speaker to wake up before the first beat, in ms. */
  setWakeDelay(ms: number): void {
    this.wakeDelay = ms
  }

  // Loads the MIDI and starts playing from the given time (seconds of MIDI time).
  // False when it was stopped while its sounds came, or something else was started while the speaker woke up.
  async play(midi: Uint8Array, fromSeconds = 0): Promise<boolean> {
    const seq = this.requireSeq()
    const ctx = this.ctx
    if (!ctx || ctx.state === 'closed') {
      throw new Error("Couldn't start the audio. Check your sound output and try Play again.")
    }
    this.playRequested = true
    const asked = ++this.asked
    const stops = this.stops
    const asleep = this.wakeDelay > 0 && !this.isPlaying && performance.now() - this.lastSound > STAYS_AWAKE
    const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume()
    resumed.catch(() => {})
    // A new song resets the sequencer's clock, which is wrong until the jump has been made
    const hold = () => {
      this.heldAt = fromSeconds > 0 ? { seconds: fromSeconds, until: performance.now() + 2000 } : null
    }
    hold()
    await this.load(midi, 'arrangement.mid')
    if (stops !== this.stops) return false
    this.startedAt = fromSeconds
    try {
      await resumed
    } catch {
      throw new Error("Couldn't start the audio. Check your sound output and try Play again.")
    }
    if (ctx.state !== 'running') {
      throw new Error("Couldn't start the audio. Check your sound output and try Play again.")
    }
    if (asleep) {
      wakeSpeaker(ctx, this.wakeDelay)
      await new Promise((resolve) => setTimeout(resolve, this.wakeDelay))
      if (asked !== this.asked) return false
    }
    this.removeUnlock()
    this.applyVolumes()
    this.applyReverb()
    this.applyTuning()
    hold()
    if (fromSeconds > 0) {
      seq.eventHandler.addEvent('timeChange', 'player-jump', () => {
        seq.eventHandler.removeEvent('timeChange', 'player-jump')
        this.heldAt = null
      })
      seq.currentTime = fromSeconds
    }
    seq.play()
    return true
  }

  // Loads silent songs so their samples are decoded before they are needed.
  // Stops as soon as the user presses play; the rest is decoded on the way.
  async warmUp(songs: Uint8Array[]): Promise<void> {
    for (const midi of songs) {
      if (this.playRequested) return
      await this.load(midi, 'warm-up.mid')
    }
  }

  private load(midi: Uint8Array, fileName: string): Promise<void> {
    const seq = this.requireSeq()
    // Don't wait for full sounds while the opening file can play the tune; use them if they are in, though
    const standIn = this.added.has(OPENING) ? coveredByOpening(midi) : []
    const missing = soundFilesFor(midi).filter((name) => !this.added.has(name) && (!standIn.includes(name) || this.here.has(name)))
    const files = Promise.all(missing.map((name) => this.fetch(name)))
    files.catch(() => {})
    const next = this.loading.then(async () => {
      for (const file of (await files).flat()) await this.add(file)
      await new Promise<void>((resolve) => {
        seq.eventHandler.addEvent('songChange', 'player-load', () => {
          seq.eventHandler.removeEvent('songChange', 'player-load')
          resolve()
        })
        // Çalarken yüklenen şarkı konuma atlanana dek baştan (sayımdan) duyulur
        // A song loaded while playing is heard from its count-in until the jump is made
        seq.pause()
        seq.loadNewSongList([{ binary: midi.slice().buffer, fileName }])
      })
    })
    this.loading = next.catch(() => {}) // a failed download must not block the next song
    return next
  }

  stop(): void {
    this.asked++
    this.stops++
    if (!this.seq || !this.synth) return
    if (this.isPlaying) this.lastSound = performance.now()
    this.heldAt = null
    this.startedAt = 0
    this.seq.pause()
    this.seq.currentTime = 0
    this.synth.stopAll(true)
  }

  async dispose(): Promise<void> {
    this.gone.abort()
    this.removeUnlock()
    this.stop()
    if (this.ctx && this.ctx.state !== 'closed') {
      await this.ctx.close().catch(() => {})
    }
  }

  get isPlaying(): boolean {
    return !!this.seq && !this.seq.paused && !this.seq.isFinished
  }

  // Position inside the playing MIDI (seconds at the base tempo)
  get position(): number {
    return this.jumpingTo() ?? Math.max(this.startedAt, this.seq?.currentTime ?? 0)
  }

  // Where the music is about to go on from, while the sequencer has not got there yet
  private jumpingTo(): number | null {
    return this.heldAt && performance.now() < this.heldAt.until ? this.heldAt.seconds : null
  }

  // Position of what can be heard right now: the output (phone speaker, Bluetooth) plays a little
  // behind the synthesizer, so the chart follows the ears rather than the synthesizer.
  // The audio clock moves in steps; the smoothed clock keeps the chart's highlight gliding.
  get heardPosition(): number {
    const seq = this.seq
    if (!seq || !this.ctx) return 0
    const latency = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0) + this.latencyOffset
    return Math.max(0, (this.jumpingTo() ?? Math.max(this.startedAt, seq.currentHighResolutionTime)) - latency * seq.playbackRate)
  }

  // Extra output latency in milliseconds, for outputs (such as Bluetooth) that do not report their delay
  setLatencyOffset(ms: number): void {
    this.latencyOffset = ms / 1000
  }

  setRate(rate: number): void {
    if (this.seq) this.seq.playbackRate = rate
  }

  setVolume(channel: number, volume: number): void {
    this.volumes.set(channel, volume)
    this.applyVolume(channel, volume)
  }

  private applyVolumes(): void {
    this.volumes.forEach((v, ch) => this.applyVolume(ch, v))
  }

  // Locks the volume so controllers in the MIDI file cannot override the mixer
  private applyVolume(channel: number, volume: number): void {
    const midiChannel = this.synth?.midiChannels[channel]
    if (!this.synth || !midiChannel) return
    midiChannel.lockController(MIDIControllers.mainVolume, false)
    this.synth.controllerChange(channel, MIDIControllers.mainVolume, Math.round(volume))
    midiChannel.lockController(MIDIControllers.mainVolume, true)
  }

  setReverb(reverb: number): void {
    this.reverb = reverb
    this.applyReverb()
  }

  private applyReverb(): void {
    if (this.synth) applyReverb(this.synth, this.reverb)
  }

  setTuning(hz: number): void {
    this.tuning = clampA4(hz)
    this.applyTuning()
  }

  private applyTuning(): void {
    if (this.synth) applyTuning(this.synth, centsForA4(this.tuning))
  }

  private requireSeq(): Sequencer {
    if (!this.seq) throw new Error('Player is not ready yet')
    return this.seq
  }
}
