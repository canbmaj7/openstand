import { useT } from '../i18n'

interface ResetTuneProps {
  hasTuneSettings?: boolean
  onResetTune?: () => void
  onUndoReset?: () => void // there right after a reset
}

/** Back to the tune's own tempo, key and style, and once more to what the player had. */
export function ResetTune({ hasTuneSettings, onResetTune, onUndoReset }: ResetTuneProps) {
  const t = useT()
  const undo = !hasTuneSettings && onUndoReset
  const onClick = undo || (hasTuneSettings ? onResetTune : undefined)
  if (!onClick) return null
  const label = t(undo ? 'transport.undoReset' : 'transport.resetTune')
  return (
    <button type="button" className="panel-reset-tune" aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 16 16" aria-hidden="true" style={undo ? { transform: 'scaleX(-1)' } : undefined}>
        <path d="M4.8 11.2a4.5 4.5 0 1 0-1.3-4.2" />
        <path d="M2.5 4.2v3h3" />
      </svg>
    </button>
  )
}
