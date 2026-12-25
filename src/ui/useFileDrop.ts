import { useEffect, useRef, useState } from 'react'

const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes('Files'))

/** Files dropped anywhere on the page; true while some are held over it. */
export function useFileDrop(enabled: boolean, onFiles: (files: File[]) => void): boolean {
  const [over, setOver] = useState(false)
  const latest = useRef(onFiles)
  useEffect(() => {
    latest.current = onFiles
  })

  useEffect(() => {
    const drag = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault() // or the browser leaves the app to show the file
      if (e.dataTransfer) e.dataTransfer.dropEffect = enabled ? 'copy' : 'none'
      setOver(enabled)
    }
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setOver(false) // out of the window, not into another element
    }
    const drop = (e: DragEvent) => {
      setOver(false)
      if (!hasFiles(e)) return
      e.preventDefault()
      const files = [...(e.dataTransfer?.files ?? [])]
      if (enabled && files.length) latest.current(files)
    }
    window.addEventListener('dragover', drag)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', drag)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [enabled])

  return over && enabled
}
