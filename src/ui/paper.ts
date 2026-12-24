// The paper charts are printed on, in CSS pixels (96 to the inch).

export const PAPERS = {
  a4: { width: 794, height: 1123, css: '210mm 297mm' },
  letter: { width: 816, height: 1056, css: '8.5in 11in' },
} as const
export type Paper = keyof typeof PAPERS

const KEY = 'openstand:paper'

/** The paper used last, or the one sold where the browser's language says it is. */
export function loadPaper(): Paper {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && saved in PAPERS) return saved as Paper
  } catch {
    // Storage may be disabled in private browsing
  }
  return /-(US|CA|MX|PH)\b/i.test(navigator.language) ? 'letter' : 'a4'
}

export function savePaper(paper: Paper): void {
  try {
    localStorage.setItem(KEY, paper)
  } catch {
    // Storage may be disabled in private browsing
  }
}
