import { useState } from 'react'
import { NEW_HOME } from '../home/address'
import { atOldHome, moveOut } from '../home/move'
import { useT } from '../i18n'

// At the old address, for people with tunes there: one click takes everything to the new one
export function HomeBanner() {
  const t = useT()
  const [state, setState] = useState<'ask' | 'moving' | 'moved' | 'failed' | 'later'>('ask')
  if (!NEW_HOME || !atOldHome() || state === 'later') return null
  const address = new URL(NEW_HOME).host
  const move = () => {
    setState('moving')
    moveOut().then(
      () => setState('moved'),
      () => setState('failed'),
    )
  }
  const text = {
    ask: t('home.ask', { address }),
    moving: t('home.moving'),
    moved: t('home.moved', { address }),
    failed: t('home.failed', { address }),
  }[state]
  return (
    <div className="update-banner" role="status">
      <span>{text}</span>
      {(state === 'ask' || state === 'failed') && (
        <>
          <button type="button" onClick={move}>
            {t('home.move')}
          </button>
          <button type="button" className="update-banner-later" onClick={() => setState('later')}>
            {t('home.later')}
          </button>
        </>
      )}
    </div>
  )
}
