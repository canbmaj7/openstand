// Styles made in the style lab and saved by the user, kept in this browser

import { labId, normalizeLab, type LabStyle } from '../styles/lab'

export const MY_STYLES_KEY = 'openstand:my-styles'

export const myStyleId = (lab: LabStyle) => `my:${labId(lab)}`

export function loadMyStyles(): LabStyle[] {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_STYLES_KEY) ?? '[]') as unknown[]
    return saved.map(normalizeLab).filter((s): s is LabStyle => s !== null)
  } catch {
    return []
  }
}

function store(styles: LabStyle[]): LabStyle[] {
  try {
    localStorage.setItem(MY_STYLES_KEY, JSON.stringify(styles))
  } catch {
    // Storage may be disabled in private browsing
  }
  return styles
}

// A style with the same name replaces the saved one
export function saveMyStyle(styles: LabStyle[], lab: LabStyle): LabStyle[] {
  const id = myStyleId(lab)
  return store([...styles.filter((s) => myStyleId(s) !== id), lab].sort((a, b) => a.name.localeCompare(b.name)))
}

export function removeMyStyle(styles: LabStyle[], id: string): LabStyle[] {
  return store(styles.filter((s) => myStyleId(s) !== id))
}

export function mergeMyStyles(incoming: readonly LabStyle[]): { styles: LabStyle[]; added: number; skipped: number } {
  let current = loadMyStyles()
  const ids = new Set(current.map(myStyleId))
  let added = 0
  let skipped = 0
  for (const lab of incoming) {
    const id = myStyleId(lab)
    if (ids.has(id)) {
      skipped++
    } else {
      current = saveMyStyle(current, lab)
      ids.add(id)
      added++
    }
  }
  return { styles: current, added, skipped }
}
