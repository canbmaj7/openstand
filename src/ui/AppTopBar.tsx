import type { ReactNode } from 'react'
import type { Lang } from '../i18n'
import type { Setlist } from '../music/setlist'
import type { Tune } from '../music/songs'
import { PhoneTopBar } from './PhoneTopBar'
import { TopBar } from './TopBar'

interface AppTopBarProps {
  wide: boolean
  libraryOpen: boolean
  fullscreen: boolean
  title: string
  subtitle: string
  editing: boolean
  labOpen: boolean
  onToggleLab: () => void
  onEdit: () => void
  favorite: boolean
  onToggleFavorite: () => void
  tuneId: string
  tunes: Tune[]
  setlists: Setlist[]
  onAddToSetlist: (setlistId: string, tuneId: string) => void
  onCreateAndAddToSetlist: (name: string, tuneId: string) => void
  onToggleLibrary: () => void
  onBackToLibrary: () => void
  onEnterFullscreen: () => void
  onOpenSettings: () => void
  lang: Lang
  onLang: (lang: Lang) => void
  searchQuery: string
  onSearchQuery: (q: string) => void
  shareMenu: (close: () => void) => ReactNode
}

export function AppTopBar(props: AppTopBarProps) {
  if (props.wide) {
    return (
      <TopBar
        wide={props.wide}
        editing={props.editing}
        labOpen={props.labOpen}
        onToggleLab={props.onToggleLab}
        onEdit={props.onEdit}
        favorite={props.favorite}
        onToggleFavorite={props.onToggleFavorite}
        tuneId={props.tuneId}
        tunes={props.tunes}
        setlists={props.setlists}
        onAddToSetlist={props.onAddToSetlist}
        onCreateAndAddToSetlist={props.onCreateAndAddToSetlist}
        libraryOpen={props.libraryOpen}
        onToggleLibrary={props.onToggleLibrary}
        onEnterFullscreen={props.onEnterFullscreen}
        onOpenSettings={props.onOpenSettings}
        lang={props.lang}
        onLang={props.onLang}
        searchQuery={props.searchQuery}
        onSearchQuery={props.onSearchQuery}
        shareMenu={props.shareMenu}
      />
    )
  }

  if (props.libraryOpen || props.fullscreen) return null

  return (
    <PhoneTopBar
      title={props.title}
      subtitle={props.subtitle}
      editing={props.editing}
      labOpen={props.labOpen}
      onBackToLibrary={props.onBackToLibrary}
      onEdit={props.onEdit}
      favorite={props.favorite}
      onToggleFavorite={props.onToggleFavorite}
      onToggleLab={props.onToggleLab}
      onEnterFullscreen={props.onEnterFullscreen}
      onOpenSettings={props.onOpenSettings}
      tuneId={props.tuneId}
      tunes={props.tunes}
      setlists={props.setlists}
      onAddToSetlist={props.onAddToSetlist}
      onCreateAndAddToSetlist={props.onCreateAndAddToSetlist}
      shareMenu={props.shareMenu}
      lang={props.lang}
      onLang={props.onLang}
    />
  )
}
