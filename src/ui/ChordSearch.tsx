import { useState } from 'react'
import { useT } from '../i18n'
import { parseChord, type Chord } from '../music/chords'
import { toChartSymbol } from '../music/notation'

const read = (text: string): Chord | null => {
  const symbol = toChartSymbol(text.trim())
  const chord = symbol ? parseChord(symbol) : null
  if (!symbol || !chord) return null
  // F# stays F#, whatever the key of the tune
  const note = (part: string | undefined) => part?.match(/^[A-G][#b]?/)?.[0]
  const root = note(symbol)!
  return { ...chord, spelled: { root, bass: note(symbol.split('/').at(-1)) ?? root } }
}

/** Any chord at all, typed the way players write them. */
export function ChordSearch({ onPick }: { onPick: (chord: Chord) => void }) {
  const t = useT()
  const [text, setText] = useState('')
  const unknown = text.trim() !== '' && !read(text)
  return (
    <div className="chords-search">
      <input
        type="search"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={t('chords.searchAria')}
        placeholder={t('chords.search')}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          const chord = read(e.target.value)
          if (chord) onPick(chord)
        }}
      />
      {unknown && (
        <p className="chords-search-unknown" role="status">
          {t('chords.searchUnknown')}
        </p>
      )}
    </div>
  )
}
