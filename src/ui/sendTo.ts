// The share sheet of the phone or tablet: Messages, WhatsApp, AirDrop…

/** On a computer the clipboard is what people expect; there the sheet is not offered. */
export const canSend = (): boolean => typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches

export function canSendFile(file: File): boolean {
  return canSend() && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** True once it is sent, or when the player changed their mind. */
export async function send(data: ShareData): Promise<boolean> {
  try {
    await navigator.share(data)
    return true
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError'
  }
}
