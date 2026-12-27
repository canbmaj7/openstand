import { useEffect, useState, type ReactNode } from 'react'
import { useT, type Lang, type TranslationKey } from '../i18n'
import { firstChanges, parseChangelog, type ChangeDay } from './changelog'
import { Modal } from './Modal'
import { CHANGELOG_URL, REPO } from './repo'

const FIRST = 6
const KINDS: Record<string, TranslationKey> = { Added: 'whatsNew.added', Changed: 'whatsNew.changed', Fixed: 'whatsNew.fixed' }

/** The little Markdown the changelog uses: code, bold, keys, and the numbers of pull requests. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*.+?\*\*|<kbd>.+?<\/kbd>|[[(]#\d+(?:, #\d+)*[\])])/).map((part, i) => {
    if (part.startsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.startsWith('**') && part.length > 4) return <strong key={i}>{inline(part.slice(2, -2))}</strong>
    if (part.startsWith('<kbd>')) return <kbd key={i}>{part.slice(5, -6)}</kbd>
    if (/^[[(]#/.test(part))
      return (
        <span key={i} className="news-links">
          {part.match(/\d+/g)!.map((n) => (
            <a key={n} href={`${REPO}/issues/${n}`} target="_blank" rel="noreferrer">
              #{n}
            </a>
          ))}
        </span>
      )
    return part
  })
}

function Day({ day, lang }: { day: ChangeDay; lang: Lang }) {
  const t = useT()
  const [all, setAll] = useState(false)
  const total = day.groups.reduce((n, g) => n + g.items.length, 0)
  const date = day.date && new Date(`${day.date}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="news-day">
      <h3>
        {date}
        {day.version && <span>OpenStand {day.version}</span>}
      </h3>
      {(all ? day.groups : firstChanges(day.groups, FIRST)).map((group, i) => (
        <div key={i}>
          {group.kind && <h4>{KINDS[group.kind] ? t(KINDS[group.kind]) : group.kind}</h4>}
          <ul lang="en">
            {group.items.map((item) => (
              <li key={item}>{inline(item)}</li>
            ))}
          </ul>
        </div>
      ))}
      {!all && total > FIRST && (
        <button type="button" className="library-link" onClick={() => setAll(true)}>
          {t('whatsNew.more', { count: total - FIRST })}
        </button>
      )}
    </section>
  )
}

/** CHANGELOG.md, as it was when this version was built. */
export function WhatsNewDialog({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = useT()
  const [days, setDays] = useState<ChangeDay[] | 'failed' | null>(null)
  useEffect(() => {
    let gone = false
    import('../../CHANGELOG.md?raw').then(
      (file) => !gone && setDays(parseChangelog(file.default)),
      () => !gone && setDays('failed'),
    )
    return () => {
      gone = true
    }
  }, [])

  return (
    <Modal title={t('topbar.whatsNew')} className="news-dialog" onClose={onClose}>
      {days === 'failed' ? <p className="modal-text">{t('whatsNew.failed')}</p> : days?.map((day, i) => <Day key={i} day={day} lang={lang} />)}
      <a className="library-link" href={CHANGELOG_URL} target="_blank" rel="noreferrer">
        {t('whatsNew.onGitHub')}
      </a>
    </Modal>
  )
}
