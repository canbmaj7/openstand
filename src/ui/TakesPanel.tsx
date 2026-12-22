import { useEffect, useRef, useState } from 'react'
import { fileExtension, takesSupported } from '../audio/takeRecorder'
import { getLang, useT } from '../i18n'
import type { Take } from '../library/takes'
import { downloadBlob } from './download'
import type { Takes } from './useTakes'
import './takes.css'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function TakeRow({ take, bandPlaying, onRemove }: { take: Take; bandPlaying: boolean; onRemove: () => void }) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const when = new Date(take.createdAt).toLocaleString(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
  useEffect(() => {
    if (bandPlaying) audioRef.current?.pause()
  }, [bandPlaying])

  return (
    <li className="take">
      <div className="take-row">
        <button type="button" className="take-open" aria-expanded={url !== null} aria-label={t('takes.listenAria', { when })} onClick={() => setUrl(url ? null : URL.createObjectURL(take.blob))}>
          <span>{when}</span>
          <span className="take-meta">
            {clock(take.seconds)} · {take.bpm} {t('practice.bpmUnit')}
          </span>
        </button>
        <button
          type="button"
          className="take-action"
          onClick={() => downloadBlob(take.blob, `${take.title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'take'} ${new Date(take.createdAt).toISOString().slice(0, 10)}.${fileExtension(take.blob.type)}`, take.blob.type)}
        >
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
      {url && <audio ref={audioRef} className="take-audio" controls autoPlay src={url} />}
    </li>
  )
}

export function TakesPanel({ takes, bandPlaying }: { takes: Takes; bandPlaying: boolean }) {
  const t = useT()
  if (!takesSupported()) return null
  return (
    <div className="takes">
      <div className="prow">
        <span className="prow-label">{t('takes.record')}</span>
        <button type="button" role="switch" className="panel-switch" aria-label={t('takes.record')} aria-checked={takes.armed} onClick={() => takes.arm(!takes.armed)}>
          <span className="panel-switch-knob" />
        </button>
      </div>
      {takes.armed && (
        <>
          <div className="prow prow-sub">
            <span className="prow-label">{t('takes.headphones')}</span>
            <button
              type="button"
              role="switch"
              className="panel-switch"
              aria-label={t('takes.headphones')}
              aria-checked={takes.headphones}
              disabled={takes.recording}
              onClick={() => takes.setHeadphones(!takes.headphones)}
            >
              <span className="panel-switch-knob" />
            </button>
          </div>
          <p className="takes-note" role="status">
            {takes.recording ? (
              <>
                <span className="takes-dot" aria-hidden="true" /> {t('takes.recording')}
              </>
            ) : (
              t(takes.headphones ? 'takes.readyBand' : 'takes.readyMic')
            )}
          </p>
        </>
      )}
      {takes.problem && (
        <p className="takes-note" role="alert">
          {t(takes.problem === 'microphone' ? 'takes.noMicrophone' : 'takes.noStorage')}
        </p>
      )}
      {takes.takes.length > 0 && (
        <ul className="takes-list" aria-label={t('takes.list')}>
          {takes.takes.map((take) => (
            <TakeRow key={take.id} take={take} bandPlaying={bandPlaying} onRemove={() => takes.remove(take.id)} />
          ))}
        </ul>
      )}
    </div>
  )
}
