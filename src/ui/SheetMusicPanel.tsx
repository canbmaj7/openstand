import { useRef, useState } from 'react'
import { useT } from '../i18n'
import type { SheetMusicState } from './useSheetMusic'
import './sheetMusic.css'

export function SheetMusicPanel({ music }: { music: SheetMusicState }) {
  const t = useT()
  const input = useRef<HTMLInputElement>(null)
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="sheet-music">
      <div className="prow">
        <span className="prow-label">{t('sheet.label')}</span>
        {music.sheet ? (
          <button type="button" role="switch" className="panel-switch" aria-label={t('sheet.show')} aria-checked={music.shown} onClick={() => music.show(!music.shown)}>
            <span className="panel-switch-knob" />
          </button>
        ) : (
          <button type="button" className="sheet-music-action" title={t('sheet.addHint')} onClick={() => input.current?.click()}>
            {t('sheet.add')}
          </button>
        )}
      </div>
      {music.sheet && (
        <div className="sheet-music-files">
          <span className="sheet-music-name">{music.sheet.files.map((f) => f.name).join(', ')}</span>
          <button type="button" className="sheet-music-action" onClick={() => input.current?.click()}>
            {t('sheet.addMore')}
          </button>
          <button
            type="button"
            className={confirming ? 'sheet-music-action sheet-music-sure' : 'sheet-music-action'}
            onBlur={() => setConfirming(false)}
            onClick={() => {
              if (confirming) music.remove()
              setConfirming(!confirming)
            }}
          >
            {t(confirming ? 'sheet.removeSure' : 'sheet.remove')}
          </button>
        </div>
      )}
      {music.problem && (
        <p className="sheet-music-note" role="alert">
          {t(music.problem === 'type' ? 'sheet.wrongType' : 'sheet.noStorage')}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        multiple
        hidden
        aria-label={t('sheet.add')}
        onChange={(e) => {
          music.add([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
    </div>
  )
}
