import { useEffect, useState, type ReactNode } from 'react'
import { useT, type Lang, type TranslationKey } from '../i18n'
import { firstChanges, loadChangelog, type Release } from './changelog'
import { Modal } from './Modal'
import { writtenDay } from './release'
import { changelogUrl, REPO, SPONSOR } from './repo'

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

function ReleaseNotes({ release, lang }: { release: Release; lang: Lang }) {
  const t = useT()
  const [all, setAll] = useState(false)
  const total = release.groups.reduce((n, g) => n + g.items.length, 0)
  return (
    <section className="news-day">
      <h3>
        {t('settings.version', { version: release.version })}
        <span>{writtenDay(release.date, lang)}</span>
      </h3>
      {(all ? release.groups : firstChanges(release.groups, FIRST)).map((group, i) => (
        <div key={i}>
          {group.kind && <h4>{KINDS[group.kind] ? t(KINDS[group.kind]) : group.kind}</h4>}
          <ul lang={release.lang}>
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

/** The changelog, as it was when this version was built. */
export function WhatsNewDialog({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = useT()
  const [releases, setReleases] = useState<Release[] | 'failed' | null>(null)
  useEffect(() => {
    let gone = false
    loadChangelog(lang).then(
      (read) => !gone && setReleases(read),
      () => !gone && setReleases('failed'),
    )
    return () => {
      gone = true
    }
  }, [lang])

  return (
    <Modal title={t('topbar.whatsNew')} className="news-dialog" onClose={onClose}>
      {releases === 'failed' ? <p className="modal-text">{t('whatsNew.failed')}</p> : releases?.map((release) => <ReleaseNotes key={release.version} release={release} lang={lang} />)}
      <a className="library-link" href={changelogUrl(lang)} target="_blank" rel="noreferrer">
        {t('whatsNew.onGitHub')}
      </a>
      <a className="library-link news-support" href={SPONSOR} target="_blank" rel="noreferrer">
        {t('settings.support')}
      </a>
    </Modal>
  )
}
