// Turns the pages on the screen into a PDF without the browser's print dialog, which an app on the
// Home Screen of an iPhone does not have. Each page is painted into a picture, and the PDF holds the pictures.
// Over each picture lies its text, unseen, for searching, copying and screen readers.

const SHARPNESS = 3 // picture pixels to a CSS pixel, about 290 to the inch
const POINTS = 72 / 96

const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff)

/** Words of a page and where they stand, in points from its top left corner. */
export interface PageWords {
  text: string
  x: number
  y: number
  width: number
  height: number
}
export interface PageBlock {
  tag: 'H1' | 'P'
  words: PageWords[]
}

export interface PagePicture {
  jpeg: Uint8Array
  width: number // picture pixels
  height: number
  paper: [number, number] // points
  blocks?: PageBlock[] // in reading order
}

// UTF-16 in hexadecimal; the unseen font takes one unit for a letter, so what lies beyond them stays out
const hex = (text: string) => [...Array(text.length).keys()].map((i) => text.charCodeAt(i).toString(16).padStart(4, '0')).join('')
const plainUnits = (text: string) => text.replace(/[\ud800-\udfff]/g, '').replace(/\s+/g, ' ').trim()

// Says that every code of the unseen font is the letter with that number
function unicodeMap(): string {
  const ranges = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0')).filter((h) => !/^d[89a-f]$/.test(h)).map((h) => `<${h}00> <${h}ff> <${h}00>`)
  const blocks: string[] = []
  for (let i = 0; i < ranges.length; i += 100) {
    const some = ranges.slice(i, i + 100)
    blocks.push(`${some.length} beginbfrange\n${some.join('\n')}\nendbfrange`)
  }
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`
}

/** Draws nothing (text mode 3), but puts each word where its picture is. */
function unseen(blocks: PageBlock[], paperHeight: number): string {
  return blocks
    .map(({ tag, words }, id) => {
      const lines = words.flatMap(({ text, x, y, width, height }) => {
        const letters = plainUnits(text)
        if (!letters) return []
        const size = Math.max(1, height * 0.8)
        // Every letter of the font is as wide as it is high; the whole word is squeezed to its picture
        const squeeze = (100 * width) / (letters.length * size)
        return `${squeeze.toFixed(2)} Tz /T ${size.toFixed(2)} Tf 1 0 0 1 ${x.toFixed(2)} ${(paperHeight - y - height * 0.8).toFixed(2)} Tm <${hex(letters)}0020> Tj`
      })
      return `/${tag} << /MCID ${id} >> BDC\nBT 3 Tr\n${lines.join('\n')}\nET\nEMC`
    })
    .join('\n')
}

/** A PDF of full-page pictures, with their text under them. */
export function pdfOf(pages: PagePicture[], title: string, lang = 'en'): Uint8Array {
  const parts: Uint8Array[] = []
  const starts: number[] = []
  let length = 0
  const add = (...chunks: (string | Uint8Array)[]) => {
    for (const chunk of chunks) {
      const data = typeof chunk === 'string' ? bytes(chunk) : chunk
      parts.push(data)
      length += data.length
    }
  }
  const object = (...body: (string | Uint8Array)[]) => {
    starts.push(length)
    add(`${starts.length} 0 obj\n`, ...body, '\nendobj\n')
  }
  // After the pages: the font of the text, then the tree that says what is a title and what a line
  const font = 4 + pages.length * 3
  const tree = font + 3
  const elements = pages.flatMap(({ blocks = [] }, page) => blocks.map(({ tag }, id) => ({ tag, page, id })))
  const elementOf = (page: number) => elements.flatMap((e, i) => (e.page === page ? [`${tree + 3 + i} 0 R`] : []))

  add('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
  object(`<< /Type /Catalog /Pages 2 0 R /Lang (${lang}) /MarkInfo << /Marked true >> /StructTreeRoot ${tree} 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`)
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`)
  object(`<< /Title <feff${hex(title)}> /Producer (OpenStand) >>`)
  pages.forEach(({ jpeg, width, height, paper: [w, h], blocks = [] }, i) => {
    const first = 4 + i * 3
    const paint = `/Artifact BMC\nq ${w} 0 0 ${h} 0 0 cm /P Do Q\nEMC\n${unseen(blocks, h)}`
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${first + 1} 0 R /StructParents ${i} /Tabs /S /Resources << /XObject << /P ${first + 2} 0 R >> /Font << /T ${font} 0 R >> >> >>`)
    object(`<< /Length ${paint.length} >>\nstream\n${paint}\nendstream`)
    object(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      '\nendstream',
    )
  })
  const map = unicodeMap()
  object(`<< /Type /Font /Subtype /Type0 /BaseFont /Helvetica /Encoding /Identity-H /DescendantFonts [${font + 1} 0 R] /ToUnicode ${font + 2} 0 R >>`)
  object(
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Helvetica /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 1000 ' +
      '/FontDescriptor << /Type /FontDescriptor /FontName /Helvetica /Flags 32 /FontBBox [0 -200 1000 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >> >>',
  )
  object(`<< /Length ${map.length} >>\nstream\n${map}\nendstream`)
  object(`<< /Type /StructTreeRoot /K ${tree + 1} 0 R /ParentTree ${tree + 2} 0 R /ParentTreeNextKey ${pages.length} >>`)
  object(`<< /Type /StructElem /S /Document /P ${tree} 0 R /K [${elements.map((_, i) => `${tree + 3 + i} 0 R`).join(' ')}] >>`)
  object(`<< /Nums [${pages.map((_, i) => `${i} [${elementOf(i).join(' ')}]`).join(' ')}] >>`)
  for (const { tag, page, id } of elements) object(`<< /Type /StructElem /S /${tag} /P ${tree + 1} 0 R /Pg ${4 + page * 3} 0 R /K ${id} >>`)

  const table = length
  add(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n`, ...starts.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`))
  add(`trailer\n<< /Size ${starts.length + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${table}\n%%EOF\n`)

  const out = new Uint8Array(length)
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

async function asDataUrl(url: string): Promise<string> {
  const data = await (await fetch(url)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error('Could not read a font'))
    reader.readAsDataURL(data)
  })
}

/** The page's own styles with the fonts in use written into them: a picture cannot load anything. */
async function stylesFor(pages: HTMLElement[]): Promise<string> {
  const used = new Set<string>()
  for (const el of pages.flatMap((page) => [page, ...page.querySelectorAll<HTMLElement>('*')])) used.add(getComputedStyle(el).fontFamily)
  const families = [...used].join(',').toLowerCase()
  const css: string[] = []
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (!(rule instanceof CSSFontFaceRule)) {
        if (!(rule instanceof CSSPageRule)) css.push(rule.cssText)
        continue
      }
      const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '').toLowerCase()
      // Fonts come cut up by alphabet; the parts this browser never needed stay out
      const range = (value: string) => value.toLowerCase().replace(/\s/g, '')
      const idle = [...document.fonts].some(
        (face) =>
          face.status === 'unloaded' &&
          face.family.replace(/["']/g, '').toLowerCase() === family &&
          range(face.unicodeRange) === range(rule.style.getPropertyValue('unicode-range') || 'U+0-10FFFF'),
      )
      if (!families.includes(family) || idle) continue
      const url = /url\(["']?([^"')]+)["']?\)/.exec(rule.cssText)?.[1]
      if (url) css.push(rule.cssText.replace(/src:[^;]+;/, `src: url("${await asDataUrl(new URL(url, sheet.href ?? location.href).href)}");`))
    }
  }
  return css.join('\n')
}

const WORDS = '.bar-number, .mark-section, .mark-ending, .mark-sign, .chord, .mark-text, .bar-lyrics'

/** The text of a page as a reader takes it: the title, the line around it, then row after row. */
function readPage(page: HTMLElement): PageBlock[] {
  const sheet = page.getBoundingClientRect()
  const scale = (page.offsetWidth / sheet.width) * POINTS // the preview may be drawn smaller
  const wordsOf = (els: Iterable<HTMLElement>): PageWords[] =>
    [...els].flatMap((el) => {
      const box = (el.querySelector('.chord-main') ?? el).getBoundingClientRect()
      const text = el.querySelector('.sr-only')?.textContent ?? el.getAttribute('aria-label') ?? el.textContent ?? ''
      if (!text.trim() || !box.width || !box.height || getComputedStyle(el).visibility === 'hidden') return []
      return { text, x: (box.left - sheet.left) * scale, y: (box.top - sheet.top) * scale, width: box.width * scale, height: box.height * scale }
    })
  const blocks: PageBlock[] = [
    { tag: 'H1', words: wordsOf(page.querySelectorAll<HTMLElement>('.sheet-title')) },
    { tag: 'P', words: wordsOf(page.querySelectorAll<HTMLElement>('.sheet-meta')) },
    ...[...page.querySelectorAll('.row')].map((row): PageBlock => ({ tag: 'P', words: wordsOf(row.querySelectorAll<HTMLElement>(WORDS)) })),
  ]
  return blocks.filter(({ words }) => words.length > 0)
}

async function paint(page: HTMLElement, css: string): Promise<PagePicture> {
  const { offsetWidth: w, offsetHeight: h } = page
  const [width, height] = [w * SHARPNESS, h * SHARPNESS]
  const root = document.documentElement
  const attributes = [...root.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'lang').map((a) => `${a.name}="${a.value}"`).join(' ')
  // CSS zoom rather than a scaled drawing: Safari leaves positioned parts behind when the drawing scales
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><style><![CDATA[${css.replaceAll(']]>', '')}]]></style>` +
    `<foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" ${attributes} class="print-root" style="zoom:${SHARPNESS}">` +
    `${new XMLSerializer().serializeToString(page)}</div></foreignObject></svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const draw = () => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)
  }
  draw()
  // The fonts inside a picture may come a moment after the picture itself
  await new Promise((resolve) => setTimeout(resolve, 120))
  draw()
  const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/jpeg', 0.92))
  return { jpeg: new Uint8Array(await jpeg.arrayBuffer()), width, height, paper: [w * POINTS, h * POINTS], blocks: readPage(page) }
}

export async function pagesToPdf(pages: HTMLElement[], title: string): Promise<Uint8Array<ArrayBuffer>> {
  await document.fonts.ready
  const css = await stylesFor(pages)
  const pictures: PagePicture[] = []
  for (const page of pages) pictures.push(await paint(page, css))
  return new Uint8Array(pdfOf(pictures, title, document.documentElement.lang || 'en'))
}
