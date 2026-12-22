import { useState } from 'react'
import { useT } from '../i18n'
import type { TrashedTune } from '../library/db'

interface TrashListProps {
  trash: TrashedTune[]
  onRestore: (ids: string[]) => void
  onEmpty: () => void
}

export function TrashList({ trash, onRestore, onEmpty }: TrashListProps) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  if (!trash.length) return <p className="library-more">{t('trash.none')}</p>
  return (
    <>
      <div className="trash-actions">
        <button type="button" className="chip" onClick={() => onRestore(trash.map((item) => item.id))}>
          {t('trash.restoreAll')}
        </button>
        <button
          type="button"
          className={confirming ? 'chip chip-danger' : 'chip'}
          onBlur={() => setConfirming(false)}
          onClick={() => {
            if (confirming) onEmpty()
            setConfirming(!confirming)
          }}
        >
          {t(confirming ? 'trash.emptySure' : 'trash.empty')}
        </button>
      </div>
      <p className="library-more">{t('trash.note')}</p>
      <ul className="library-list">
        {trash.map(({ id, tune }) => (
          <li key={id} className="trash-row">
            <span className="tune-title">{tune.chart.title}</span>
            <button type="button" className="chip" aria-label={t('trash.restoreAria', { title: tune.chart.title })} onClick={() => onRestore([id])}>
              {t('trash.restore')}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
