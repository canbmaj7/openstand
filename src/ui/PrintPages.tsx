import { useLayoutEffect, useRef, useState } from 'react'
import type { Chart as ChartData } from '../music/chart'
import type { ChordNames } from '../music/degrees'
import type { StyleDefinition } from '../styles'
import { Chart } from './Chart'
import { PAPERS, type Paper } from './paper'

export interface PrintItem {
  chart: ChartData
  style: StyleDefinition
  transpose: number
}

interface PrintPagesProps {
  items: PrintItem[]
  paper: Paper
  size: number // percent
  chordNames: ChordNames
  plain: boolean
}

const SMALLEST = 60 // percent: any smaller is hard to read from a music stand

interface Part {
  first: number // the rows on this page
  last: number
  lift: number // how far the chart is moved up, so that they start at the top
}
const WHOLE: Part = { first: 0, last: Infinity, lift: 0 }

/** Rows for page after page, never cutting one in half. */
function splitRows(body: HTMLElement, scale: number): Part[] {
  const rows = [...body.querySelectorAll<HTMLElement>('.row')]
  const room = body.clientHeight
  const above = (34 * scale) / 100 // for a section's name over the first row
  const below = (28 * scale) / 100 // and for text under the last one
  const top = body.querySelector<HTMLElement>('.sheet')!.offsetTop
  const parts: Part[] = [{ first: 0, last: 0, lift: 0 }]
  rows.forEach((row, i) => {
    const part = parts[parts.length - 1]
    const end = row.offsetTop - top + row.offsetHeight + below
    if (i > part.first && end - part.lift > room) parts.push({ first: i, last: i, lift: row.offsetTop - top - above })
    else part.last = i
  })
  return parts
}

function Tune({ item, paper, size, chordNames, plain }: Omit<PrintPagesProps, 'items'> & { item: PrintItem }) {
  const { width, height } = PAPERS[paper]
  const ref = useRef<HTMLDivElement>(null)
  const smallest = Math.min(size, SMALLEST)
  const [scale, setScale] = useState(size)
  const [parts, setParts] = useState<Part[]>([WHOLE])

  // A tune is written smaller to stay on one page, where nobody has to turn while playing. A very long one
  // goes on to the next.
  useLayoutEffect(() => {
    const body = ref.current
    if (!body?.clientHeight || parts.length > 1) return
    const over = body.scrollHeight / body.clientHeight
    if (over <= 1.001) return
    if (scale > smallest) setScale(Math.max(smallest, scale * Math.max(0.8, Math.min(0.98, 1 / over))))
    else setParts(splitRows(body, scale))
  }, [scale, smallest, parts])

  return parts.map((part, i) => (
    <div key={i} className="print-page" style={{ width, height }}>
      <div className="print-page-body" ref={i === 0 ? ref : undefined}>
        <div
          style={{ marginTop: -part.lift }}
          ref={(el) => {
            el?.querySelectorAll<HTMLElement>('.row').forEach((row, r) => (row.style.visibility = r < part.first || r > part.last ? 'hidden' : ''))
            const head = el?.querySelector<HTMLElement>('.sheet-head')
            if (head) head.style.visibility = part.first > 0 ? 'hidden' : ''
          }}
        >
          <Chart
            chart={item.chart}
            style={item.style}
            transpose={item.transpose}
            activeMeasure={null}
            beatInBar={0}
            barBeats={4}
            chordNames={chordNames}
            plain={plain}
            scale={scale}
          />
        </div>
      </div>
    </div>
  ))
}

/** Every chart starts a page of its own, as it comes out on paper. */
export function PrintPages({ items, ...look }: PrintPagesProps) {
  return items.map((item, i) => <Tune key={`${i}-${look.paper}-${look.size}`} item={item} {...look} />)
}
