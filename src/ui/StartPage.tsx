import { useState } from 'react'
import { useT, type TranslationKey } from '../i18n'
import { daysAgo, type PracticeLog } from '../library/practiceLog'
import { firstTunes } from '../library/startingLists'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { Tune } from '../music/songs'
import { Logo } from './Logo'
import './startPage.css'

const ROWS = 4

interface StartPageProps {
  tunes: Tune[] | null // null while they are being loaded
  log: PracticeLog
  styleNameOf: (tune: Tune) => string
  canPlay: boolean
  onOpen: (id: string) => void
  onPlay: (id: string) => void
  onInstrument: () => void
  onFindByChords: () => void
  onStyleLab: () => void
}

const when = (days: number): TranslationKey => (days === 0 ? 'log.today' : days === 1 ? 'log.yesterday' : 'log.daysAgo')

/** What a visit opens on: the tunes played last, each a click away from playing again. */
export function StartPage({ tunes, log, styleNameOf, canPlay, onOpen, onPlay, onInstrument, onFindByChords, onStyleLab }: StartPageProps) {
  const t = useT()
  const [opened] = useState(() => Date.now())
  const played = (tunes ?? [])
    .filter((tune) => log[tune.id])
    .sort((a, b) => log[b.id].last - log[a.id].last)
    .slice(0, ROWS)
  const rows = played.length ? played : firstTunes(tunes ?? [], ROWS)

  return (
    <section className="start-page" aria-label={t('start.aria')}>
      <div className="start-inner">
        <h1 className="start-brand">
          <Logo size={62} filled />
          OpenStand
        </h1>
        <div className="start-actions">
          <button type="button" onClick={onInstrument}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c.8-4 4-6 8-6s7.2 2 8 6" />
            </svg>
            {t('start.instrument')}
          </button>
          <button type="button" onClick={onFindByChords}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5h14v14H5zM5 9.700h14M5 14.300h14M9.7 5v14M14.3 5v14" />
            </svg>
            {t('start.byChords')}
          </button>
          <button type="button" onClick={onStyleLab}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />
            </svg>
            {t('topbar.styleLab')}
          </button>
        </div>

        {!tunes && <div className="start-waiting" />}
        {rows.length > 0 && (
          <>
            <h2 className="start-heading">{t(played.length ? 'start.played' : 'library.firstTunes')}</h2>
            <ul className="start-list">
              {rows.map((tune) => {
                const entry = log[tune.id]
                const key = entry?.keys.at(-1) ?? tune.chart.key
                return (
                  <li key={tune.id}>
                    <button type="button" className="start-open" onClick={() => onOpen(tune.id)}>
                      <span className="start-title">{tune.chart.title}</span>
                      <span className="start-meta">
                        {[
                          `${noteName(key, keyPrefersFlats(key))} ${t(tune.chart.minor ? 'editor.mode.minor' : 'editor.mode.major')}`,
                          t('transport.bpmValue', { bpm: entry?.bpm ?? tune.chart.bpm }),
                          styleNameOf(tune),
                        ].join(', ')}
                      </span>
                    </button>
                    {entry && <span className="start-when">{t(when(daysAgo(entry.last, Math.max(opened, entry.last))), { n: daysAgo(entry.last, opened) })}</span>}
                    <button type="button" className="start-play" aria-label={t('start.playAria', { title: tune.chart.title })} disabled={!canPlay} onClick={() => onPlay(tune.id)}>
                      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M4 2.500v11l9-5.500z" fill="currentColor" />
                      </svg>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
