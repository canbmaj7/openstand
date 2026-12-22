import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import type { Chart, TimeSignature } from '../music/chart'
import { keyPrefersFlats, noteName } from '../music/chords'
import { FORMS, newChart } from '../music/forms'
import { getStyle, STYLES } from '../styles'
import { TIMES } from './times'

interface NewTuneDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (chart: Chart) => void
  onImport: () => void
}

const START = { title: '', composer: '', key: 0, minor: false, style: 'medium-swing', form: 'empty' }

/** What a new tune is and which form it starts from; the chords come next, in the editor. */
export function NewTuneDialog({ open, onClose, onCreate, onImport }: NewTuneDialogProps) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [tune, setTune] = useState(START)
  const [time, setTime] = useState<TimeSignature>([4, 4])
  const [bpm, setBpm] = useState<string | null>(null) // null: the style's own tempo
  const form = FORMS.find((f) => f.id === tune.form)!
  const style = getStyle(tune.style)
  const set = (patch: Partial<typeof START>) => setTune({ ...tune, ...patch })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setTune(START)
      setTime([4, 4])
      setBpm(null)
      dialog.showModal()
      dialog.querySelector('input')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="dialog new-tune" onClose={onClose} aria-labelledby="new-tune-title">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onCreate(
            newChart({
              ...tune,
              title: tune.title.trim() || t('editor.untitled'),
              composer: tune.composer.trim() || undefined,
              time,
              bpm: Math.max(40, Math.min(300, Math.round(Number(bpm)) || style.tempo.default)),
            }),
          )
        }}
      >
        <h2 id="new-tune-title" className="dialog-title">
          {t('newTune.title')}
        </h2>
        <div className="new-tune-fields">
          <label className="field new-tune-wide">
            <span className="label">{t('editor.title')}</span>
            <input className="text-input" value={tune.title} placeholder={t('editor.untitled')} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="field new-tune-wide">
            <span className="label">{t('editor.composer')}</span>
            <input className="text-input" value={tune.composer} onChange={(e) => set({ composer: e.target.value })} />
          </label>
          <label className="field">
            <span className="label">{t('transport.key')}</span>
            <span className="field-pair">
              <select className="select" aria-label={t('transport.key')} value={tune.key} onChange={(e) => set({ key: Number(e.target.value) })}>
                {Array.from({ length: 12 }, (_, pc) => (
                  <option key={pc} value={pc}>
                    {noteName(pc, keyPrefersFlats(pc))}
                  </option>
                ))}
              </select>
              <select
                className="select"
                aria-label={t('editor.modeAria')}
                value={(form.chords ? form.minor : tune.minor) ? 'minor' : 'major'}
                disabled={form.chords}
                onChange={(e) => set({ minor: e.target.value === 'minor' })}
              >
                <option value="major">{t('editor.mode.major')}</option>
                <option value="minor">{t('editor.mode.minor')}</option>
              </select>
            </span>
          </label>
          <label className="field">
            <span className="label">{t('editor.time')}</span>
            <select
              className="select"
              value={form.chords ? '4/4' : time.join('/')}
              disabled={form.chords}
              onChange={(e) => setTime(TIMES.find((x) => x.join('/') === e.target.value) ?? [4, 4])}
            >
              {TIMES.map((x) => (
                <option key={x.join('/')} value={x.join('/')}>
                  {x.join('/')}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">{t('transport.style')}</span>
            <select className="select" value={tune.style} onChange={(e) => set({ style: e.target.value })}>
              {STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">{t('transport.tempo')}</span>
            <input
              className="text-input text-input-number"
              type="number"
              min={40}
              max={300}
              value={bpm ?? style.tempo.default}
              onChange={(e) => setBpm(e.target.value)}
            />
          </label>
        </div>

        <fieldset className="new-tune-forms">
          <legend className="label">{t('newTune.startFrom')}</legend>
          {FORMS.map((f) => (
            <label key={f.id}>
              <input type="radio" name="form" value={f.id} checked={tune.form === f.id} onChange={() => set({ form: f.id })} />
              <span>{t(f.label)}</span>
            </label>
          ))}
        </fieldset>

        <div className="dialog-row">
          <button type="button" className="library-link" onClick={onImport}>
            {t('newTune.import')}
          </button>
          <span className="dialog-spacer" />
          <button type="button" className="button" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="button button-primary">
            {t('newTune.create')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
