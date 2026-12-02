// A small, forgiving XML reader for the importers: elements, attributes and text, with comments,
// processing instructions, DOCTYPE and CDATA handled. It runs the same in the browser and in Node
// (no DOMParser), and is enough for MusicXML; it does not validate.

export interface XmlElement {
  name: string
  attrs: Record<string, string>
  children: XmlNode[]
}

export type XmlNode = XmlElement | string

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
    }
    return ENTITIES[body] ?? whole
  })
}

const ATTR_RE = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g

/** Parse an XML document and return its root element. Throws on text that has no root element. */
export function parseXml(text: string): XmlElement {
  const root: XmlElement = { name: '#document', attrs: {}, children: [] }
  const stack: XmlElement[] = [root]
  let pos = 0
  while (pos < text.length) {
    const lt = text.indexOf('<', pos)
    const top = stack[stack.length - 1]
    if (lt < 0) {
      pushText(top, text.slice(pos))
      break
    }
    if (lt > pos) pushText(top, text.slice(pos, lt))
    if (text.startsWith('<!--', lt)) {
      const end = text.indexOf('-->', lt + 4)
      pos = end < 0 ? text.length : end + 3
    } else if (text.startsWith('<![CDATA[', lt)) {
      const end = text.indexOf(']]>', lt + 9)
      top.children.push(text.slice(lt + 9, end < 0 ? text.length : end))
      pos = end < 0 ? text.length : end + 3
    } else if (text.startsWith('<?', lt)) {
      const end = text.indexOf('?>', lt + 2)
      pos = end < 0 ? text.length : end + 2
    } else if (text.startsWith('<!', lt)) {
      // DOCTYPE, possibly with an internal subset in brackets
      let depth = 0
      let i = lt + 2
      for (; i < text.length; i++) {
        const c = text[i]
        if (c === '[') depth++
        else if (c === ']') depth--
        else if (c === '>' && depth <= 0) break
      }
      pos = i + 1
    } else if (text[lt + 1] === '/') {
      const end = text.indexOf('>', lt)
      const name = text.slice(lt + 2, end < 0 ? text.length : end).trim()
      // Close up to the matching element; a stray end tag is ignored
      const at = stack.map((e) => e.name).lastIndexOf(name)
      if (at > 0) stack.length = at
      pos = end < 0 ? text.length : end + 1
    } else {
      const end = findTagEnd(text, lt + 1)
      const raw = text.slice(lt + 1, end)
      const selfClosing = raw.endsWith('/')
      const body = selfClosing ? raw.slice(0, -1) : raw
      const name = /^[^\s/>]+/.exec(body)?.[0] ?? ''
      const el: XmlElement = { name, attrs: {}, children: [] }
      ATTR_RE.lastIndex = 0
      let m: RegExpExecArray | null
      while ((m = ATTR_RE.exec(body.slice(name.length)))) el.attrs[m[1]] = decodeEntities(m[3] ?? m[4] ?? '')
      top.children.push(el)
      if (!selfClosing) stack.push(el)
      pos = end + 1
    }
  }
  const first = root.children.find((c): c is XmlElement => typeof c !== 'string')
  if (!first) throw new Error('Not an XML document.')
  return first
}

// The '>' that ends a tag, skipping any inside quoted attribute values
function findTagEnd(text: string, from: number): number {
  let quote = ''
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '>') return i
  }
  return text.length
}

function pushText(el: XmlElement, raw: string) {
  if (raw.trim()) el.children.push(decodeEntities(raw))
}

/** Child elements, optionally only those with a name. */
export function kids(el: XmlElement | undefined, name?: string): XmlElement[] {
  if (!el) return []
  return el.children.filter((c): c is XmlElement => typeof c !== 'string' && (!name || c.name === name))
}

/** The first child element with this name (or along a path of names). */
export function child(el: XmlElement | undefined, ...path: string[]): XmlElement | undefined {
  let cur = el
  for (const name of path) cur = kids(cur, name)[0]
  return cur
}

/** All text inside an element, trimmed. */
export function textOf(el: XmlElement | undefined): string {
  if (!el) return ''
  return el.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('').trim()
}

/** Text of a child element (or path), trimmed; '' when missing. */
export function childText(el: XmlElement | undefined, ...path: string[]): string {
  return textOf(child(el, ...path))
}
