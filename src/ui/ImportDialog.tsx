import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { RestoreSummary } from '../formats/backup'
import { useT, type TranslateFn } from '../i18n'
import { playlistLabel } from './playlistLabel'

export type ImportResult =
  | { kind: 'tunes'; tunes: number; playlists: string[] }
  | { kind: 'backup'; summary: RestoreSummary }

interface ImportDialogProps {
  open: boolean
  onClose: () => void
  onImport: (text: string, filename?: string) => Promise<ImportResult>
  onBackup: () => void
}

const CODE_TOKENS: Record<string, string> = {
  '{ireal}': 'irealb://…',
  '{cho}': '.cho',
  '{musicxml}': '.musicxml',
  '{mxl}': '.mxl',
  '{json}': '.openstand.json',
}

function renderDescription(template: string): ReactNode[] {
  return template.split(/(\{(?:ireal|cho|musicxml|mxl|json)\})/).map((part, i) =>
    part in CODE_TOKENS ? <code key={i}>{CODE_TOKENS[part]}</code> : part,
  )
}

function formatRestoreSummary({ tunes, setlists, styles }: RestoreSummary, t: TranslateFn): string {
  const tunesText = t(tunes.added === 1 ? 'import.restore.tune.one' : 'import.restore.tune.other', { count: tunes.added })
  const setlistsText = t(setlists.added === 1 ? 'import.restore.setlist.one' : 'import.restore.setlist.other', { count: setlists.added })
  const stylesText = t(styles.added === 1 ? 'import.restore.style.one' : 'import.restore.style.other', { count: styles.added })
  const parts = [t('import.restore.summary', { tunes: tunesText, setlists: setlistsText, styles: stylesText })]
  const alreadyHere = tunes.skipped + setlists.skipped + styles.skipped
  if (alreadyHere > 0) {
    parts.push(t(alreadyHere === 1 ? 'import.restore.alreadyHere.one' : 'import.restore.alreadyHere.other', { count: alreadyHere }))
  }
  if (tunes.invalid > 0) {
    const invalidText = t(tunes.invalid === 1 ? 'import.restore.invalidTune.one' : 'import.restore.invalidTune.other', {
      count: tunes.invalid,
    })
    parts.push(t('import.restore.invalidSkipped', { tunes: invalidText }))
  }
  return parts.join(' ')
}

export function ImportDialog({ open, onClose, onImport, onBackup }: ImportDialogProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'done' | 'error'; message?: string }>({
    kind: 'idle',
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setStatus({ kind: 'idle' })
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  const run = async (input: string, filename?: string) => {
    setStatus({ kind: 'busy' })
    try {
      const result = await onImport(input, filename)
      if (result.kind === 'backup') {
        setText('')
        setStatus({ kind: 'done', message: formatRestoreSummary(result.summary, t) })
        return
      }
      if (result.tunes === 0) {
        setStatus({ kind: 'error', message: t('import.noneFound') })
        return
      }
      setText('')
      setStatus({
        kind: 'done',
        message: t(result.tunes === 1 ? 'import.added.one' : 'import.added.other', {
          count: result.tunes,
          playlists: result.playlists.map((p) => playlistLabel(p, t)).join(', '),
        }),
      })
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
    }
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="import-title">
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          void run(text)
        }}
      >
        <h2 id="import-title" className="dialog-title">
          {t('import.title')}
        </h2>
        <p className="dialog-text">{renderDescription(t('import.description'))}</p>
        <textarea
          className="dialog-input"
          rows={5}
          placeholder={t('import.inputPlaceholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t('import.inputAria')}
        />
        <div className="dialog-row">
          <label className="file-button">
            {t('import.chooseFile')}
            <input
              type="file"
              accept=".html,.htm,.txt,.json,.openstand.json,.cho,.chordpro,.chopro,.crd,.pro,.musicxml,.xml,.mxl"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                if (/\.mxl$/i.test(file.name)) {
                  // Compressed MusicXML: unzip the score, then import it like a .musicxml file
                  try {
                    const { mxlToXml } = await import('../formats/zip')
                    const xml = await mxlToXml(new Uint8Array(await file.arrayBuffer()))
                    await run(xml, file.name.replace(/\.mxl$/i, '.musicxml'))
                  } catch (err) {
                    setStatus({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
                  }
                  return
                }
                await run(await file.text(), file.name)
              }}
            />
          </label>
          <span className="dialog-spacer" />
          <button type="button" className="button" onClick={onClose}>
            {t('common.close')}
          </button>
          <button type="submit" className="button button-primary" disabled={!text.trim() || status.kind === 'busy'}>
            {t('import.submit')}
          </button>
        </div>
        <div className="dialog-backup">
          <span className="dialog-backup-text">{t('import.backupDesc')}</span>
          <button type="button" className="button" onClick={onBackup}>
            {t('import.backupButton')}
          </button>
        </div>
        {status.message && (
          <p className={status.kind === 'error' ? 'dialog-status dialog-status-error' : 'dialog-status'} role="status">
            {status.message}
          </p>
        )}
      </form>
    </dialog>
  )
}
