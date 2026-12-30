import { useState } from 'react'
import type { PlayPanelProps } from './PlayPanel'
import type { LibraryTab } from './Library'
import { ChordHelperPanel, type ChordHelperPanelProps } from './ChordHelper'
import { OfflineNote } from './OfflineNote'
import { PhoneNav } from './PhoneNav'
import { PhonePlayArea } from './PhonePlayArea'
import { PhoneSheet, type PhoneSheetTab } from './PhoneSheet'

interface PhoneChromeProps {
  playProps: PlayPanelProps
  chordPanelProps: ChordHelperPanelProps
  libraryOpen: boolean
  libraryTab: LibraryTab
  settingsOpen: boolean
  labOpen: boolean
  chordsOpen: boolean
  phoneSheet: PhoneSheetTab | null
  onPhoneSheetChange: (tab: PhoneSheetTab | null) => void
  onChordsOpenChange: (open: boolean) => void
  onSelectLibrary: () => void
  onSelectStand: () => void
  onSelectSetlists: () => void
  onOpenSettings: () => void
  onStyleLab: () => void
}

export function PhoneChrome({
  playProps,
  chordPanelProps,
  libraryOpen,
  libraryTab,
  settingsOpen,
  labOpen,
  chordsOpen,
  phoneSheet,
  onPhoneSheetChange,
  onChordsOpenChange,
  onSelectLibrary,
  onSelectStand,
  onSelectSetlists,
  onOpenSettings,
  onStyleLab,
}: PhoneChromeProps) {
  const activeSheet: PhoneSheetTab | null = chordsOpen ? 'chords' : phoneSheet
  const [lastSheet, setLastSheet] = useState<PhoneSheetTab>('tune')
  const openSheet = (tab: PhoneSheetTab) => {
    setLastSheet(tab)
    if (tab === 'chords') {
      onPhoneSheetChange(null)
      onChordsOpenChange(true)
    } else {
      onChordsOpenChange(false)
      onPhoneSheetChange(tab)
    }
  }
  const closeSheet = () => {
    onPhoneSheetChange(null)
    onChordsOpenChange(false)
  }

  return (
    <>
      {!libraryOpen && (
        <PhonePlayArea
          {...playProps}
          labOpen={labOpen}
          activeSheet={activeSheet}
          chordsFollowing={chordPanelProps.following}
          lastSheet={lastSheet}
          onOpenSheet={openSheet}
        />
      )}
      <OfflineNote className="phone-offline" />
      {!labOpen && (
        <PhoneNav
          playing={!libraryOpen && playProps.playing}
          libraryOpen={libraryOpen}
          libraryTab={libraryTab}
          settingsOpen={settingsOpen}
          onSelectLibrary={onSelectLibrary}
          onSelectStand={onSelectStand}
          onSelectSetlists={onSelectSetlists}
          onOpenSettings={onOpenSettings}
        />
      )}
      {!libraryOpen && activeSheet && (
        <PhoneSheet
          tab={activeSheet}
          onSelectTab={openSheet}
          onClose={closeSheet}
          playProps={playProps}
          chordsPanel={<ChordHelperPanel {...chordPanelProps} />}
          onStyleLab={() => {
            closeSheet()
            onStyleLab()
          }}
        />
      )}
    </>
  )
}
