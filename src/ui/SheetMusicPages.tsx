import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { isPdf, type SheetMusic } from '../library/sheetMusic'
import { drawPdf } from './pdfPages'
import './sheetMusic.css'

const PAGE_WIDTH = 900

function PdfPages({ blob }: { blob: Blob }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'done' | 'failed'>('loading')
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const stop = new AbortController()
    drawPdf(blob, el, Math.min(PAGE_WIDTH, el.clientWidth || PAGE_WIDTH), stop.signal).then(
      () => !stop.signal.aborted && setState('done'),
      () => !stop.signal.aborted && setState('failed'),
    )
    return () => {
      stop.abort()
      el.replaceChildren()
    }
  }, [blob])
  return (
    <>
      <div ref={ref} />
      {state !== 'done' && (
        <p className="sheet-pages-note" role="status">
          {t(state === 'loading' ? 'sheet.loading' : 'sheet.cannotRead')}
        </p>
      )}
    </>
  )
}

function Picture({ blob, name }: { blob: Blob; name: string }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return <img ref={ref} className="sheet-page" alt={name} />
}

/** The player's own sheet music, in place of the chart. */
export function SheetMusicPages({ sheet, title }: { sheet: SheetMusic; title: string }) {
  const t = useT()
  return (
    <section className="sheet-pages" aria-label={t('sheet.pagesAria', { title })}>
      {sheet.files.map((file, i) =>
        isPdf(file.blob) ? <PdfPages key={`${i}-${file.name}`} blob={file.blob} /> : <Picture key={`${i}-${file.name}`} blob={file.blob} name={file.name} />,
      )}
    </section>
  )
}
