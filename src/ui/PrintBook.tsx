import { useEffect, useRef } from 'react'
import type { ChordNames } from '../music/degrees'
import type { Tune } from '../music/songs'
import { getStyle } from '../styles'
import { Chart } from './Chart'
import './printBook.css'

interface PrintBookProps {
  tunes: Tune[]
  transposeOf: (tune: Tune) => number
  chordNames: ChordNames
  plain: boolean
  scale: number
  onDone: () => void
}

/** Every chart of a setlist, each on its own page, for as long as the print dialog is open. */
export function PrintBook({ tunes, transposeOf, chordNames, plain, scale, onDone }: PrintBookProps) {
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    const done = () => doneRef.current()
    window.addEventListener('afterprint', done)
    // The charts have to be laid out before the browser takes its picture of the page
    const timer = window.setTimeout(() => window.print(), 100)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', done)
    }
  }, [])

  return (
    <div className="print-book" aria-hidden="true">
      {tunes.map((tune) => (
        <Chart
          key={tune.id}
          chart={tune.chart}
          style={getStyle(tune.chart.style)}
          transpose={transposeOf(tune)}
          activeMeasure={null}
          beatInBar={0}
          barBeats={4}
          chordNames={chordNames}
          plain={plain}
          scale={scale}
        />
      ))}
    </div>
  )
}
