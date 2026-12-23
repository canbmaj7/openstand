// The tune a first visit opens on. It is the library's own, kept here too so the stand has something on it
// before the library has been downloaded; a test checks that the two stay the same.

import type { Tune } from '../music/songs'
import { readSong } from './tuneLibrary'

const SONG =
  'Autumn Leaves=Kosma Joseph==Medium Swing=G-==1r34LbKcu7QyX314C-7XyX7hA|QyX7^bE|yQX7^bB|QyX7F|QyQ|D7b4T{A*QyX7-yQKclcKQyX6-G|QyX317bD|QyX7hA[B*}  l LZCX6-G|L7bG Q|Bb^yX31b7D|QyX7hAC[*]QyX7^bE|QyX7Q|G-7yX7F|ZF-7 E7LZAh7XyQ|D7b13XyQ|G-6XyQKcl  Z==0=0'

export const OPENING_TUNE: Tune = readSong(SONG, 'Jazz standards')!
