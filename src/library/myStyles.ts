// Styles made in the style lab, kept in this browser

import { labId, normalizeLab, type LabStyle } from '../styles/lab'

export const MY_STYLES_KEY = 'openstand:my-styles'

// Styles saved before they had an id of their own go by their name, as tunes still know them
export const myStyleId = (lab: LabStyle) => lab.id ?? `my:${labId(lab)}`

export const newStyleId = () => `my:${crypto.randomUUID()}`

export function loadMyStyles(): LabStyle[] {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_STYLES_KEY) ?? '[]') as unknown[]
    const ids = new Set<string>()
    return saved.flatMap((item) => {
      const lab = normalizeLab(item)
      if (!lab) return []
      const id = ids.has(myStyleId(lab)) ? newStyleId() : myStyleId(lab)
      ids.add(id)
      return [{ ...lab, id }]
    })
  } catch {
    return []
  }
}

/** Keeps the styles in this browser; false when it would not (storage full or closed). */
export function storeMyStyles(styles: LabStyle[]): boolean {
  try {
    localStorage.setItem(MY_STYLES_KEY, JSON.stringify(styles))
    return true
  } catch {
    return false
  }
}

/** The styles with this one in it, in place of the one with the same id. */
export const withMyStyle = (styles: LabStyle[], lab: LabStyle): LabStyle[] =>
  [...styles.filter((s) => myStyleId(s) !== myStyleId(lab)), lab].sort((a, b) => a.name.localeCompare(b.name))

export const withoutMyStyle = (styles: LabStyle[], id: string): LabStyle[] => styles.filter((s) => myStyleId(s) !== id)

/** The name, or the name with a number after it when another style has it. */
export function freeName(name: string, styles: readonly LabStyle[]): string {
  const taken = new Set(styles.map((s) => s.name.trim().toLowerCase()))
  if (!taken.has(name.trim().toLowerCase())) return name
  const stem = name.replace(/ \d+$/, '')
  for (let n = 2; ; n++) if (!taken.has(`${stem} ${n}`.toLowerCase())) return `${stem} ${n}`
}

/** The saved style that is the same in everything but its id. */
export function sameStyle(styles: readonly LabStyle[], lab: LabStyle): LabStyle | undefined {
  const plain = (s: LabStyle) => JSON.stringify(normalizeLab({ ...s, id: undefined }))
  return styles.find((s) => plain(s) === plain(lab))
}

export function mergeMyStyles(incoming: readonly LabStyle[]): { styles: LabStyle[]; added: number; skipped: number } {
  let styles = loadMyStyles()
  let added = 0
  for (const lab of incoming) {
    const id = myStyleId(lab)
    if (styles.some((s) => myStyleId(s) === id)) continue
    styles = withMyStyle(styles, { ...lab, id })
    added++
  }
  if (added) storeMyStyles(styles)
  return { styles, added, skipped: incoming.length - added }
}
