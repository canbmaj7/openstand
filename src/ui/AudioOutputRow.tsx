import { useEffect, useState } from 'react'
import { canChooseOutput, listOutputs, loadOutput, saveOutput, type AudioOutput } from '../audio/audioOutput'
import { useT } from '../i18n'

/** Speaker or headphones for the band; nothing where the browser can't choose. */
export function AudioOutputRow({ onOutput }: { onOutput: (id: string) => Promise<boolean> }) {
  const t = useT()
  const [outputs, setOutputs] = useState<AudioOutput[]>([])
  const [chosen, setChosen] = useState(loadOutput)
  const [failed, setFailed] = useState(false)
  const available = canChooseOutput()

  useEffect(() => {
    if (!available) return
    let live = true
    const refresh = () => void listOutputs().then((list) => live && setOutputs(list), () => {})
    refresh()
    navigator.mediaDevices.addEventListener('devicechange', refresh)
    return () => {
      live = false
      navigator.mediaDevices.removeEventListener('devicechange', refresh)
    }
  }, [available])

  if (!available) return null

  const choose = async (id: string) => {
    const ok = await onOutput(id)
    setFailed(!ok)
    if (!ok) return
    setChosen(id)
    saveOutput(id)
  }

  return (
    <div className="settings-row">
      <div className="settings-row-text">
        <div className="settings-row-label">{t('settings.output')}</div>
        <div className="settings-row-hint">{failed ? t('settings.outputFailed') : outputs.length ? t('settings.outputHint') : t('settings.outputAskHint')}</div>
      </div>
      {outputs.length ? (
        <select className="settings-select" aria-label={t('settings.output')} value={outputs.some((o) => o.id === chosen) ? chosen : ''} onChange={(e) => void choose(e.target.value)}>
          <option value="">{t('settings.outputDefault')}</option>
          {outputs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <button type="button" className="settings-action" onClick={() => void listOutputs(true).then(setOutputs, () => setFailed(true))}>
          {t('settings.outputAsk')}
        </button>
      )}
    </div>
  )
}
