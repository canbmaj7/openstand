import { useT } from '../i18n'

export interface NoticeProps {
  notice?: string | null
  noticeIsNews?: boolean // something done, not something wrong
  onNoticeUndo?: () => void // when what was done can be taken back
}

/** What the app has to say, in the place where the band's position is. */
export function Notice({ notice, noticeIsNews, onNoticeUndo }: NoticeProps) {
  const t = useT()
  const text = <span className={noticeIsNews ? undefined : 'readout-error'}>{notice}</span>
  if (!onNoticeUndo) return text
  return (
    <span className="notice-with-undo">
      {text}
      <button type="button" className="panel-text-btn" onClick={onNoticeUndo}>
        {t('common.undo')}
      </button>
    </span>
  )
}
