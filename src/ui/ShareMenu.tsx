import { useT } from '../i18n'
import type { Chart } from '../music/chart'
import type { StyleDefinition } from '../styles'
import type { PracticeSettings } from '../music/practice'
import { practiceOptions } from '../music/practice'
import { downloadChartFile, downloadChordPro, downloadMidi, downloadMusicXml } from './download'
import { AUDIO_EXPORT_OPTIONS, audioExportLabel, type AudioExportRequest, type AudioExportState } from './useAudioExport'
import { canSend } from './sendTo'
import type { BarLength } from '../engine/timeline'

import type { Part } from '../engine/arrange'

interface ShareMenuProps {
  baseChart: Chart
  chart: Chart
  style: StyleDefinition
  transpose: number
  choruses: number
  practice: PracticeSettings
  barLength?: BarLength
  bpm: number
  clickOn: boolean
  exportRamp?: { bpm: number; every: number }
  volumes: Record<Part, number>
  muted: Record<Part, boolean>
  master: number
  masterMuted: boolean
  reverb: number
  tuning: number
  soundBank?: () => ArrayBuffer | null | undefined
  shareState: 'idle' | 'copied' | 'failed'
  irealState: 'idle' | 'copied' | 'failed'
  sessionState: 'idle' | 'copied' | 'failed'
  onCopySession: () => void
  audioState: AudioExportState
  onCopyOpenStand: () => void
  onSend: () => void
  onCopyIreal: () => void
  onExportAudio: (format: 'wav' | 'mp3', opts: AudioExportRequest, onDone: () => void) => Promise<void>
  onClose: () => void
}

export function ShareMenu({
  baseChart,
  chart,
  style,
  transpose,
  choruses,
  practice,
  barLength,
  bpm,
  clickOn,
  exportRamp,
  volumes,
  muted,
  master,
  masterMuted,
  reverb,
  tuning,
  soundBank,
  shareState,
  irealState,
  sessionState,
  onCopySession,
  audioState,
  onCopyOpenStand,
  onSend,
  onCopyIreal,
  onExportAudio,
  onClose,
}: ShareMenuProps) {
  const t = useT()
  const query = encodeURIComponent([baseChart.title, baseChart.composer].filter(Boolean).join(' '))

  return (
    <div className="share-panel">
      {canSend() && (
        <button className="share-option" onClick={onSend}>
          <span className="share-name">{t('share.send')}</span>
          <span className="share-desc">{t('share.sendDesc')}</span>
        </button>
      )}
      <button className="share-option" onClick={onCopyOpenStand}>
        <span className="share-name">
          {shareState === 'copied'
            ? t('share.linkCopied')
            : shareState === 'failed'
              ? t('share.copyFailed')
              : t('share.copyOpenStand')}
        </span>
        <span className="share-desc">{t('share.copyOpenStandDesc')}</span>
      </button>
      <button className="share-option" onClick={onCopySession}>
        <span className="share-name">
          {sessionState === 'copied' ? t('share.linkCopied') : sessionState === 'failed' ? t('share.copyFailed') : t('share.copySession')}
        </span>
        <span className="share-desc">{t('share.copySessionDesc')}</span>
      </button>
      <button className="share-option" onClick={onCopyIreal}>
        <span className="share-name">
          {irealState === 'copied'
            ? t('share.linkCopied')
            : irealState === 'failed'
              ? t('share.copyFailed')
              : t('share.copyIreal')}
        </span>
        <span className="share-desc">{t('share.copyIrealDesc')}</span>
      </button>
      <button
        className="share-option"
        onClick={() => {
          downloadMidi(chart, style, transpose, choruses, practiceOptions(practice, undefined, barLength), bpm, {
            click: clickOn,
            ramp: exportRamp,
          })
          onClose()
        }}
      >
        <span className="share-name">{t('share.downloadMidi')}</span>
        <span className="share-desc">{t('share.downloadMidiDesc')}</span>
      </button>
      {AUDIO_EXPORT_OPTIONS.map(({ format, labelKey, descKey }) => (
        <button
          key={format}
          className="share-option"
          disabled={audioState.kind === 'rendering'}
          onClick={() => {
            void onExportAudio(
              format,
              {
                chart,
                style,
                transpose,
                choruses,
                practice: practiceOptions(practice, undefined, barLength),
                bpm,
                mixer: { volumes, muted, master, masterMuted, reverb, tuning },
                soundBank: soundBank?.(),
                ramp: exportRamp,
              },
              onClose,
            )
          }}
        >
          <span className="share-name">{audioExportLabel(audioState, format, t(labelKey), t)}</span>
          <span className="share-desc">{t(descKey)}</span>
        </button>
      ))}
      <button
        className="share-option"
        onClick={() => {
          downloadChordPro(chart, transpose)
          onClose()
        }}
      >
        <span className="share-name">{t('share.downloadChordPro')}</span>
        <span className="share-desc">{t('share.downloadChordProDesc')}</span>
      </button>
      <button
        className="share-option"
        onClick={() => {
          downloadMusicXml(chart, transpose)
          onClose()
        }}
      >
        <span className="share-name">{t('share.downloadMusicXml')}</span>
        <span className="share-desc">{t('share.downloadMusicXmlDesc')}</span>
      </button>
      <button
        className="share-option"
        onClick={() => {
          onClose()
          // Let the menu close before the print dialog takes a snapshot of the page
          window.setTimeout(() => window.print(), 50)
        }}
      >
        <span className="share-name">{t('share.print')}</span>
        <span className="share-desc">{t('share.printDesc')}</span>
      </button>
      <button
        className="share-option"
        onClick={() => {
          downloadChartFile(baseChart)
          onClose()
        }}
      >
        <span className="share-name">{t('share.saveFile')}</span>
        <span className="share-desc">{t('share.saveFileDesc')}</span>
      </button>
      <p className="share-find">
        {t('share.findRecordings')}{' '}
        <a href={`https://www.youtube.com/results?search_query=${query}`} target="_blank" rel="noreferrer">
          YouTube
        </a>{' '}
        <a href={`https://open.spotify.com/search/${query}`} target="_blank" rel="noreferrer">
          Spotify
        </a>
      </p>
    </div>
  )
}
