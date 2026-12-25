// Play, pause and next on the lock screen, the headphones and the media keys of a keyboard. Browsers give
// these to a page only while an audio element of its own plays, and the band comes out of Web Audio: so a
// silent recording plays along with it, long enough (over five seconds) to count as music.

const SECONDS = 10
const RATE = 8000
const LINGER = 5000 // ms the controls stay after the last note: the next tune of a setlist may be coming

/** A WAV file with nothing in it. */
export function silentWav(seconds = SECONDS): Uint8Array<ArrayBuffer> {
  const samples = seconds * RATE
  const wav = new Uint8Array(44 + samples).fill(128, 44) // the middle of eight bits is silence
  const view = new DataView(wav.buffer)
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  text(36, 'data')
  view.setUint32(40, samples, true)
  return wav
}

export type LockScreenAction = 'play' | 'pause' | 'stop' | 'nexttrack' | 'previoustrack'

export interface LockScreenTune {
  title: string
  artist: string
  album: string
}

const session = () => (typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : null)

let silence: HTMLAudioElement | null = null
let leaving = 0
let letGo = false // paused by us
let interrupted: () => void = () => {}

/** What to do when the phone itself stops the sound: headphones pulled out, a call, another app that plays. */
export function onInterrupted(run: () => void): void {
  interrupted = run
}

function quiet(): void {
  letGo = true
  silence?.pause()
}

/** Starts the silent recording. Called while the player's touch still counts, or a phone refuses it. */
export function holdLockScreen(): void {
  if (!session()) return
  window.clearTimeout(leaving)
  if (!silence) {
    silence = new Audio(URL.createObjectURL(new Blob([silentWav()], { type: 'audio/wav' })))
    silence.loop = true
    silence.addEventListener('pause', () => {
      if (silence?.paused && !letGo) interrupted()
    })
  }
  letGo = false
  silence.play().catch(() => {}) // refused: the band plays all the same, without the controls
}

export function showOnLockScreen(tune: LockScreenTune, state: 'playing' | 'paused'): void {
  const media = session()
  if (!media) return
  window.clearTimeout(leaving)
  media.metadata = new MediaMetadata({ ...tune, artwork: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) })
  media.playbackState = state
  if (state === 'paused') quiet()
  else if (silence?.paused) holdLockScreen()
}

/** Takes the controls away, a little later. */
export function leaveLockScreen(): void {
  const media = session()
  if (!media || !silence) return
  window.clearTimeout(leaving)
  media.playbackState = 'paused'
  leaving = window.setTimeout(() => {
    quiet()
    media.metadata = null
    media.playbackState = 'none'
  }, LINGER)
}

/** What a button does; null takes the button away. */
export function onLockScreen(action: LockScreenAction, run: (() => void) | null): void {
  try {
    session()?.setActionHandler(action, run)
  } catch {
    // This browser doesn't know the button
  }
}
