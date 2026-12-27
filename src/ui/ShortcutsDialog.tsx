import { useT } from '../i18n'
import './settings.css'
import { Modal } from './Modal'
import { SHORTCUT_GROUPS } from './shortcuts'

/** Every key, by where it works. */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  return (
    <Modal title={t('settings.shortcuts')} className="keys-dialog" onClose={onClose}>
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group.name} className="keys-group">
          <h3>{t(group.name)}</h3>
          <dl>
            {group.shortcuts.map((s) => (
              <div key={s.label} className="keys-row">
                <dt>{t(s.label)}</dt>
                <dd>
                  {s.keys.map((key) => (
                    <kbd key={key}>{key === 'Space' ? t('shortcut.space') : key}</kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  )
}
