import { useT } from '../i18n'
import type { Chart, ChartBar, TimeSignature } from '../music/chart'
import { joinSection, SECTION_LETTERS, SECTION_WORDS, sectionLabel, splitSection } from '../music/sections'
import { BarTimeField } from './BarTimeField'

const SECTIONS: string[] = [...SECTION_LETTERS, ...SECTION_WORDS]
const DIRECTIVES = ['Fine', 'D.C. al Fine', 'D.C. al Coda', 'D.S. al Fine', 'D.S. al Coda', 'D.C. al 1st End.', 'D.C. al 2nd End.', 'D.S. al 1st End.', 'D.S. al 2nd End.']
// Words players write over a bar. "Break" is also played: the band stops after the first beat.
const TEXTS = ['Break', 'Solos', 'Head', 'Vamp', 'Open', 'Rubato', 'Swing', 'Latin', 'Half time', 'Double time', 'Last time']

interface EditorMarksProps {
  chart: Chart
  index: number
  bar: ChartBar
  times: TimeSignature[]
  onlyThisBar: boolean
  onOnlyThisBarChange: (checked: boolean) => void
  onPatch: (patch: Partial<ChartBar>) => void
  onApplyTimeChange: (next: Chart) => void
  onLyricsStep: (dir: 1 | -1) => void // Enter / Shift+Enter in the Lyrics field
}

/** Per-bar markings row in the chart editor (section, repeats, endings, time, text, lyrics, fermata, new line). */
export function EditorMarks({
  chart,
  index,
  bar,
  times,
  onlyThisBar,
  onOnlyThisBarChange,
  onPatch,
  onApplyTimeChange,
  onLyricsStep,
}: EditorMarksProps) {
  const t = useT()
  const section = bar.section ? splitSection(bar.section) : null
  const sign = bar.segno ? 'segno' : bar.coda ? 'coda' : ''
  const barline = bar.repeatEnd ? 'repeat' : (bar.barline ?? '')

  return (
    <div className="editor-fields editor-marks">
      <label className="field">
        <span className="label">{t('editor.section')}</span>
        <select
          className="select"
          value={section?.base ?? ''}
          onChange={(e) => onPatch({ section: e.target.value ? joinSection(e.target.value, section?.number ?? null) : undefined })}
        >
          <option value="">–</option>
          {(section && !SECTIONS.includes(section.base) ? [...SECTIONS, section.base] : SECTIONS).map((s) => (
            <option key={s} value={s}>
              {sectionLabel(s, t)}
            </option>
          ))}
        </select>
      </label>
      {section && (
        <label className="field">
          <span className="label">{t('editor.sectionNumber')}</span>
          <select
            className="select"
            value={section.number ?? ''}
            onChange={(e) => onPatch({ section: joinSection(section.base, e.target.value ? Number(e.target.value) : null) })}
          >
            <option value="">–</option>
            {[...new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, section.number ?? 1])].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="field">
        <span className="label">{t('editor.start')}</span>
        <select
          className="select"
          value={bar.repeatStart ? 'repeat' : ''}
          onChange={(e) => onPatch({ repeatStart: e.target.value === 'repeat' || undefined })}
        >
          <option value="">{t('editor.barline')}</option>
          <option value="repeat">{t('editor.repeatFromHere')}</option>
        </select>
      </label>
      <label className="field">
        <span className="label">{t('editor.end')}</span>
        <select
          className="select"
          value={barline}
          onChange={(e) => {
            const v = e.target.value
            onPatch({
              repeatEnd: v === 'repeat' || undefined,
              barline: v === 'double' || v === 'final' ? v : undefined,
              repeatTimes: v === 'repeat' ? bar.repeatTimes : undefined,
            })
          }}
        >
          <option value="">{t('editor.barline')}</option>
          <option value="double">{t('editor.doubleBarline')}</option>
          <option value="final">{t('editor.finalBarline')}</option>
          <option value="repeat">{t('editor.repeatBack')}</option>
        </select>
      </label>
      {bar.repeatEnd && (
        <label className="field">
          <span className="label">{t('editor.times')}</span>
          <select
            className="select"
            value={bar.repeatTimes ?? 2}
            onChange={(e) => onPatch({ repeatTimes: Number(e.target.value) === 2 ? undefined : Number(e.target.value) })}
          >
            {[2, 3, 4, 5, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="field">
        <span className="label">{t('editor.ending')}</span>
        <select className="select" value={bar.ending ?? ''} onChange={(e) => onPatch({ ending: Number(e.target.value) || undefined })}>
          <option value="">–</option>
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {n}.
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="label">{t('editor.sign')}</span>
        <select
          className="select"
          value={sign}
          onChange={(e) => onPatch({ segno: e.target.value === 'segno' || undefined, coda: e.target.value === 'coda' || undefined })}
        >
          <option value="">–</option>
          <option value="segno">{t('chart.segnoAria')}</option>
          <option value="coda">{t('chart.codaAria')}</option>
        </select>
      </label>
      <label className="field">
        <span className="label">{t('editor.jump')}</span>
        <select className="select" value={bar.directive ?? ''} onChange={(e) => onPatch({ directive: e.target.value || undefined })}>
          <option value="">–</option>
          {DIRECTIVES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
          {bar.directive && !DIRECTIVES.includes(bar.directive) && <option value={bar.directive}>{bar.directive}</option>}
        </select>
      </label>
      <BarTimeField
        chart={chart}
        index={index}
        times={times}
        onlyThisBar={onlyThisBar}
        onOnlyThisBarChange={onOnlyThisBarChange}
        onApply={onApplyTimeChange}
      />
      <label className="field field-text">
        <span className="label">{t('editor.text')}</span>
        <input
          className="text-input"
          list="bar-texts"
          title={t('editor.textTitle')}
          value={bar.comment ?? ''}
          onChange={(e) => onPatch({ comment: e.target.value || undefined })}
        />
        <datalist id="bar-texts">
          {TEXTS.map((text) => (
            <option key={text} value={text} />
          ))}
        </datalist>
      </label>
      <label className="field field-text field-lyrics">
        <span className="label">{t('editor.lyrics')}</span>
        <input
          className="text-input"
          value={bar.lyrics ?? ''}
          placeholder={t('editor.lyricsPlaceholder')}
          title={t('editor.lyricsTitle')}
          enterKeyHint="next"
          onChange={(e) => onPatch({ lyrics: e.target.value || undefined })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            onLyricsStep(e.shiftKey ? -1 : 1)
          }}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={!!bar.fermata} onChange={(e) => onPatch({ fermata: e.target.checked || undefined })} />
        {t('editor.fermata')}
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={index === 0 || !!bar.rowStart}
          disabled={index === 0}
          onChange={(e) => onPatch({ rowStart: e.target.checked || undefined })}
        />
        {t('editor.newLine')}
      </label>
      <label className="field">
        <span className="label">{t('editor.gap')}</span>
        <select className="select" value={bar.gap ?? 0} onChange={(e) => onPatch({ gap: Number(e.target.value) || undefined })}>
          <option value={0}>{t('editor.gap.0')}</option>
          <option value={1}>{t('editor.gap.1')}</option>
          <option value={2}>{t('editor.gap.2')}</option>
          <option value={3}>{t('editor.gap.3')}</option>
        </select>
      </label>
    </div>
  )
}
