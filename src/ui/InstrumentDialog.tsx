import { useState } from 'react'
import { useT } from '../i18n'
import { BACKINGS, PLAYERS, backingMuted, playerSetup, type Backing, type PlayerInstrument } from '../music/player'
import { Modal } from './Modal'

interface InstrumentDialogProps {
  player: PlayerInstrument | null
  backing: Backing
  onApply: (player: PlayerInstrument | null, backing: Backing) => void
  onClose: () => void
}

/** What the player plays and who plays along, for every tune. */
export function InstrumentDialog({ player, backing, onApply, onClose }: InstrumentDialogProps) {
  const t = useT()
  const [mine, setMine] = useState(player)
  // A pianist has the piano off already, which is the band without them
  const own = player && playerSetup(player).muted
  const [band, setBand] = useState<Backing>(() => {
    if (!own) return backing
    const now = backingMuted(backing, player)
    return now.bass === own.bass && now.comp === own.comp && now.drums === own.drums ? 'band' : backing
  })
  const reads = mine && playerSetup(mine).instrument

  return (
    <Modal title={t('settings.iPlay')} className="instrument-dialog" onClose={onClose}>
      <h3 id="i-play">{t('instrument.mine')}</h3>
      <div className="modal-choices" role="group" aria-labelledby="i-play">
        {PLAYERS.map((p) => (
          <button key={p} type="button" className="chip" aria-pressed={mine === p} onClick={() => setMine(p)}>
            {t(`player.${p}`)}
          </button>
        ))}
      </div>
      <h3 id="play-along">{t('instrument.with')}</h3>
      <div className="modal-choices" role="group" aria-labelledby="play-along">
        {BACKINGS.map((b) => (
          <button key={b} type="button" className="chip" aria-pressed={band === b} onClick={() => setBand(b)}>
            {t(`instrument.${b}`)}
          </button>
        ))}
      </div>
      <p className="modal-text">
        {reads && `${t('instrument.reads', { reads })} `}
        {t('instrument.everywhere')}
      </p>
      <div className="modal-row">
        <button type="button" className="button" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button type="button" className="button button-primary" onClick={() => onApply(mine, band)}>
          {t('instrument.apply')}
        </button>
      </div>
    </Modal>
  )
}
