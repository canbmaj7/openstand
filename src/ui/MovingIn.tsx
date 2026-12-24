import { useEffect, useState } from 'react'
import { moveIn } from '../home/move'
import { useT } from '../i18n'

let arrival: Promise<void> | null = null // once, though React runs effects twice in development

// What the new address shows in the moment it takes the tunes over from the old one
export function MovingIn() {
  const t = useT()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    arrival ??= moveIn()
    arrival.then(
      () => location.replace('/'),
      () => setFailed(true),
    )
  }, [])
  return (
    <div className="update-banner" role="status">
      <span>{t(failed ? 'home.arriveFailed' : 'home.arriving')}</span>
      {failed && (
        <button type="button" onClick={() => location.replace('/')}>
          {t('home.open')}
        </button>
      )}
    </div>
  )
}
