import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../i18n'
import type { ChordNames } from '../music/degrees'
import { downloadBlob, sanitizeFilename } from './download'
import { onHomeScreen } from './homeScreenFiles'
import { loadPaper, PAPERS, savePaper, type Paper } from './paper'
import { PrintPages, type PrintItem } from './PrintPages'
import './print.css'

interface PrintDialogProps {
  title: string
  items: PrintItem[]
  chordNames: ChordNames
  plain: boolean
  onClose: () => void
}

/** Paper, size and a look at the pages before they are printed or saved. */
export function PrintDialog({ title, items, chordNames, plain, onClose }: PrintDialogProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const pagesRef = useRef<HTMLDivElement>(null)
  const [paper, setPaper] = useState<Paper>(loadPaper)
  const [size, setSize] = useState(100)
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed'>('idle')

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const save = async () => {
    setSaving('busy')
    try {
      const { pagesToPdf } = await import('./chartPdf')
      const pages = [...pagesRef.current!.querySelectorAll<HTMLElement>('.print-page')]
      downloadBlob(await pagesToPdf(pages, title), `${sanitizeFilename(title)}.pdf`, 'application/pdf')
      onClose()
    } catch {
      setSaving('failed')
    }
  }

  const look = { items, paper, size, chordNames, plain }
  return (
    <>
      <dialog ref={ref} className="dialog print-dialog" aria-labelledby="print-title" onCancel={onClose}>
        <h2 id="print-title" className="dialog-title">
          {t('print.title')}
        </h2>
        <div className="print-options">
          <label className="field">
            <span className="label">{t('print.paper')}</span>
            <select
              className="select"
              value={paper}
              onChange={(e) => {
                setPaper(e.target.value as Paper)
                savePaper(e.target.value as Paper)
              }}
            >
              <option value="a4">A4</option>
              <option value="letter">Letter</option>
            </select>
          </label>
          <label className="field print-size">
            <span className="label">{t('print.size', { percent: size })}</span>
            <input type="range" min={60} max={140} step={10} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
        </div>
        <div className="print-preview" role="group" aria-label={t('print.preview')} tabIndex={0}>
          <PrintPages {...look} />
        </div>
        <p className="print-note" role="status">
          {saving === 'failed' ? t('print.failed') : t('print.note')}
        </p>
        <div className="dialog-row">
          <span className="dialog-spacer" />
          <button type="button" className="button" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="button" className={onHomeScreen() ? 'button button-primary' : 'button'} disabled={saving === 'busy'} onClick={() => void save()}>
            {saving === 'busy' ? t('print.saving') : t('print.savePdf')}
          </button>
          {/* Printing does nothing in an app on the Home Screen; the PDF can be printed from the share sheet */}
          {!onHomeScreen() && (
            <button type="button" className="button button-primary" onClick={() => window.print()}>
              {t('print.print')}
            </button>
          )}
        </div>
      </dialog>
      {createPortal(
        <div className="print-pages" ref={pagesRef} aria-hidden="true">
          <style>{`@page { size: ${PAPERS[paper].css}; margin: 0; }`}</style>
          <PrintPages {...look} />
        </div>,
        document.body,
      )}
    </>
  )
}
