// Records the player through the microphone, alone or mixed with the band.

export interface TakeAudio {
  blob: Blob
  seconds: number
  parts?: { player: Blob; band: Blob } // apart, when the band was mixed in
}

const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus'] as const
const DEFAULT_INPUT_LATENCY = 0.02

export const takesSupported = (): boolean =>
  typeof MediaRecorder !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

export const fileExtension = (type: string): string => (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm')

type AudioSession = { type: string }
const audioSession = () => (navigator as Navigator & { audioSession?: AudioSession }).audioSession

// While one microphone takes over from another, both are open for a moment
const opened = new Set<MediaStream>()

/** Opens the microphone for an instrument: none of the clean-up meant for calls. */
export async function openMicrophone(id = ''): Promise<MediaStream> {
  const session = audioSession()
  if (session) session.type = 'play-and-record'
  const open = (device: MediaTrackConstraints) =>
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...device } })
  try {
    // The chosen one may not be plugged in today
    const chosen = id ? open({ deviceId: { exact: id } }) : open({})
    const mic = await chosen.catch((e: DOMException) => {
      if (!id || e.name === 'NotAllowedError') throw e
      return open({})
    })
    opened.add(mic)
    return mic
  } catch (e) {
    if (session && !opened.size) session.type = 'playback'
    throw e
  }
}

export function closeMicrophone(mic: MediaStream): void {
  for (const track of mic.getTracks()) track.stop()
  opened.delete(mic)
  const session = audioSession()
  // On iPhone "playback" is what keeps the band audible with the silent switch on
  if (session && !opened.size) session.type = 'playback'
}

/** How late the microphone hears a note played along with the band, in seconds. */
export function roundTrip(outputLatency: number, inputLatency: number | undefined): number {
  return Math.min(1, Math.max(0, outputLatency + (inputLatency ?? DEFAULT_INPUT_LATENCY)))
}

export interface RunningTake {
  stop: () => Promise<TakeAudio>
}

/** Records one stream; null where the browser can't run another recorder. */
function recorderOf(stream: MediaStream, audioBitsPerSecond: number) {
  const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
  const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  recorder.start(1000)
  return () =>
    new Promise<Blob>((resolve) => {
      const done = () => resolve(new Blob(chunks, { type: recorder.mimeType || type || 'audio/webm' }))
      // The microphone may have been unplugged, which ends the recorder by itself
      if (recorder.state === 'inactive') return done()
      recorder.onstop = done
      recorder.stop()
    })
}

/** Starts a take. With `band` (headphones on), the band is mixed in, delayed so that both line up. */
export function startTake(ctx: AudioContext, mic: MediaStream, band: { output: AudioNode; latency: number } | null): RunningTake {
  const mix = new MediaStreamAudioDestinationNode(ctx)
  const source = new MediaStreamAudioSourceNode(ctx, { mediaStream: mic })
  source.connect(mix)
  let delay: DelayNode | null = null
  if (band) {
    const settings = mic.getAudioTracks()[0]?.getSettings() as (MediaTrackSettings & { latency?: number }) | undefined
    delay = new DelayNode(ctx, { maxDelayTime: 1, delayTime: roundTrip(band.latency, settings?.latency) })
    band.output.connect(delay).connect(mix)
  }
  const stopMix = recorderOf(mix.stream, 160_000)
  // The two apart as well, for setting their balance and timing later; the take itself doesn't depend on it
  let stopParts: (() => Promise<Blob>)[] = []
  if (delay) {
    try {
      const player = new MediaStreamAudioDestinationNode(ctx, { channelCount: 1 })
      const others = new MediaStreamAudioDestinationNode(ctx)
      source.connect(player)
      delay.connect(others)
      stopParts = [recorderOf(player.stream, 96_000), recorderOf(others.stream, 128_000)]
    } catch {
      stopParts = []
    }
  }
  const began = performance.now()

  return {
    stop: async () => {
      const seconds = (performance.now() - began) / 1000
      const [blob, player, others] = await Promise.all([stopMix(), ...stopParts.map((stop) => stop().catch(() => null))])
      source.disconnect()
      if (band && delay) {
        band.output.disconnect(delay)
        delay.disconnect()
      }
      return { blob: blob!, seconds, ...(player?.size && others?.size ? { parts: { player, band: others } } : {}) }
    },
  }
}
