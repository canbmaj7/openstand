import { useState } from 'react'
import { useT } from '../i18n'
import { loadTuneNotes, saveTuneNote } from '../library/tuneNotes'

/** A few lines for the player's own eyes. Give it the tune's id as its key. */
export function TuneNote({ tuneId }: { tuneId: string }) {
  const t = useT()
  const [text, setText] = useState(() => loadTuneNotes()[tuneId] ?? '')
  const [open, setOpen] = useState(text !== '')
  const [failed, setFailed] = useState(false)
  return (
    <div className="tune-note">
      <div className="prow">
        <span className="prow-label">{t('note.label')}</span>
        {!open && (
          <button type="button" className="sheet-music-action" onClick={() => setOpen(true)}>
            {t('note.add')}
          </button>
        )}
      </div>
      {open && (
        <textarea
          className="text-input tune-note-text"
          aria-label={t('note.label')}
          placeholder={t('note.placeholder')}
          rows={Math.min(8, Math.max(2, text.split('\n').length))}
          autoFocus={text === ''}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setFailed(!saveTuneNote(tuneId, e.target.value))
          }}
          onBlur={() => text.trim() === '' && setOpen(false)}
        />
      )}
      {failed && (
        <p className="sheet-music-note" role="alert">
          {t('note.noStorage')}
        </p>
      )}
    </div>
  )
}
