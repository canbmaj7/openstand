import { useT } from '../i18n'
import type { PracticeLog } from '../library/practiceLog'
import type { Tune } from '../music/songs'
import { Modal } from './Modal'
import { PracticeList } from './PracticeList'

interface HistoryDialogProps {
  log: PracticeLog
  tunes: Tune[]
  favorites: string[]
  onSelect: (id: string) => void
  onClose: () => void
}

/** What was practised, from the start page. */
export function HistoryDialog({ onClose, ...list }: HistoryDialogProps) {
  const t = useT()
  return (
    <Modal title={t('library.practiceLog')} className="history-dialog" onClose={onClose}>
      <PracticeList {...list} selectedId="" />
    </Modal>
  )
}
