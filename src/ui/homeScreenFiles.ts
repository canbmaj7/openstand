// An app added to the Home Screen of an iPhone or iPad cannot download: files go to the share sheet
// there, which can save, send and print them. The sheet opens only right after a tap; when making the
// file took too long for that, the file waits for one more tap (WaitingFile.tsx).

import { canSendFile } from './sendTo'

let waiting: File | null = null
const listeners = new Set<() => void>()

export const waitingFile = (): File | null => waiting

export function onWaitingFile(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function keepWaiting(file: File | null): void {
  waiting = file
  for (const listener of listeners) listener()
}

export const onHomeScreen = (): boolean => (navigator as { standalone?: boolean }).standalone === true

/** Hands the file to the share sheet; false where the browser downloads it as usual. */
export function handOver(file: File): boolean {
  if (!onHomeScreen() || !canSendFile(file)) return false
  navigator.share({ files: [file] }).then(
    () => keepWaiting(null),
    (e: unknown) => keepWaiting(e instanceof DOMException && e.name === 'AbortError' ? null : file),
  )
  return true
}
