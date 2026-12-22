import { db } from './db'

/** Sheet music the player added to a tune: a PDF or pictures of the pages. Kept in this browser only. */
export interface SheetMusic {
  tuneId: string
  files: { name: string; blob: Blob }[]
}

const PICTURES = /^image\/(png|jpeg|webp|gif|avif)$/

export const isPdf = (file: Blob) => file.type === 'application/pdf'
export const isSheetFile = (file: Blob) => isPdf(file) || PICTURES.test(file.type)

export async function loadSheetMusic(tuneId: string): Promise<SheetMusic | null> {
  try {
    return (await db.sheets.get(tuneId)) ?? null
  } catch {
    return null
  }
}

export async function saveSheetMusic(sheet: SheetMusic): Promise<void> {
  if (sheet.files.length) await db.sheets.put(sheet)
  else await db.sheets.delete(sheet.tuneId)
}
