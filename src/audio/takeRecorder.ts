// Records the player through the microphone, alone or mixed with the band.

export interface TakeAudio {
  blob: Blob
  seconds: number
}

const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus'] as const
const DEFAULT_INPUT_LATENCY = 0.02

export const takesSupported = (): boolean =>
  typeof MediaRecorder !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

export const fileExtension = (type: string): string => (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm')

type AudioSession = { type: string }
const audioSession = () => (navigator as Navigator & { audioSession?: AudioSession }).audioSession

/** Opens the microphone for an instrument: none of the clean-up meant for calls. */
export async function openMicrophone(): Promise<MediaStream> {
  const session = audioSession()
  if (session) session.type = 'play-and-record'
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch (e) {
    if (session) session.type = 'playback'
    throw e
  }
}

export function closeMicrophone(mic: MediaStream): void {
  for (const track of mic.getTracks()) track.stop()
  const session = audioSession()
  // On iPhone "playback" is what keeps the band audible with the silent switch on
  if (session) session.type = 'playback'
}

/** How late the microphone hears a note played along with the band, in seconds. */
export function roundTrip(outputLatency: number, inputLatency: number | undefined): number {
  return Math.min(1, Math.max(0, outputLatency + (inputLatency ?? DEFAULT_INPUT_LATENCY)))
}

export interface RunningTake {
  stop: () => Promise<TakeAudio>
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
  const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
  const recorder = new MediaRecorder(mix.stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 160_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  const began = performance.now()
  recorder.start(1000)

  return {
    stop: () =>
      new Promise((resolve) => {
        const seconds = (performance.now() - began) / 1000
        const done = () => {
          source.disconnect()
          if (band && delay) {
            band.output.disconnect(delay)
            delay.disconnect()
          }
          resolve({ blob: new Blob(chunks, { type: recorder.mimeType || type || 'audio/webm' }), seconds })
        }
        // The microphone may have been unplugged, which ends the recorder by itself
        if (recorder.state === 'inactive') return done()
        recorder.onstop = done
        recorder.stop()
      }),
  }
}
