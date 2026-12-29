import { useState } from 'react'
import { LANGUAGES, useT, type Lang } from '../i18n'
import { BACKINGS, PLAYERS, type Backing, type PlayerInstrument } from '../music/player'
import { Modal } from './Modal'
import { THEME_MODES, type ThemeMode } from './themeSetting'

interface WelcomeDialogProps {
  lang: Lang
  onLang: (lang: Lang) => void
  theme: ThemeMode
  onTheme: (theme: ThemeMode) => void
  onStart: (player: PlayerInstrument | null, backing: Backing) => void
  onClose: () => void
}

/** Asked once, on a first visit. The language and the look are the device's own until something else is chosen. */
export function WelcomeDialog({ lang, onLang, theme, onTheme, onStart, onClose }: WelcomeDialogProps) {
  const t = useT()
  const [player, setPlayer] = useState<PlayerInstrument | null>(null)
  const [backing, setBacking] = useState<Backing>('band')

  const choices = <T extends string>(id: string, title: string, all: readonly T[], chosen: T | null, choose: (value: T) => void, name: (value: T) => string) => (
    <>
      <h3 id={id}>{title}</h3>
      <div className="modal-choices" role="group" aria-labelledby={id}>
        {all.map((value) => (
          <button key={value} type="button" className="chip" aria-pressed={chosen === value} onClick={() => choose(value)}>
            {name(value)}
          </button>
        ))}
      </div>
    </>
  )

  return (
    <Modal title={t('welcome.title')} className="welcome-dialog" onClose={onClose}>
      <div className="welcome-pair">
        <div>
          <h3 id="welcome-language">{t('display.language')}</h3>
          <select className="settings-select welcome-select" aria-labelledby="welcome-language" value={lang} onChange={(e) => onLang(e.target.value as Lang)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <div>{choices('welcome-theme', t('settings.theme'), THEME_MODES, theme, onTheme, (mode) => t(`settings.theme.${mode}`))}</div>
      </div>
      {choices('welcome-player', t('instrument.mine'), PLAYERS, player, setPlayer, (p) => t(`player.${p}`))}
      {choices('welcome-backing', t('instrument.with'), BACKINGS, backing, setBacking, (b) => t(`instrument.${b}`))}
      <div className="modal-row">
        <p className="modal-text welcome-note">{t('welcome.later')}</p>
        <button type="button" className="button button-primary" onClick={() => onStart(player, backing)}>
          {t('welcome.start')}
        </button>
      </div>
    </Modal>
  )
}
