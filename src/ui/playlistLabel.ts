import type { TranslateFn, TranslationKey } from '../i18n'

const PLAYLIST_KEYS: Record<string, TranslationKey> = {
  Examples: 'playlist.examples',
  Exercises: 'playlist.exercises',
  'My tunes': 'playlist.myTunes',
  'Imported tunes': 'playlist.importedTunes',
  'Shared with me': 'playlist.sharedWithMe',
  Tunes: 'playlist.tunes',
}

/** Return the localized display label for a built-in/system playlist name, or the raw name for user playlists. */
export function playlistLabel(name: string, t: TranslateFn): string {
  const key = PLAYLIST_KEYS[name]
  return key ? t(key) : name
}
