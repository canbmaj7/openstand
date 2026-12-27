import { useMemo, useState } from 'react'
import { getLang, useT, type TranslateFn } from '../i18n'
import { daysAgo, lastWeek, secondsByDay, type PracticeLog } from '../library/practiceLog'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { Tune } from '../music/songs'
import './practiceList.css'

interface PracticeListProps {
  log: PracticeLog
  tunes: Tune[]
  favorites: string[]
  selectedId: string
  onSelect: (id: string) => void
}

function duration(seconds: number, t: TranslateFn): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return t('log.underMinute')
  return minutes < 60 ? t('log.minutes', { m: minutes }) : t('log.hours', { h: Math.floor(minutes / 60), m: minutes % 60 })
}

function when(days: number, t: TranslateFn): string {
  if (days === 0) return t('log.today')
  return days === 1 ? t('log.yesterday') : t('log.daysAgo', { n: days })
}

/** What was practised: the week in three numbers, the tune to go on with, and every tune played. */
export function PracticeList({ log, tunes, favorites, selectedId, onSelect }: PracticeListProps) {
  const t = useT()
  const [opened] = useState(() => Date.now())
  // Never behind the log itself, however long the list has been open
  const now = Math.max(opened, ...Object.values(log).map((e) => e.last))
  const week = lastWeek(log, now)
  const rows = useMemo(
    () => tunes.flatMap((tune) => (log[tune.id] ? [{ tune, entry: log[tune.id] }] : [])).sort((a, b) => b.entry.last - a.entry.last),
    [log, tunes],
  )
  const waiting = tunes.filter((tune) => favorites.includes(tune.id) && !log[tune.id])
  if (!rows.length) return <p className="library-more">{t('log.empty')}</p>

  const keyOf = (tune: Tune, pc: number) => `${noteName(pc, keyPrefersFlats(pc))}${tune.chart.minor ? '−' : ''}`
  const latest = rows[0]
  const most = Math.max(1, ...secondsByDay(log, now).map((d) => d.seconds))

  return (
    <div className="practice-log">
      <h2 className="label">{t('log.week')}</h2>
      <dl className="practice-week">
        <div>
          <dt>{t('log.time')}</dt>
          <dd>{duration(week.seconds, t)}</dd>
        </div>
        <div>
          <dt>{t('log.choruses')}</dt>
          <dd>{week.choruses}</dd>
        </div>
        <div>
          <dt>{t('log.tunes')}</dt>
          <dd>{week.tunes}</dd>
        </div>
      </dl>

      <ol className="practice-days">
        {secondsByDay(log, now).map(({ time, seconds }) => {
          const day = new Date(time)
          return (
            <li key={time} aria-label={t('log.dayAria', { day: day.toLocaleDateString(getLang(), { weekday: 'long' }), time: seconds ? duration(seconds, t) : '–' })}>
              <span className="practice-bar" style={{ height: `${(seconds / most) * 100}%` }} />
              <span aria-hidden="true">{day.toLocaleDateString(getLang(), { weekday: 'short' })}</span>
            </li>
          )
        })}
      </ol>

      <button type="button" className="practice-continue" onClick={() => onSelect(latest.tune.id)}>
        <span className="practice-continue-label">{t('log.continue')}</span>
        <span className="tune-title">{latest.tune.chart.title}</span>
        <span className="tune-meta">
          {keyOf(latest.tune, latest.entry.keys.at(-1) ?? latest.tune.chart.key)} · {latest.entry.bpm} BPM
        </span>
      </button>

      <h2 className="label">{t('log.played')}</h2>
      <ul className="library-list">
        {rows.map(({ tune, entry }) => (
          <li key={tune.id}>
            <button className="tune" aria-current={tune.id === selectedId ? 'true' : undefined} onClick={() => onSelect(tune.id)}>
              <span className="tune-title">{tune.chart.title}</span>
              <span className="tune-meta">
                {when(daysAgo(entry.last, now), t)} · {duration(entry.seconds, t)}
                {entry.choruses > 0 && ` · ${t(entry.choruses === 1 ? 'log.oneChorus' : 'log.nChoruses', { n: entry.choruses })}`}
              </span>
              <span className="tune-meta">
                {entry.bpm} BPM · {entry.keys.map((k) => keyOf(tune, k)).join(', ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <>
          <h2 className="label">{t('log.waiting')}</h2>
          <ul className="library-list">
            {waiting.map((tune) => (
              <li key={tune.id}>
                <button className="tune" aria-current={tune.id === selectedId ? 'true' : undefined} onClick={() => onSelect(tune.id)}>
                  <span className="tune-title">{tune.chart.title}</span>
                  <span className="tune-meta">{[tune.chart.composer, keyOf(tune, tune.chart.key)].filter(Boolean).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="practice-note">{t('log.private')}</p>
    </div>
  )
}
