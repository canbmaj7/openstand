# Changelog

All notable changes to OpenStand, for the people who play with it. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions are numbered after [Semantic Versioning](https://semver.org): the middle number goes up when something new is added, the last one for repairs alone.
Numbers in brackets are pull requests or issues on GitHub. In other languages: [Türkçe](CHANGELOG.tr.md).

## 0.12.1 — 2027-01-01

### Fixed
- A looped section now follows its repeats and endings. (#298)
- Starting from a picked chord now counts in first, as the Count-in setting says. (#299)

## 0.12.0 — 2026-12-30

### Added
- A link to support OpenStand through GitHub Sponsors, at the bottom of the screen, in the settings, in the phone menu and under What’s new. After a few days of playing, a small strip mentions it once, never while the band plays. It is optional; everything stays free.

## 0.11.1 — 2026-12-30

### Fixed
- A segno or coda no longer hides behind the section's name when both stand on the same bar. (#295)
- Changing a style, a drum pattern or another setting while the band plays no longer lets the count-in sticks through.
- In the style lab the bass plays what the grid shows: no third pattern turns up once a style is yours, and the upper octave is no longer played low.
- The language menu at the bottom is only as wide as the name of the chosen language.

## 0.11.0 — 2026-12-30

### Added
- Brazilian Portuguese, translated by Samuel Santana, a music teacher and musician from Brazil. (#283, #294)
- 33 more languages: Indonesian, Malay, Catalan, Czech, Danish, German, Spanish, Filipino, French, Croatian, Italian, Hungarian, Dutch, Norwegian, Polish, Romanian, Slovak, Slovenian, Finnish, Swedish, Vietnamese, Greek, Bulgarian, Russian, Serbian, Ukrainian, Hindi, Bengali, Thai, Japanese, Korean, Simplified Chinese and Traditional Chinese. They were translated by machine.
- The language menu tells which languages people have worked on and which are machine translations. The settings have a link to suggest a better wording, in any language.
- Come back to OpenStand on a phone or tablet, and it says once how to put it on the home screen. After that it is found in the settings, as before.

## 0.10.0 — 2026-12-30

### Changed
- The style lab is simpler. Your first change makes a style of your own, and every change is kept at once: there is nothing to save, and Done never asks. The built-in style stays as it is.
- In the style lab everything can be undone and redone, one step at a time or all together.
- The style lab opens with the grid, the beats numbered above it. How loud a hit is shows in its height, and the rest is behind More. On a phone the squares are as large as a finger, two beats at a time.
- Hear only the drums, the bass or the chords while you work on them. When the band is still, a drum sounds as you add it.
- A style you delete can be brought back with Undo, to every tune that was played in it, so deleting no longer asks first.
- The bass in the style lab speaks plainly: it walks by itself, or plays your own line.
- A slow blues and a 12/8 rock have a grid of triplets in the style lab.

### Fixed
- What you draw in the style lab is what is played, from the first chorus on. The parts you leave alone keep all their variety.
- Two styles with the same name no longer replace each other, nor do names in Cyrillic, Japanese and other scripts. A style from a link stands beside yours.
- Closing the style lab on another tune no longer changes that tune's style.
- A link to a tune you have already, exactly as it is, opens yours and adds no second one.
- The style lab says when a tune's meter has patterns of its own, as 6/8 does, and when the browser cannot keep a style.

## 0.9.2 — 2026-12-29

### Fixed
- On an iPhone the bar at the bottom no longer has an empty strip under it, and the row with play stands clear of its line.

## 0.9.1 — 2026-12-29

### Changed
- OpenStand lives at [openstand.dev](https://openstand.dev). At the old address one press on Move everything takes your tunes, setlists, recordings and settings along. Links to the old address go on working.

## 0.9.0 — 2026-12-29

### Added
- The app says when it is offline, also when a phone or a network blocks the site and the app is running from what it has downloaded.
- Play and pause from the sheet with the mixer and the practice settings, and hear what you change.

### Changed
- A tune that leaves room on a phone or an upright tablet is written larger, up to a third.
- On a phone a setlist shows its tunes first. What is not needed between two songs, such as renaming, sorting and sharing, is behind the three dots.
- A phone on its side shows more of the chart, most of all while the band plays. An upright tablet has all its controls on one line.
- On a phone one button beside play opens the tune, the mixer, practice and chords, where you last left them, and the chart has the room their four buttons took.
- On a phone the buttons, the bars above and below the chart, and the chart itself take less room: the 24 bars of Autumn Leaves are seen at once. Buttons look smaller, but are as easy to hit as before.

### Fixed
- On small phones the button that saves a tune was cut off, the fields of a new tune hid what was chosen, and in full screen the position ran into the tempo.
- The button that starts the app is in sight on a first visit, however small the screen.
- Messages such as Link copied are no longer written in red.
- An iPhone should no longer zoom in when a field is tapped, and small buttons and switches are easier to hit on phones and tablets.
- The − and + of tempo, choruses and key stand in one line on a phone, and no longer touch.
- The title at the top of a phone is in the middle of the screen.

## 0.8.0 — 2026-12-29

### Added
- Every tune has a menu, behind the three dots at its row and above its chart, with everything that can be done with it.
- Tunes I know: mark the tunes you have learned, and they have a list of their own in the library and a tick beside their names. The list is in the backup too.
- Select several tunes with Ctrl or Shift and a click, with Shift and the arrow keys, or on a phone from a tune's menu. Then add them to a setlist, mark them or delete them together, or drag them onto a setlist, Favorites or Tunes I know.
- Duplicate makes a copy of a tune among your own, with the tempo, key and style you play it with.
- <kbd>B</kbd> puts the open tune among the favorites, or takes it out.

### Changed
- A tune that is in the library twice with the same chords, whatever its key, is shown once in All tunes and in searches. Versions with other chords stay, and setlists keep every tune they had.

### Fixed
- Minor keys have one minus sign in setlists, not two.
- Two Stevie Wonder tunes had a dot for a style.

## 0.7.0 — 2026-12-28

### Added
- On a slow connection a tune starts when all of its instruments are in, not before. The play button shows how far they are, and pressed early, it starts the band by itself.
- What's new opens in the app, version by version and in English or Turkish. It is this same file.
- Close a tune with the cross above its chart or with Escape, and be back at the start page.
- On a first visit, say what you play and who plays with you, such as only a bass, or a click on 2 and 4. It is kept, and changed under Playback in the settings.
- A new tune, or a change to one, is written on a screen of its own, with the sheet beside it. The chords of the key and those of the tune are on one tap each, and a form such as a blues or A A B A is chosen as you write.
- What you write is kept as a draft while you write it. Leave the editor, or close the browser, and go on later from the start page or under New.
- The browser's back button closes the window, the editor or the tune that is open, and no longer leaves the site.
- The practice keys can be put on other keys, in the window of the keyboard shortcuts.
- History on the start page: the last seven days, and every tune you have played.
- Find by chords has a window of its own. It shows how many tunes have the chords as you type them.
- The panel beside the chart can be made wider or narrower by its edge.
- The tune list is sorted from its heading too, also from last to first.
- Bars per line in the editor: 2, 3, 4, 5, 6 or 8 bars of the same width to a line, with a new line at each section, for charts whose lines came out uneven.

### Changed
- Settings are in sections, with the names beside them. The keyboard shortcuts have a window of their own, opened with <kbd>?</kbd>, and a backup can be restored from the settings.
- The start page has its tunes at once. Only the list waits for the whole library.
- The instruments of the tune you open are downloaded before all others.
- A tune is written in one box, like `Dm7 | G7 | Cmaj7`, with the chords of the key on one tap each above it. Everything else, such as forms, lyrics and writing bar by bar, is under More. A chord that can't be read stays where you typed it, in red, and undo goes back a word at a time.
- Leaving the editor asks in a window of its own, so a double click no longer throws your work away. Cancel goes back to where you were.
- Hide chords is called Memorize now, for what it is for. Paused, the sheet keeps the bar the band waits at.
- Every button has a thin edge, and the rows of the band panel have a little more room between them.
- The sheet is as wide as its place, and the rows of a long tune stand closer, so a tune is seen at once without scrolling. Chords are as large as their bar allows and stay inside its lines, in handwriting and in plain letters.
- The columns of the tune list come and go one at a time with its width. Drag the line between two headings to make a column wider, or double click it to fit what is in it.
- The library menu can be closed and opened with the tune list closed too, and the trash is always in it. Your own tunes have a mark in the list.
- The tune library is downloaded once and kept in the browser. It is checked each time, and downloaded again only when it has changed or was damaged.
- Feedback opens an issue on GitHub that is already begun, with your browser and the tune filled in.
- Import is above the tune list again.
- The buttons for the menu, the list and the band panel have pictures of their own.
- Beside the tempo, the choruses and the key, + is over −, larger and with room around them.
- The version is at the foot of the page. About, in the settings, has the version with its day, the source code and privacy. The number of tunes is beside All tunes.
- A new layout for wide screens. A visit begins on a start page with the tunes you played last. The menu, the list and the chart stand side by side, what belongs to a tune is above its chart, and the rest is in a bar along the bottom.
- The tune list has columns for composer, style, tempo and key, and comes all at once when every tune has been read. It can be put away to make room for the chart.
- Beside the chart, everything about how the band plays is in named groups, and on a full HD screen it is seen whole. The count-in, the metronome and the instruments are there too. Closed, the panel leaves a bar under the chart with play, record, tempo, choruses and key.
- Hiding the chords, and the window with chords and scales, are above the chart.
- The interface is set in Noto Sans.
- Choro after transcriptions of recordings: pandeiro and cavaquinho lean on the second sixteenth of the beat, and the guitar's thumb plays on the beat and just before the next. New choro tunes start at 80 instead of 100.

### Fixed
- A chord has the same name on the sheet, in the chords window and in the key box, also in minor keys and after a transposition: C#−, not Db−.
- A phone on its side shows the chords. The tempo opens its slider, and the library has a button for finding by chords.
- The piano keys are black and white in the dark theme too, and titles with ş, ğ, İ, č or ő are in one handwriting.
- A shared link that can't be read says so, and so does a chord that Find by chords doesn't know.
- While you write a tune its sheet is no longer drawn larger than when you read it, and is seen whole.
- Turning Memorize on no longer takes the words from the button beside it.
- Settings no longer close on a click on the window's own margin.
- After a reload, Autumn Leaves is not seen for a moment before the tune that was open.

## 0.6.0 — 2026-12-26

### Added
- Before you record yourself: choose the microphone, and check with a short sound whether it hears the band. The headphones switch follows what the check finds.
- Eight salsa styles: Salsa 2-3 and 3-2, Mambo, Guaguancó, Guajira, Danzón, Songo and Timba. Tunes from iReal Pro that ask for them by name find them.
- The style editor has the root of the next chord as a bass note.
- Five Brazilian styles: Xote, Xaxado, Maracatu, Frevo and Ijexá, with an agogô.
- Five blues styles: Chicago Shuffle, Texas Shuffle, Flat Tire Shuffle, Jump Blues and Rhumba Blues.
- A swipe across the chart opens the next or the previous tune of the setlist, or of the list in the library.
- The ends of a loop can be dragged to make it longer or shorter.
- Chords from a scale: pick a scale in the chord helper and see the chords it can be played over.
- Files dropped on the page are imported, several at once too.
- The count-in shows its number large over the chart.
- A Bluetooth speaker can be woken up before the count-in, so the first beats are not lost (Settings, Sounds).
- The band pauses when headphones are pulled out or a call comes in.
- Setlists can be put in any order, a search says which setlists a tune is in, and Settings shows when the library was last backed up.
- Saved audio and MIDI count in with the sound chosen in Settings, and "x3" over a repeat is read like "3x".
- Play, pause and stop on the lock screen, on headphones and with the media keys of a keyboard; in a setlist the next and previous tune too.
- A saved PDF can be searched, copied from and read by a screen reader: title, sections, chords and lyrics.
- The count-in can sound the first note of the key, for singers (Settings, Count-in sound).
- Adding tunes to a setlist can start from another setlist, and take all of it at once.
- Japanese titles are found in hiragana or katakana, full or half width, with or without the dot between words.
- The chords window has a new page, Band: a keyboard with every note of the chords, bar by bar, and the bass if you like. It follows the music, names the notes or their place in the chord, plays a chord you tap, and starts the band from any bar.
- A right click on a tune in the list opens a menu: open, favorite, add to a setlist, copy a link, delete. Enter in the search opens the first tune found.
- The chords window can show the notes the bass and the piano are playing, as they play them.
- Chords on black keys can always be written as flats, or always as sharps.
- With the chords hidden, the section to come is named one beat ahead.
- Six more exercises: blues with sus chords, blues and minor blues in three, and sixteen bars each of bossa, samba and ballad.
- In a setlist, a removed tune can be brought back, and Alt with an arrow key moves a tune. Home, End, Page Up and Page Down walk the tune list.
- A privacy page, linked from Settings.
- Installing is explained for each browser: Safari, other browsers on iPhone, Android and browsers inside other apps.
- If the tune library cannot be loaded, a button tries again.
- Share has a link for telling us about a wrong chord in the library, with the tune and the bar filled in.
- A search that finds little in the library also lists threads of the iReal Pro forum; picking one brings its chart in.
- Printing shows the pages first: choose the paper and the size, then print or save a PDF. A tune stays on one page unless it is very long.
- Add many tunes to a setlist at once: search, tick and add.
- On an iPhone or iPad with the app on the Home Screen, files go to the share sheet, where they can be saved or sent.
- In tunes with a written melody, the piano often lands with the melody's accents.
- **196 more jazz tunes** in the library: Blue Train, Charade, Cool Blues, Dahomey Dance, The Way We Were and others.
- **Eight new styles**: Guitar Trio, Cool Cats Swing, Soul Jazz, Even 8ths Open, Long Notes, Ballad Melodic, Glam Funk and Virtual Funk.
- Sort tunes and setlists by tempo.
- An empty search field offers your recent searches.
- Repeat signs (Settings) also stand for bars, and pairs of bars, that repeat the ones before.
- Share also looks a tune up on Apple Music, and looks for its lead sheet.
- Save a setlist as an iReal Pro file, and copy a tune as a link for a post on the iReal Pro forum.
- `/G` after a chord in the editor keeps the chord and moves the bass: `Am /G /F#`.
- **5,300+ tunes ready to play**: jazz standards, modern, gypsy and trad jazz, Brazilian, choro, tango, Latin, blues, bluegrass, fiddle tunes, country, pop, The Beatles, Stevie Wonder, Steely Dan, French chansons, film music and Christmas chord charts come with the app, with no import needed. They load after the app opens and work offline. Tunes you imported yourself are not listed twice.

### Changed
- A recorded vibraphone takes the place of the old one, struck softly or hard as the music asks. The organ now has the slowly turning speaker of a tonewheel organ.
- The piano of a son montuno plays a real montuno: a lead in octaves that moves by step, with the chord's other notes between.
- The sticks, bells and congas of the Cuban styles follow published transcriptions.
- Samba, Partido Alto and Baião too: the tamborim line, the partido alto phrase, and the zabumba and triangle were not the traditional ones.
- In the Cuban styles the bass has the root of the coming chord on four, not a note next to it.
- The cymbals of the jazz kit are a little warmer.
- The band plays to the tempo: the swing gets straighter as it goes up, and the piano connects its chords in slow tunes.
- Swing drummers start a slow tune on brushes, and bring the tune back after the solos with a cymbal.
- The bass sits lower in the styles that play a pattern, and the chords and drums of some twenty styles are better balanced.
- Styles with two feels (Latin / Swing, Bossa / Swing, Swing Two/Four) follow the section letters on the first and last chorus and stay in swing behind the solos. Ballad Double Time is a ballad under the tune and doubles up for the solos.
- The piano keeps every altered note a chord is written with, and stays clear of a slash bass a half step away.
- Bass patterns come down to the nearer note instead of leaping, and the trad jazz banjo stays above the bass.
- Drop 3 guitar chords have their ninth, plain or altered, and minor elevenths their eleventh.
- Recordings of a Rhodes, an archtop, a steel-string guitar and brushes take the place of the old electric piano, jazz guitar, steel guitar and brush kit.
- With brushes, one hand goes round on the snare while the other taps the time.
- A bossa guitar keeps to one figure and one shape for each chord, with the thumb on one and three. Practice has a switch to set it free.
- The clave of a bossa no longer turns round in the middle of a tune, and straight drummers keep one beat for a whole section.
- The piano no longer lets a held chord hang in silence for long, and bars of two beats share a phrase and a groove two by two.
- Where only the bass moves (C-7 C-7/Bb), the band holds one chord over it instead of playing it again.
- A tune that ends on N.C. ends with the drums alone, and "Break, 3x" is played as a break too.

### Fixed
- On tablets and small laptops the chart is sized by the room it has, instead of squeezing full-size signs and tiny chords into it.
- Chords no longer run into the next bar where a row has eight bars, or a bar a time signature.
- iReal Pro links with an apostrophe in the title (You'll Never Know) are read, also from the forum.
- iReal Pro links that were cut off, escaped twice or put inside another address are read.
- C7sus2 has a second, not a fourth.
- Bebop, Up and Mo-Slo find their styles.
- The bar shown no longer jumps back for a moment when the band changes its arrangement while playing.
- Fewer choruses than have been played makes the chorus being played the last one, instead of cutting the band off.
- The band ends on the home chord of the key, also in tunes whose last bar turns around.
- Chords split a bar of 5/4, 7/8 or 9/8 on whole beats, and more ways of writing chords are read (∆, 7-9, m7-5).
- Two setlists no longer get the same name.
- Tunes are played through in the right order more often: a D.C. or D.S. goes back at the end of its phrase, third endings are played, and blank room in a chart no longer counts as a bar. Cherokee has its 64 bars again.
- A coda without a D.C. or D.S. is played after the last chorus only, and a written intro only once, as in iReal Pro.
- With the app open in two tabs, one no longer writes over the favorites, tune settings, styles and setlists saved in the other.
- Every row starts with its bar number, also in tunes you write yourself, in bars you add and next to a section name.
- A connection that drops while the sounds download is tried again for as long as it takes, also when a phone puts the page away, instead of leaving the player without sound.
- The newest playlist comes first in the library.
- Coming back after a while could leave the player without sound until the next visit.

## 0.5.0 — 2026-12-24

### Added
- Section names: Intro, Verse, Pre-Chorus, Chorus, Bridge, Solo, Interlude and Outro, numbered if you like (Verse 2, A1). They survive export and import in every format.
- Trade with the drummer: the band plays under your turn and the drummer answers with a solo.
- Ready for a new address: when the site moves, one click on the old address takes tunes, setlists, recordings, sheet music and settings to the new one, straight from tab to tab.
- Silent bars: the whole band stops for some bars, so you can test your time.
- Trade twos or whole choruses with the band, not only fours and eights.
- The tempo can also slow down each chorus, and it can stop at a tempo you choose.
- Bring back your own tempo, key and style after resetting a tune.
- Paste an iReal Pro link into the search field to import it.
- Your own notes for each tune, kept in backups.
- A button that opens any tune from the list.
- The chords window can be made larger by its corner.
- On a phone or tablet, a chart, a setlist or a recording can be sent straight to another app.
- The tune list can be made wider or narrower by dragging its edge.
- Ctrl+S saves the tune being edited, and Ctrl+K goes to the search.
- Piano voicings in the chords window: the two rootless positions for the left hand, and one for both hands, each to be heard.
- The scales in the chords window are written on a staff, chord tones with filled heads; in the bass clef if you play the bass or the trombone.
- The chord keypad makes a chord a beat longer or shorter, writes it small, and adds an alternate chord above it.
- The count-in has its own volume in Settings, and is heard when the drums are turned down or off.
- Better search: the words can be in any order and without apostrophes ("jobim wave", "dont get around"), the tune you mean comes first, and a mistyped letter is forgiven.
- A recording made with headphones can be mixed again: how loud you are next to the band, and a few milliseconds earlier or later.
- The chords window can stay open while the band plays, and be dragged out of the way.
- **Chord diagrams in the chart**: guitar, ukulele or piano, under every chord, on screen and in print (Settings).
- Look up any chord in Chords, whether it is in the tune or not. The tempo goes up to 360.
- **A second harmony instrument** where the music has one: an organ in reggae, rock, shuffle, slow blues and gospel, a guitar in soul, funk, ska and pop, strings in disco, a piano in country. It has its own volume in the mixer.
- The ii–V–Is of a tune show their thirds and sevenths.
- **Only 3rds and 7ths**: the comping can play just the two notes that tell each chord from the next, led from one to the other.
- Hiding the chords gradually follows the music: repeats and ii–Vs go first, the start of each section last. M hides or shows them all.
- Importing a playlist says which tunes are in the library already, and can take only the new ones.
- The practice log lists the favorites you haven't played yet.
- **Chords step by step**: the whole tune on guitar, ukulele or piano, each shape chosen close to the one before, with the next one beside it. It follows the band, and can hide the shapes until you have found them yourself.
- **Build up the solos**: the band plays the first chorus lighter, grows through the solos and comes back down for the last one.
- Tap a bar whose chords are hidden to look at them; the next chorus hides them again.
- Install OpenStand from Settings. The metronome can be a rim, a hi-hat, claves or a cowbell.
- The down arrow goes from the search to the tunes it found, and E edits the tune.
- **Breaks**: over a bar marked "Break" the band plays the first beat and stops, and comes back in on the next bar.
- Setlists can be duplicated and sorted by title, composer, style or key; the editor suggests words to write over a bar.
- **Pad**: strings, a synth, a choir or an organ holds the chords under the band, with a fader of its own.
- Forty more exercises: cadences, turnarounds, blues and rhythm changes through every key, cycles of one kind of chord, and vamps to stay on.
- Space above a row, to set the parts of a tune apart: in the editor, and read from and written to iReal Pro links.
- **Pause**: while the band plays, the play button pauses it, and pressing it again goes on from the same beat. P does the same.
- Shortcuts: / searches the library, [ and ] take away or add a chorus, ? shows them all.
- **Earlier versions**: editing a tune keeps the chart it replaces, and the editor can bring the last twelve back.
- Importing a playlist shows its tunes first, so you can leave some out.
- Setlists: drag tunes into order, copy the list as text, and print every chart, one to a page.
- The Share menu looks a tune up on YouTube or Spotify.
- Settings for the chart: chord symbols as signs or letters (C−7 or Cm7), filled section letters, a % sign in blank bars, and the mark on the playing bar can be turned off.
- Parts for instruments in F and G.
- The count-in can be a hi-hat, claves or a cowbell, and in Chrome and Edge the band can play through a chosen audio output.
- **Seventeen new styles**: Slow Swing, Medium Up Swing, Trad Jazz, New Orleans Swing, Ballad Even 8ths, Ballad Double Time, Even 16ths, Latin Jazz, Electric Bossa, Son Montuno 2-3 and 3-2, Rock, Slow Rock, R&B and House, and two that change feel with the form: **Latin / Swing** and **Bossa / Swing** play the A sections in one and the others in the other. Imported tunes named after these styles now get them.
- Close voicings, the chord helper and the chord preview include the ninth, eleventh or thirteenth written in the symbol.
- **Play until stopped**: the band goes on until you stop it. **Last chorus** makes it end together at the end of the chorus.
- **Intro**: the band leads in with the last four or eight bars of the tune.
- **First chorus in two**: in the walking styles the bass plays half notes under the tune and walks from the second chorus on.
- Comping can be **Sparse** or **Busy**, next to Long chords and the style's own.
- The readout says when the last chorus is playing.
- **New tune** starts with a short form: title, key, meter, style, tempo, and what to start from: empty bars, A A B A, A B A C, a jazz blues, a minor blues or rhythm changes in your key.
- Editor > **As text**: write the whole chart as text, such as `[A] Dm7 | G7 | Cmaj7 | % |`. The sheet follows as you type, mistakes are explained, and lyrics and melody stay with their bars.
- Editor > **Keypad**: chords by tapping. On a touchscreen it takes the place of the keyboard.
- Editor > **Listen** plays the tune before you save it, from the selected bar. Also new there: **Save as a copy**, **Insert copied** bars, Ctrl+A for all bars, `%` for the bar before, `C / / G7` for held beats and `~G7` for a small chord. Leaving with unsaved changes asks first.
- **Library menu** down the left side on wide screens: every list is one click away, next to a denser tune list. Click Title, Composer, Style or Key to sort, again to turn the order round. The menu can be hidden, and on smaller screens it opens over the list. Drag a tune onto a setlist to add it.
- **Recently opened**, **Recently imported**, **Recently edited** and **My tunes** lists, also on phones.
- **Trash**: deleted tunes and playlists stay for 30 days and can be put back.
- **Melodies**: a MusicXML score (MuseScore, Finale, Sibelius, Dorico) now brings its melody. It is shown on a staff under the chords, moves with the key and your instrument, plays with the band (Mixer > Melody; every chorus, or the first and last with solos in between) and goes back out to MusicXML. Settings > Melody hides it.
- Guitar chords are strummed: the pick crosses the strings one after another, down on the beat and back up between beats. Before, all the strings sounded at the same instant.
- Chords & scales: the whole guitar or ukulele neck with the chord's arpeggio and the chosen scale; it follows the band.
- While the band plays, press R (or a MIDI pedal) to start a loop at the current bar, again to end it, and once more to let go.
- Drag across the bars of a chart to loop them; on a touchscreen, hold the first bar, then drag.
- **Sheet music**: add a PDF or photos of the pages to a tune and read from them while the band plays. The files stay on your device.
- Two lists to start from, in the library: **Jam session tunes** and **First tunes to learn**.
- Settings > **I play**: choose your instrument; the chart is written in its key, and the band leaves your part to you.
- **Copy setlist link**: the whole setlist, with its charts, opens in someone else's browser.
- The keyboard shortcuts are listed in Settings.
- Share > **Copy practice link**: the tune with your tempo, key, style, loop, speed-up, keys and the other practice settings, for a student or a rehearsal.
- When the library has no match, a link searches the iReal Pro forum for the tune.
- **Favorites**: tap the star above the chart, then pick Favorites in the library.
- Settings > Click > **2 and 4**: the click sounds where a drummer closes the hi-hat, instead of on every beat.
- Chords & scales > Guitar: **Shell**, **Drop 3** and **Drop 2** voicings up the neck next to the open shapes, and left-handed diagrams.
- Chords & scales > This tune lists the tune's **ii–V–Is**, in major, minor and with tritone substitutes; tap one to loop its bars.
- Settings > **Foot controller**: assign MIDI pedals to play/stop, next and previous page or tune, and tap tempo (browsers with Web MIDI).
- Practice > **Record yourself**: your microphone is recorded while the band plays, and each take stays with its tune to listen to, save as a file or delete. On headphones the band is mixed in, in time with you. Recordings never leave your device.
- Library backups include favorites and the practice log.
- Library > **Practice**: what you played with the band, kept in your browser. The last seven days in time, choruses and tunes, a **Continue** button for the last tune, and for each tune when you played it, for how long, at what tempo and in which keys.
- Practice > **Trade with the band**: trade fours or eights. The band plays, then bass and chords drop out for your turn while the drums keep time, and the stand says "Your turn".
- Practice > **Comping > Long chords**: each chord once, held until the next one, with no rhythm to follow.
- Practice > Speed up > **Then back down**: the tempo climbs to the middle chorus and returns to where it started.
- Library search finds tunes by their chords: `ii V I` (or `ii-V-i`, `I VI7 ii V`) in any key, or `Dm7 G7 Cmaj7` as written; each result shows the bar.
- The screen stays on while the band plays, where the browser allows it.

### Changed
- A first visit plays sooner: a small set of the same sounds comes first, and the full recordings take over while you play.
- Drummers end phrases with fills, bigger ones as the tune builds.
- The band builds through the solos by default. It can be switched off under Practice.
- The example tunes are gone, and the Turkish playlist and the Aksak style are switched off for now. A first visit opens on Autumn Leaves.
- A recorded concert grand and a recorded nylon-string guitar take the place of the old ones.
- The jazz pianist plans a phrase ahead: the top notes make a line, chords ring where there is room, stay clear of the bass and sit a little behind the beat.
- The walking bass breathes: its touch varies, it repeats a note now and then and kicks quietly into a chord. Up-tempo swing walks too, and the waltz and ballad bass play lower.
- Swing drummers play the first chorus on the hi-hat and move to the ride for the solos.
- The band is ready sooner: a tune waits only for its own instruments, and the rest arrive while you play.
- Playing takes about half the processor time it did.
- **Comping in phrases** in Medium Swing, Swing Two/Four, Up-Tempo Swing, Jazz Waltz, Ballad and Bossa Nova: the piano or guitar plays ideas of two or four bars with answers and pauses, instead of an unrelated rhythm in each bar, and pushes into the next chord. Style authors can write their own (`comp.phrases`).
- **Recorded double bass and drums**: the acoustic bass and the standard and jazz kits (kick, snare, cross-stick, hi-hat, ride, crash, toms) now play recordings of real instruments, softer and harder strokes included, at the level of the old sounds. The download grows from 4.7 to 6.5 MB, once.
- New look: a dark **Stage** theme and the light **Paper** theme (System, Stage or Paper, plus an accent colour, in Settings). On wide screens the player moved to a panel on the right: play, tempo, choruses and key, style, mixer with Substitutions, practice rows and Chords & scales. Less-used preferences (chart size, chord font and names, lyrics, reads in, swing, count-in, click, sounds, tuning, Bluetooth sync, language) are in the new Settings screen (the sliders icon in the top bar). Nothing was removed.
- New look on phones and narrow screens (`< 960 px`): compact top bar with an overflow menu (Edit, Share, Add to setlist, Style lab, Full screen, Settings, language), stand playback area with an expandable Tune / Mixer / Practice / Chords sheet, bottom navigation, and a library screen with a now-playing mini bar.

### Fixed
- The recorded piano and nylon guitar were out of tune in the upper half, by up to 60 cents; every note is in tune now.
- Playing takes about a third of the processor time it took on a phone: the app is drawn four times a beat, and the browser moves the highlighter in between.
- Notes of chords and scales are spelled from their root: C7 is C E G Bb, not A#.
- C-b6 plays its flat sixth, and C13#11 its sharp eleventh.
- Keyboard shortcuts such as T, F and R work right after a button has been clicked.
- The bar number is no longer printed over the number of an ending at the start of a row.
- Screen readers read the chords of a bar in the editor, not only its number.
- Long descriptions in the Share menu no longer run out of it.
- Chords are shown the way they were written: F#o7 in C is no longer shown as Gbo7, and it keeps its function in every key.
- The editor could not read back half-diminished chords, so bars with one showed an error when selected.
- Two new tunes with the same title and chords no longer overwrite each other.
- Printed charts: section letters are no longer cut off at the edge of the page or printed over the bar number, and the chords are larger.
- Imported tunes marked Dixieland, fiddle tune, old-time, reel, milonga, maxixe, hymn, fusion or with a Turkish makam get a fitting style, and a "Chanson" or "Charleston" is no longer played as Afro-Cuban.
- The band plays the notes the symbol asks for in `C^7b5`, `C^7#11`, `C^13`, `C-#5`, `C-7#5`, `C-11`, `C+`, `C7b5`, `C11` and `C7susb9`; `7b9` and `7#9` no longer get a natural 13 unless it is written. Pop and rock styles play `Co` as a triad.
- Two or more chords in a bar no longer run over the barline when the play panel narrows the chart.

## 0.4.0 — 2026-12-06

### Added
- **Bar length** (Half / Normal / Double) in the play panel (and Practice on phones): play each written bar half or twice as long without changing the tempo, remembered per tune.
- `@openstand/engine` 0.1.0 is on npm: `npm install @openstand/engine`.
- Practice > Substitutions: while playing, every substitution for the current chorus shows up front before its chord comes (the written chord fades), so you can see them coming. Random picks a new set each time you press Play or a setlist moves on. Thanks @zerotraceme. [#183, #184, #185]
- Interface languages: English (the default) and Turkish (Türkçe), chosen from the language menu (globe) in the top bar, or in the Aa menu on phones, and remembered. The app always opens in English until you pick another language. Chord symbols, style names and tune titles stay as they are. New languages are one file each (see CONTRIBUTING).
- `@openstand/engine` also reads and writes ChordPro and MusicXML (`parseChordPro`, `chartToMusicXml`, `parseMusicXml`, `mxlToXml`); its README lists the styles from `STYLES`.

### Fixed
- Practice > Substitutions is remembered after a reload, like Count-in. Thanks @zerotraceme. [#180, #181]
- The mixer saves a setting only when it changes. Before, the sound engine becoming ready saved them all again, which could put back an older value over one changed in another tab.

## 0.3.0 — 2026-12-02

### Added
- MusicXML import: open a `.musicxml` or compressed `.mxl` lead sheet from MuseScore, Finale, Dorico or Sibelius and its chord symbols become a chart, with time signatures, repeats, endings, rehearsal marks, D.C./D.S., line breaks and the words of the first lyric line. Chords that MuseScore writes as a kind plus added or altered notes (7#5, 6b9, 9sus, add9) and Roman-numeral chords are read too.
- ChordPro import: open a `.cho` file, paste a ChordPro song in Import, or paste it anywhere outside a text field. Chord grids come in bar by bar with repeats and barlines; chords over lyrics (`[C]words [G]more`) become one bar per chord with the words as the bar's lyrics.
- A lyrics line under the bars, for the words of a song or practice notes. Type it per bar in the editor (Lyrics); it shows in the chart and in Print / PDF, is hidden or shown from the Aa menu, and goes out as lyrics in ChordPro and MusicXML. iReal Pro links leave it out (#162). In the Lyrics field, Enter goes on to the next bar and Shift+Enter back, so a verse can be typed in one go.
- The library search also finds tunes by their lyrics (three letters or more, across bars).
- iReal Pro small chords (passing chords) are shown small and kept when exporting back (#153).
- Editor: changing the key moves every chord to the new key (Move chords, on by default) (#151).
- Practice: change key every 1–4 choruses, like Speed up (#149).
- Practice: Swing sets the feel (straight to heavy) for the tune, live and in exports (#147).
- Practice: Hide chords (gradually or all) to learn a tune by heart; the chart comes back when you stop (#145).
- Share > Print or save as PDF: the chart on a clean page, in the key you see (#140).
- Setlists: Repeat starts the setlist over after the last tune (#138).
- Page turner pedals: Page Down / Page Up turn the page, and move to the next or previous tune in a setlist (#136).
- Mixer: tune the band from A4 = 430 to 450 Hz, live and in audio exports (#134).
- Full screen chart view for the music stand: button or F key; short charts grow to fill the screen (#130, #132).
- Setlists: Shuffle plays the tunes in random order; library search also matches style names (#128).
- Practice: random keys, up a minor/major third or a fifth each chorus, and speed up every 2–4 choruses (#124).
- Download the backing track as MP3 (192 kbps), next to WAV (#122).
- Tap tempo: tap the tempo number (or press T) to set the tempo (#119).
- Chord helper: a This tune view with diagrams for every chord in the chart; click one to study it (#118).
- Second Line, Even 8ths and Smooth Jazz styles; iReal Pro tunes in these styles open in them (#114).
- Bluegrass, Calypso and Ska styles; iReal Pro tunes in these styles open in them (#115).
- Chord names: show a chart as Roman numerals or Nashville numbers relative to the tune's key (Aa menu) (#112).
- Metronome: a Click part in the mixer plays a click on every beat (accented downbeat, follows compound and odd-meter groupings); off by default (#110).
- Disco, Rock 12/8 and Soul styles; iReal Pro tunes in these styles open in them (#107).
- Partido Alto, Baião and Choro styles; iReal Pro tunes in these styles open in them (#106).
- Exercises: ii–V–I (major and minor), blues, turnarounds and a dominant cycle through all 12 keys, in the library (#102).
- Gospel and Slow Blues styles; iReal Pro Gospel and Slow Blues tunes open in them (#103).
- Bachata, Merengue and Cumbia styles; iReal Pro tunes in these styles open in them (#100).
- Cha-Cha-Chá and Hip-Hop styles; iReal Pro Cha Cha and Hip Hop tunes open in them (#97).
- Swing Two/Four style: the head is played in two, then the band walks in four; iReal Pro's Swing Two/Four tunes open in it (#96).
- Each tune remembers the tempo, key and repeats you set, like its style; Reset goes back to the tune's own (#92).
- Gypsy Jazz, Bolero and Tango styles; iReal Pro tunes in these styles open in them (#93).
- Back up the whole library (tunes, setlists and your styles) to one file and restore it on another device (#86).
- Hear a chord, or a chord and its scale, from the chord helper (#87).
- Country style: train-beat drums, root–five bass with walk-ups and boom-chick steel-string guitar; iReal Pro Country, Bluegrass and Folk tunes open in it. New example: Country Two-Step (#88).
- Sort the tune list by title, composer, style or key (#79).
- Make the chart bigger or smaller with A− / A+ in the top bar; the size is remembered and used for printing (#80).
- Reverb fader in the mixer, also used for the WAV export (#78).
- Setlists: make your own lists from any tunes, reorder them, share them as one iReal Pro link, and play straight through (#71).
- Download a chart as MusicXML from the Share menu, to open it in MuseScore, Finale, Dorico or Sibelius (#73).
- Undo/redo and copy, cut and paste of bars in the chart editor (#72).
- Download the backing track as audio (WAV) from the Share menu, rendered with the current key, tempo and mixer levels (#70).
- Ukulele chord diagrams in the chord helper, and a count-in setting (auto, off, one or two bars) (#74).
- **Odd meters and an Aksak style**: 5/8, 7/8, 9/8, 10/8 and 11/8 with a grouping (9/8 as 2+2+2+3, 7/8 as 3+2+2, 10/8 curcuna as 3+2+2+3…) chosen in the editor for the tune or a single bar and shown under the time signature. Every style plays the strong beats where the groups start; the new Aksak (Turkish/Balkan) style plays düm and tek on congas with a def on tambourine. Two new examples: Aksak 9/8 Vamp and Balkan 7/8. [#9]
- **Chord substitutions**: a chord can carry an alternate, written `C7(Gb7)` in the editor and shown small above it like in iReal Pro (iReal Pro alternates are now kept on import and export). In Practice, choose Substitutions: every other chorus or at random, and the band switches to them and back. The Jazz Blues example has a few tritone subs. [#54]
- **`@openstand/engine` package**: the accompaniment engine as its own package (no dependencies, Node 20+ and browsers). `backingTrack({ ireal | chart, style, bpm })` returns a MIDI file and the timeline; parsers and writers for iReal Pro, ChordPro and chart files are exported too. MPL-2.0, as promised in CONTRIBUTING (the app stays AGPL). [#10]
- **Afro-Cuban style**: tumbao bass, a two-bar piano montuno, 2-3 son clave, congas and cowbell or cáscara. iReal Pro tunes marked Afro, Latin, Mambo, Cha Cha, Salsa, Montuno, Rumba or Son now open in it instead of Bossa Nova. The comping engine can now play two-bar figures. [#8]
- **Time signature per bar**: in the editor, select a bar and change its time signature, for just that bar or from there on. [#23]
- **Download MIDI**: the Share menu saves the backing track as a MIDI file at the current tempo, with bass, piano and drums on separate tracks. [#1]
- **ChordPro export**: download the chart as a ChordPro chord grid for songbook apps. [#4]
- **Chart files**: save a chart as `.openstand.json` and open it again from Import; broken files show an error instead of failing. [#5]
- **Up-Tempo Swing style** for bebop tempos (200–340 BPM): simpler quarter-note bass lines, a flatter ride with hi-hat on 2 and 4. Thanks @jay23606. [#6, #59]
- **Guitar comping**: pick a guitar as the comping sound and the band comps like a guitarist, with playable guitar voicings and, in the swing styles, four to the bar. Pianists can mute the piano and comp themselves. [#52]
- **Style Lab keeps your style**: Style Lab opens from the tune's current style, a saved custom style stays selected after closing, each tune remembers its style (also in the library), and closing with unsaved changes asks to Save & close, Discard or Keep editing. Thanks @zerotraceme. [#49, #63]
- **Choose the sounds**: in the mixer, pick the bass (acoustic, electric, fretless, synth), the comping instrument (pianos, guitars, organs, vibraphone) and the drum kit (standard, room, power, jazz, brush). "Style" keeps the style's own sound; the choice is remembered. [#29]
- **Start from a chord**: click a chord before pressing Play and the band starts from it (without a count-in). The chord is marked while stopped; click it again with the chord helper open to clear it. [#51]
- **Chart follows the music**: while playing, the chart scrolls so the playing bar stays in view, and leaves you alone for a few seconds after you scroll yourself. [#50]
- **Chord helper view**: choose Both, Keyboard or Guitar in the chord helper; the choice is remembered. [#53]

### Changed
- While playing, the chart turns like a page: once the row after the playing one is no longer on screen, the playing row moves to the top, so the next lines are always readable before you get there. Before, the chart only scrolled when the last visible line had already started.
- The chart shows sooner on first load: the audio engine now loads after the page (#142).

### Fixed
- MusicXML export: 7sus, ^7sus and o^7 chords carried the wrong seventh for other programs (an added 7 counts from a dominant chord in MusicXML), so MuseScore read G7sus as Gsus with a flat seventh added on top.
- ChordPro import reads directives written with a space instead of a colon (`{title My Song}`, `{start_of_grid 4x6}`) and keeps a comment written just before a grid on its first bar.
- ChordPro export writes 6/8, 7/8 and other eighth-note meters one cell per eighth, so chords that change mid-bar land on the right beat.
- MIDI downloads carry the tune's time signature (and its changes) instead of always 4/4, so 3/4, 6/8 and 7/8 tunes line up with the bars in a DAW. Lyrics and rehearsal marks go along as MIDI lyric and marker events.
- New versions now reach open tabs and the app installed on a home screen (iPad, iPhone, Android) without clearing the browser: the app checks for updates whenever it comes back to the screen and reloads itself when that interrupts nothing; while playing, editing or in the style lab it shows a Reload button instead. A rebuilt sound bank is downloaded again instead of staying cached for good.
- iReal Pro imports: repeated bars across a meter change get the new bar's beat count, blank row-padding (including after repeat-end and double barlines) before a new section, repeat, coda or segno is treated as a layout spacer instead of playing an extra bar, and N0 / 2x markings round-trip cleanly.
- Screen readers name chord cells by the same text shown on the chart (#158).
- iReal Pro imports: R'n'B plays as Funk, MPB as Bossa Nova, Forró and Xote as Baião, Marchinha as Samba, instead of Medium Swing.
- Style lab: an edited Written bass no longer plays the starting style's hidden lead-ins in shorter chords, e.g. two chords in a bar (#154).
- The GitHub link in the top bar has a name for screen readers on phones, and the site serves a real robots.txt (#144).
- MIDI, WAV and MP3 exports now speed up like playback when Practice > Speed up is on (#126).

## 0.2.0 — 2026-11-24

### Added
- **Reggae style** (one drop): kick and rim together on beat 3, a bass riff that leaves beat one empty, and off-beat guitar skank. iReal Pro tunes marked "Reggae" now use it instead of Pop Rock. Thanks @jay23606. [#7, #39]
- **More chord qualities**, including ones iReal Pro has no symbol for: power chords (C5), sus2 (Csus2, C2), added notes (Cadd9, C-add11), diminished major seventh (Cdim(maj7)), major seventh sus (Cmaj7sus4) and augmented major seventh (C+maj7). Type them in the editor; the band voices them without the missing third, and the chord helper lists scales for them. [#34]
- **Chord and scale helper**: a Chords panel next to Practice and Mixer shows the playing chord (or the one you click in the chart) on a piano keyboard and in two guitar shapes, with the scales that fit it and their notes. [#26, #36]
- **Transposing instruments**: a "Reads in" selector (C, Bb, Eb) shows the chart as a Bb or Eb player reads it, while the band keeps playing in concert pitch. [#31, #37]
- **Major/minor switch**: a Mode selector plays a tune in major or minor on the same tonic. Sharing, export and saved charts keep the original. [#27, #38]
- **Plain chord font**: an "Aa" button in the top bar switches chord symbols from the handwritten font to a plain sans font. It is remembered and also used when printing. [#28, #40]
- **Sync slider** in the mixer (−300 to +300 ms) for outputs, such as Bluetooth, that do not report their delay, so the highlight can match the sound. [#33, #35]
- **Other meters played properly**: 3/4, 5/4, 6/8 and 12/8 get their own patterns, with a count-in that follows the meter, smoother chord voicing, sustain pedal on ballads and pop, and seven new example tunes. [#20]
- **Louder band and a master meter**: the output is raised about 10 dB with a limiter, and the mixer has a master fader and level meter. [#20]
- README describes meters, count-in, pedal and the master meter. [#22]
- GitHub Actions updated to checkout and upload-artifact v7. [#21]
- **Style lab**: edit drums, bass and chords of a groove on a grid and hear it while it plays; groove B, a last-bar fill, and bass and chord variations; save your own styles and share them as links, with the tune that is on screen. Own styles are saved in the browser.
- Playing starts sooner on phones (sound decoded in the background, audio opened on first touch).
- Visitor counts with Vercel Web Analytics: no cookies, and the address is cut before `?` and `#`, so shared charts are never sent.
- Errors from the official site are reported to Sentry, without charts, cookies or IP-based user info. [#15]
- Browser tests added (`npm run test:e2e`), and a "how we work" guide. [#13]
- Dependabot keeps dependencies up to date. [#14, #16, #19]
- The engine, music, styles and formats code is offered under MPL-2.0 as well as AGPL-3.0.
- Pop piano calmed down in the style samples.

### Changed
- Clicking the chord that is already open in the chord helper closes it again; clicking another chord switches to it. Thanks @zerotraceme. [#45, #46]
- <kbd>Space</kbd> plays and stops again after you click a button with the mouse, instead of pressing that button again. Buttons reached with the keyboard keep their normal Space action. Thanks @zerotraceme. [#47, #48]
- Dependency updates: Sentry, SpessaSynth (sound engine), Vite, Vitest, Playwright, oxlint and the React plugin. [#44]
- Dependency updates: Sentry, SpessaSynth (sound engine), Vite, Vitest, Playwright, oxlint and the React plugin. [#30]

### Fixed
- White screen when the browser has no `AudioContext`, or when a page translator or extension changes the page; a reload screen now shows instead. [#35]
- Silent failures when the audio device can't start: a short message is shown and Play tries again. [#35]
- The tune library no longer crashes the app when browser storage is unavailable (for example in private windows). [#35]
- Service-worker and script-error noise no longer reaches the error reports, which now carry the browser name and OS name only. [#35]
- The bottom bar ran off the screen between about 1024 and 1430 px wide after the new selectors were added; it now fits or wraps, and the band panels never cover Play. [#40]

## 0.1.0 — 2026-11-01

First public release.

### Added
- **Play-along band in the browser**: bass, piano and drums under a chord chart, with tempo, key and choruses.
- **Looks like a lead sheet on a music stand**, with a handwritten chord font; follows the system light or dark theme.
- **Styles**: medium swing, ballad, jazz waltz, bossa nova, samba, pop rock, funk and shuffle.
- **Import iReal Pro links and playlists** (`irealb://` and `irealbook://`), keep a tune library in the browser, and share a tune as a link.
- **Practice modes**: loop a section, change key every chorus (fourths, halves or whole steps), speed up each chorus.
- **Chart editor**: type chords, Enter for the next bar, and export back to iReal Pro links.
- **Print-friendly lead sheets.** [#2, #11]
- **Keyboard shortcuts** for tempo, transpose and loop. [#12]
- Works offline after the first visit (PWA), own icon, mixer with volume and mute per part.
- Open source under AGPL-3.0-or-later, with a contributor guide, issue forms and CI.
