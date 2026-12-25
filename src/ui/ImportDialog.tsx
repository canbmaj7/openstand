import { useEffect, useRef, useState, type ReactNode } from 'react'
import { parseIrealLinks, type IrealPlaylist } from '../formats/ireal'
import type { RestoreSummary } from '../formats/backup'
import { useT, type TranslateFn } from '../i18n'
import { knownCharts, type Known } from '../library/duplicates'
import type { Tune } from '../music/songs'
import { playlistLabel } from './playlistLabel'

export type ImportResult =
  | { kind: 'tunes'; tunes: number; playlists: string[] }
  | { kind: 'backup'; summary: RestoreSummary }

interface ImportDialogProps {
  open: boolean
  offered?: string // links to choose from as the dialog opens
  dropped?: File[] // files to take in as the dialog opens
  onClose: () => void
  onImport: (text: string, filename?: string, wanted?: (list: number, tune: number) => boolean) => Promise<ImportResult>
  onBackup: () => void
  tunes: Tune[]
}

interface Preview {
  input: string
  filename?: string
  lists: IrealPlaylist[]
  known: (Known | null)[][]
}

function previewOf(input: string, tunes: Tune[], filename?: string): Preview {
  const lists = parseIrealLinks(input)
  return { input, filename, lists, known: lists.map((l) => knownCharts(l.charts, tunes)) }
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

export function ImportDialog({ open, offered, dropped, onClose, onImport, onBackup, tunes }: ImportDialogProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'done' | 'error'; message?: string }>({
    kind: 'idle',
  })

  // A playlist is shown first, so only the tunes that are wanted come in
  const [preview, setPreview] = useState<Preview | null>(null)
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const count = preview ? preview.lists.reduce((n, l) => n + l.charts.length, 0) - left.size : 0

  const here = preview ? preview.known.flatMap((list, l) => list.flatMap((k, i) => (k === 'same' ? [`${l}:${i}`] : []))) : []

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setStatus({ kind: 'idle' })
      setLeft(new Set())
      setPreview(offered ? previewOf(offered, tunes) : null)
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open, offered, tunes])

  const begin = async (input: string, filename?: string) => {
    if (/irealb(ook)?:\/\//.test(input) && !/\.json$/i.test(filename ?? '')) {
      try {
        const offer = previewOf(input, tunes, filename)
        if (offer.lists.reduce((n, l) => n + l.charts.length, 0) > 1) {
          setLeft(new Set())
          setStatus({ kind: 'idle' })
          setPreview(offer)
          return
        }
      } catch {
        // The import itself says what is wrong
      }
    }
    await run(input, filename)
  }

  const run = async (input: string, filename?: string, wanted?: (list: number, tune: number) => boolean) => {
    setStatus({ kind: 'busy' })
    try {
      const result = await onImport(input, filename, wanted)
      setPreview(null)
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

  const readFile = async (file: File): Promise<[text: string, name: string]> => {
    if (!/\.mxl$/i.test(file.name)) return [await file.text(), file.name]
    // Compressed MusicXML: unzip the score, then import it like a .musicxml file
    const { mxlToXml } = await import('../formats/zip')
    return [await mxlToXml(new Uint8Array(await file.arrayBuffer())), file.name.replace(/\.mxl$/i, '.musicxml')]
  }

  const takeFiles = async (files: File[]) => {
    if (files.length === 1) {
      try {
        await begin(...(await readFile(files[0])))
      } catch (err) {
        setStatus({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
      }
      return
    }
    setStatus({ kind: 'busy' })
    let count = 0
    const playlists = new Set<string>()
    const failed: string[] = []
    for (const file of files) {
      try {
        const result = await onImport(...(await readFile(file)))
        if (result.kind === 'backup') count += result.summary.tunes.added
        else if (result.tunes === 0) failed.push(file.name)
        else {
          count += result.tunes
          for (const name of result.playlists) playlists.add(playlistLabel(name, t))
        }
      } catch {
        failed.push(file.name)
      }
    }
    const added = t(count === 1 ? 'import.filesAdded.one' : 'import.filesAdded.other', { count, playlists: [...playlists].join(', ') })
    setStatus({
      kind: failed.length ? 'error' : 'done',
      message: [count || !failed.length ? added : '', failed.length ? t('import.filesFailed', { names: failed.join(', ') }) : ''].filter(Boolean).join(' '),
    })
  }
  const takeFilesRef = useRef(takeFiles)
  useEffect(() => {
    takeFilesRef.current = takeFiles
  })
  useEffect(() => {
    if (open && dropped?.length) void takeFilesRef.current(dropped)
  }, [open, dropped])

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="import-title">
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          if (preview) void run(preview.input, preview.filename, (l, i) => !left.has(`${l}:${i}`))
          else void begin(text)
        }}
      >
        <h2 id="import-title" className="dialog-title">
          {t('import.title')}
        </h2>
        {preview ? (
          <>
            <div className="import-pick-head">
              <span>{t('import.pickTunes', { count })}</span>
              <button type="button" className="panel-text-btn" onClick={() => setLeft(new Set())}>
                {t('import.pickAll')}
              </button>
              <button
                type="button"
                className="panel-text-btn"
                onClick={() => setLeft(new Set(preview.lists.flatMap((list, l) => list.charts.map((_, i) => `${l}:${i}`))))}
              >
                {t('import.pickNone')}
              </button>
              {here.length > 0 && (
                <button type="button" className="panel-text-btn" onClick={() => setLeft(new Set(here))}>
                  {t('import.pickNew')}
                </button>
              )}
            </div>
            <div className="import-pick">
              {preview.lists.map((list, l) => (
                <fieldset key={l}>
                  <legend>{playlistLabel(list.name, t)}</legend>
                  {list.charts.map((chart, i) => {
                    const id = `${l}:${i}`
                    return (
                      <label key={id} className="import-pick-row">
                        <input
                          type="checkbox"
                          checked={!left.has(id)}
                          onChange={(e) => {
                            const next = new Set(left)
                            if (e.target.checked) next.delete(id)
                            else next.add(id)
                            setLeft(next)
                          }}
                        />
                        <span className="import-pick-title">{chart.title}</span>
                        {preview.known[l][i] && (
                          <span className="import-pick-known">{t(preview.known[l][i] === 'same' ? 'import.here' : 'import.otherVersion')}</span>
                        )}
                        <span className="import-pick-meta">{[chart.composer, chart.sourceStyle].filter(Boolean).join(' · ')}</span>
                      </label>
                    )
                  })}
                </fieldset>
              ))}
            </div>
            <div className="dialog-row">
              <button type="button" className="button" onClick={() => setPreview(null)}>
                {t('import.back')}
              </button>
              <span className="dialog-spacer" />
              <button type="submit" className="button button-primary" disabled={count === 0 || status.kind === 'busy'}>
                {t(count === 1 ? 'import.pickSubmit.one' : 'import.pickSubmit.other', { count })}
              </button>
            </div>
          </>
        ) : (
          <>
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
                  multiple
                  onChange={(e) => {
                    const files = [...(e.target.files ?? [])]
                    e.target.value = ''
                    if (files.length) void takeFiles(files)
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
          </>
        )}
        {status.message && (
          <p className={status.kind === 'error' ? 'dialog-status dialog-status-error' : 'dialog-status'} role="status">
            {status.message}
          </p>
        )}
      </form>
    </dialog>
  )
}
