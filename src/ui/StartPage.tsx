import { useState } from 'react'
import { useT, type TranslationKey } from '../i18n'
import { daysAgo, type PracticeLog } from '../library/practiceLog'
import { keyName } from '../music/chords'
import type { Tune } from '../music/songs'
import { Logo } from './Logo'
import './startPage.css'

interface StartPageProps {
  rows: Tune[] | null // null while they are being loaded
  log: PracticeLog
  styleNameOf: (tune: Tune) => string
  canPlay: boolean
  onOpen: (id: string) => void
  onPlay: (id: string) => void
  draft: { title: string; onOpen: () => void } | null // written and not saved
  onHistory: () => void
  onFindByChords: () => void
  onStyleLab: () => void
}

const when = (days: number): TranslationKey => (days === 0 ? 'log.today' : days === 1 ? 'log.yesterday' : 'log.daysAgo')

/** What a visit opens on: the tunes played last, each a click away from playing again. */
export function StartPage({ rows, log, styleNameOf, canPlay, onOpen, onPlay, draft, onHistory, onFindByChords, onStyleLab }: StartPageProps) {
  const t = useT()
  const [opened] = useState(() => Date.now())
  const played = rows?.some((tune) => log[tune.id])

  return (
    <section className="start-page" aria-label={t('start.aria')}>
      <div className="start-inner">
        <h1 className="start-brand">
          <Logo size={62} filled />
          OpenStand
        </h1>
        <div className="start-actions">
          <button type="button" onClick={onHistory}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.400L4.5 9M4.5 4.500V9H9M12 8v4.300l3 1.8" />
            </svg>
            {t('start.history')}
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

        {draft && (
          <button type="button" className="start-draft" onClick={draft.onOpen}>
            {t('start.draft', { title: draft.title })}
          </button>
        )}

        {!rows && <div className="start-waiting" />}
        {rows && rows.length > 0 && (
          <>
            <h2 className="start-heading">{t(played ? 'start.played' : 'library.firstTunes')}</h2>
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
                          `${keyName(key, tune.chart.minor)} ${t(tune.chart.minor ? 'editor.mode.minor' : 'editor.mode.major')}`,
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
