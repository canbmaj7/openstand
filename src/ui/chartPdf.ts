// Turns the pages on the screen into a PDF without the browser's print dialog, which an app on the
// Home Screen of an iPhone does not have. Each page is painted into a picture, and the PDF holds the pictures.

const SHARPNESS = 3 // picture pixels to a CSS pixel, about 290 to the inch
const POINTS = 72 / 96

const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff)

export interface PagePicture {
  jpeg: Uint8Array
  width: number // picture pixels
  height: number
  paper: [number, number] // points
}

/** A PDF of full-page pictures. */
export function pdfOf(pages: PagePicture[], title: string): Uint8Array {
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
  // Any alphabet: UTF-16 in hexadecimal, opened by its byte order mark
  const name = [...Array(title.length).keys()].map((i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')

  add('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
  object('<< /Type /Catalog /Pages 2 0 R >>')
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`)
  object(`<< /Title <feff${name}> /Producer (OpenStand) >>`)
  pages.forEach(({ jpeg, width, height, paper: [w, h] }, i) => {
    const first = 4 + i * 3
    const paint = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${first + 1} 0 R /Resources << /XObject << /P ${first + 2} 0 R >> >> >>`)
    object(`<< /Length ${paint.length} >>\nstream\n${paint}\nendstream`)
    object(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      '\nendstream',
    )
  })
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
  return { jpeg: new Uint8Array(await jpeg.arrayBuffer()), width, height, paper: [w * POINTS, h * POINTS] }
}

export async function pagesToPdf(pages: HTMLElement[], title: string): Promise<Uint8Array<ArrayBuffer>> {
  await document.fonts.ready
  const css = await stylesFor(pages)
  const pictures: PagePicture[] = []
  for (const page of pages) pictures.push(await paint(page, css))
  return new Uint8Array(pdfOf(pictures, title))
}
