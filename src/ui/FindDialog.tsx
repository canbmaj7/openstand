import { useDeferredValue, useMemo, useState } from 'react'
import { useT } from '../i18n'
import { parseChord } from '../music/chords'
import { findProgression, parseProgression } from '../music/findChords'
import { toChartSymbol } from '../music/notation'
import type { Tune } from '../music/songs'
import { ChordSymbol } from './ChordSymbol'
import { Modal } from './Modal'

const EXAMPLES = ['ii V I', 'ii V i', 'I vi ii V', 'Cm7 F7', 'Dm7b5 G7 Cm7']

function Progression({ text }: { text: string }) {
  return text
    .trim()
    .split(/[\s,|→]+/)
    .map((token, i) => {
      const symbol = toChartSymbol(token)
      const chord = symbol ? parseChord(symbol) : null
      return chord ? <ChordSymbol key={i} chord={chord} keyPc={0} /> : <span key={i}>{token}</span>
    })
}

/** Finds the tunes in which these chords follow each other. */
export function FindDialog({ tunes, onSearch, onClose }: { tunes: Tune[]; onSearch: (query: string) => void; onClose: () => void }) {
  const t = useT()
  const [text, setText] = useState('')
  const asked = useDeferredValue(text)
  const pattern = useMemo(() => parseProgression(asked), [asked])
  const count = useMemo(() => (pattern ? tunes.filter((tune) => !tune.twin && findProgression(tune.chart, pattern) >= 0).length : 0), [pattern, tunes])
  const ready = parseProgression(text) !== null
  const unread = ready ? undefined : asked.split(/[\s,|→]+/).filter(Boolean).find((token) => !toChartSymbol(token) && !parseProgression(`I ${token}`))

  return (
    <Modal title={t('start.byChords')} className="find-dialog" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) onSearch(text.trim())
        }}
      >
        <label>
          <span className="find-label">{t('find.chords')}</span>
          <input className="text-input" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} value={text} placeholder="Dm7 G7 Cmaj7" onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="find-shown" aria-hidden="true">
          {ready && <Progression text={text} />}
        </div>
        <div className="modal-choices" role="group" aria-label={t('find.examples')}>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="chip" aria-pressed={text.trim() === example} onClick={() => setText(example)}>
              {example}
            </button>
          ))}
        </div>
        <p className="modal-text">{t('find.how')}</p>
        <div className="modal-row">
          <span className="find-count" role="status">
            {unread && t('find.unread', { name: unread })}
            {ready && pattern && t('find.count', { count: count.toLocaleString(document.documentElement.lang || undefined) })}
          </span>
          <button type="submit" className="button button-primary" disabled={!ready || (pattern !== null && asked === text && count === 0)}>
            {t('find.show')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
