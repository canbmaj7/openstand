import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { findThreads, loadForumTitles, threadCharts, threadUrl, type ForumThread } from '../library/forum'

const MOST = 12

interface ForumResultsProps {
  query: string
  onCharts: (links: string) => Promise<void>
}

/** Threads of the iReal Pro forum that answer a search the library has little for. */
export function ForumResults({ query, onCharts }: ForumResultsProps) {
  const t = useT()
  const [found, setFound] = useState<{ query: string; threads: ForumThread[] } | null>(null)
  const [state, setState] = useState<{ id: number; kind: 'busy' | 'empty' | 'failed' } | null>(null)

  useEffect(() => {
    let gone = false
    loadForumTitles().then(
      (all) => !gone && setFound({ query, threads: findThreads(all, query, MOST) }),
      () => !gone && setFound({ query, threads: [] }), // the link to the forum is still there
    )
    return () => {
      gone = true
    }
  }, [query])

  const pick = async (id: number) => {
    setState({ id, kind: 'busy' })
    try {
      const links = await threadCharts(id)
      if (!links) return setState({ id, kind: 'empty' })
      await onCharts(links)
      setState(null)
    } catch {
      setState({ id, kind: 'failed' })
    }
  }

  return (
    <section className="forum" aria-label={t('forum.title')}>
      {found && found.threads.length > 0 && (
        <>
          <h3 className="forum-title">{t('forum.title')}</h3>
          <ul className="forum-list">
            {found.threads.map(({ id, title }) => (
              <li key={id}>
                <button type="button" className="forum-thread" disabled={state?.kind === 'busy'} onClick={() => void pick(id)}>
                  {title}
                </button>
                {state?.id === id && (
                  <p className="forum-state" role="status">
                    {t(`forum.${state.kind}`)}{' '}
                    {state.kind !== 'busy' && (
                      <a href={threadUrl(id)} target="_blank" rel="noreferrer">
                        {t('forum.open')}
                      </a>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="library-more">
        <a href={`https://forums.irealpro.com/search/1/?q=${encodeURIComponent(query)}&o=relevance`} target="_blank" rel="noreferrer">
          {t('library.searchForum')}
        </a>{' '}
        {t('library.searchForumHint')}
      </p>
    </section>
  )
}
