import { useState } from 'react'
import { useT } from '../i18n'
import { clearSearches, loadSearches } from '../library/recentSearches'

/** Under an empty search field that has the focus: the searches that found something before. */
export function RecentSearches({ onPick }: { onPick: (query: string) => void }) {
  const t = useT()
  const [searches, setSearches] = useState(loadSearches)
  if (!searches.length) return null
  return (
    <div className="recent-searches" role="group" aria-label={t('library.recentSearches')}>
      <span className="recent-searches-head">
        {t('library.recentSearches')}
        <button
          type="button"
          onClick={() => {
            clearSearches()
            setSearches([])
          }}
        >
          {t('library.clearSearches')}
        </button>
      </span>
      {searches.map((query) => (
        <button key={query} type="button" className="recent-search" onClick={() => onPick(query)}>
          {query}
        </button>
      ))}
    </div>
  )
}
