// Share links: the whole chart travels in the URL fragment, compressed.
// No server is involved, and the fragment is never sent to one.

import type { Chart } from '../music/chart'
import { normalizeLab, type LabStyle } from '../styles/lab'
import { parseSession, type Session } from './session'
import { validateChart } from './chartFile'

const PARAM = 'tune'
const STYLE_PARAM = 'style'
const SESSION_PARAM = 'session'
const SETLIST_PARAM = 'setlist'
const MAX_SETLIST = 200

function toBase64Url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

async function encodeJson(value: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(value))
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))
}

async function decodeJson(value: string): Promise<unknown> {
  try {
    const json = await pipe(fromBase64Url(value), new DecompressionStream('deflate-raw'))
    return JSON.parse(new TextDecoder().decode(json))
  } catch {
    return null
  }
}

export const encodeChart = (chart: Chart) => encodeJson(chart)

export async function decodeChart(value: string): Promise<Chart | null> {
  const data = await decodeJson(value)
  if (!data) return null
  try {
    return validateChart(data)
  } catch {
    return null
  }
}

function linkWith(params: Record<string, string>): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join('&')
  return url.toString()
}

/** Whether an address carries something shared, readable or not. */
export const isShareHash = (hash: string) => [PARAM, STYLE_PARAM, SETLIST_PARAM].some((param) => new URLSearchParams(hash.replace(/^#/, '')).has(param))

const fromHash = (hash: string, param: string) => new URLSearchParams(hash.replace(/^#/, '')).get(param)

export async function shareUrl(chart: Chart, session?: Session): Promise<string> {
  return linkWith({ [PARAM]: await encodeChart(chart), ...(session ? { [SESSION_PARAM]: await encodeJson(session) } : {}) })
}

export async function sessionFromHash(hash: string, chart: Chart): Promise<Session | null> {
  const value = fromHash(hash, SESSION_PARAM)
  return value ? parseSession(await decodeJson(value), chart.bars.length) : null
}

export async function chartFromHash(hash: string): Promise<Chart | null> {
  const value = fromHash(hash, PARAM)
  return value ? decodeChart(value) : null
}

export interface SharedSetlist {
  name: string
  charts: Chart[]
}

export async function setlistShareUrl(name: string, charts: Chart[]): Promise<string> {
  return linkWith({ [SETLIST_PARAM]: await encodeJson({ name, charts }) })
}

/** The setlist in a link; charts that can't be read are left out. */
export async function setlistFromHash(hash: string): Promise<SharedSetlist | null> {
  const value = fromHash(hash, SETLIST_PARAM)
  const data = value ? await decodeJson(value) : null
  if (typeof data !== 'object' || data === null) return null
  const { name, charts } = data as Record<string, unknown>
  if (!Array.isArray(charts)) return null
  const read = charts.slice(0, MAX_SETLIST).flatMap((chart) => {
    try {
      return [validateChart(chart)]
    } catch {
      return []
    }
  })
  return read.length ? { name: typeof name === 'string' ? name.slice(0, 100) : '', charts: read } : null
}

// A style made in the style lab travels the same way, with a tune to hear it on
export async function styleShareUrl(lab: LabStyle, chart?: Chart): Promise<string> {
  return linkWith({ [STYLE_PARAM]: await encodeJson(lab), ...(chart ? { [PARAM]: await encodeChart(chart) } : {}) })
}

export async function labFromHash(hash: string): Promise<LabStyle | null> {
  const value = fromHash(hash, STYLE_PARAM)
  return value ? normalizeLab(await decodeJson(value)) : null
}
