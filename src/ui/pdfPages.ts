// Draws the pages of a PDF. The reader is large, so it is only downloaded when a PDF is opened.

const MAX_SCALE = 3 // enough for a zoomed-in tablet without filling its memory

/** Appends one canvas per page to the element; stops early when the signal is aborted. */
export async function drawPdf(blob: Blob, into: HTMLElement, width: number, signal: AbortSignal): Promise<void> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const data = new Uint8Array(await blob.arrayBuffer())
  if (signal.aborted) return
  const task = pdfjs.getDocument({ data })
  try {
    const pdf = await task.promise
    for (let n = 1; n <= pdf.numPages && !signal.aborted; n++) {
      const page = await pdf.getPage(n)
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(MAX_SCALE, (width * Math.min(window.devicePixelRatio || 1, 2)) / size.width) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      canvas.className = 'sheet-page'
      await page.render({ canvas, viewport }).promise
      if (!signal.aborted) into.append(canvas)
      page.cleanup()
    }
  } finally {
    await task.destroy()
  }
}
