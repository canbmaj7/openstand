import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { BALANCE_RANGE, isMixed, NO_MIX, openParts, SHIFT_RANGE, type TakeMix } from '../audio/takeMix'
import { fileExtension } from '../audio/takeRecorder'
import { getLang, useT } from '../i18n'
import type { Take } from '../library/takes'
import { downloadBlob } from './download'
import { canSend, canSendFile, send } from './sendTo'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
// How far the slider is filled, for a range that goes as far below zero as above
const fill = (value: number, range: number) => ({ '--slider-pct': `${((value + range) / (2 * range)) * 100}%` }) as CSSProperties

interface TakeRowProps {
  take: Take
  bandPlaying: boolean
  onRemove: () => void
  onMix: (mix: TakeMix) => void
}

export function TakeRow({ take, bandPlaying, onRemove, onMix }: TakeRowProps) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const [open, setOpen] = useState(false)
  const [mix, setMix] = useState<TakeMix>(take.mix ?? NO_MIX)
  const [audio, setAudio] = useState<{ url: string; blob: Blob } | null>(null)
  const [failed, setFailed] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const parts = useRef<ReturnType<typeof openParts> | null>(null)
  const resume = useRef({ at: 0, playing: true })
  const when = new Date(take.createdAt).toLocaleString(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  // The recording as it was made, or mixed again a moment after a slider has come to rest
  useEffect(() => {
    if (!open) return
    let live = true
    let url = ''
    const show = (blob: Blob) => {
      if (!live) return
      url = URL.createObjectURL(blob)
      setAudio({ url, blob })
    }
    const timer = window.setTimeout(async () => {
      if (!take.parts || !isMixed(mix)) return show(take.blob)
      try {
        parts.current ??= openParts(take.parts)
        show((await parts.current)(mix))
      } catch {
        parts.current = null
        if (live) setFailed(true)
        show(take.blob)
      }
    }, audioRef.current ? 250 : 0)
    return () => {
      live = false
      window.clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [open, mix, take.blob, take.parts])

  useEffect(() => {
    if (bandPlaying) audioRef.current?.pause()
  }, [bandPlaying])

  const toggle = () => {
    resume.current = { at: 0, playing: true }
    setAudio(null)
    if (open) parts.current = null // two decoded recordings are a lot of memory
    setOpen(!open)
  }
  const change = (next: TakeMix) => {
    const el = audioRef.current
    if (el) resume.current = { at: el.currentTime, playing: !el.paused }
    setMix(next)
    onMix(next)
  }
  /** What is heard now, as a file. */
  const file = async () => {
    let blob = take.blob
    if (take.parts && isMixed(mix)) blob = open && audio ? audio.blob : await openParts(take.parts).then((render) => render(mix), () => take.blob)
    const name = take.title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'take'
    const ending = blob.type === 'audio/wav' ? 'wav' : fileExtension(blob.type)
    return new File([blob], `${name} ${new Date(take.createdAt).toISOString().slice(0, 10)}.${ending}`, { type: blob.type.split(';')[0] })
  }
  const save = async () => {
    const saved = await file()
    downloadBlob(saved, saved.name, saved.type)
  }
  const sendIt = async () => {
    const saved = await file()
    if (!canSendFile(saved) || !(await send({ files: [saved], title: take.title }))) downloadBlob(saved, saved.name, saved.type)
  }

  return (
    <li className="take">
      <div className="take-row">
        <button type="button" className="take-open" aria-expanded={open} aria-label={t('takes.listenAria', { when })} onClick={toggle}>
          <span>{when}</span>
          <span className="take-meta">
            {clock(take.seconds)} · {take.bpm} {t('practice.bpmUnit')}
          </span>
        </button>
        {canSend() && (
          <button type="button" className="take-action" onClick={() => void sendIt()}>
            {t('share.send')}
          </button>
        )}
        <button type="button" className="take-action" onClick={() => void save()}>
          {t('takes.download')}
        </button>
        <button
          type="button"
          className={confirming ? 'take-action take-action-sure' : 'take-action'}
          onBlur={() => setConfirming(false)}
          onClick={() => (confirming ? onRemove() : setConfirming(true))}
        >
          {confirming ? t('takes.deleteSure') : t('takes.delete')}
        </button>
      </div>
      {open && audio && (
        <audio
          ref={audioRef}
          className="take-audio"
          controls
          src={audio.url}
          onLoadedMetadata={(e) => {
            const { at, playing } = resume.current
            if (at) e.currentTarget.currentTime = Math.min(at, e.currentTarget.duration || at)
            if (playing && !bandPlaying) void e.currentTarget.play().catch(() => {})
          }}
        />
      )}
      {open && take.parts && (
        <div className="take-mix">
          <label>
            <span>
              {t('takes.balance')} <span className="take-mix-value">{mix.balance === 0 ? t('takes.balance.even') : t(mix.balance > 0 ? 'takes.balance.you' : 'takes.balance.band', { dB: Math.abs(mix.balance) })}</span>
            </span>
            <input type="range" className="panel-slider" aria-label={t('takes.balance')} min={-BALANCE_RANGE} max={BALANCE_RANGE} step={1} style={fill(mix.balance, BALANCE_RANGE)} value={mix.balance} onChange={(e) => change({ ...mix, balance: Number(e.target.value) })} />
          </label>
          <label>
            <span>
              {t('takes.timing')} <span className="take-mix-value">{mix.shift === 0 ? t('takes.timing.none') : t(mix.shift > 0 ? 'takes.timing.earlier' : 'takes.timing.later', { ms: Math.abs(mix.shift) })}</span>
            </span>
            <input type="range" className="panel-slider" aria-label={t('takes.timing')} min={-SHIFT_RANGE} max={SHIFT_RANGE} step={5} style={fill(mix.shift, SHIFT_RANGE)} value={mix.shift} onChange={(e) => change({ ...mix, shift: Number(e.target.value) })} />
          </label>
          {failed && <p className="takes-note" role="alert">{t('takes.mixFailed')}</p>}
        </div>
      )}
    </li>
  )
}
