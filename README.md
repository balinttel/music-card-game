# Myster

Myster is an installable music timeline card game. Listen, guess the year, and reveal the answer. Keep your timeline on the table.

## Play Myster

- **Play with YouTube** plays through the official embedded player. Tap Start round and put the phone face down to play. Pick it up to stop, then turn it face down to resume. A recognized QR scan arms the round automatically.
- **QR deck** displays square cards on a second screen. Choose Myster YouTube scanner for direct video codes or QRSong for Spotify tracks and supported QRSong card codes. Select Spotify as the playback service in QRSong. Reveal the answer when ready.
- **Deck library** creates and edits local decks. The **Add starter songs** button creates and selects a separate 21-song deck with Spotify and YouTube sources. Your other decks stay intact. You can also enter cards manually or append a CSV. Use an exported CSV as the column template. Import an exact QR URL and a YouTube video ID on the same row to link them. Download a JSON backup for a lossless copy of every deck. Restoring adds copies to the current library.
- **Print cards** creates 60 mm square A4 duplex sheets for selected cards. Choose the QR source before printing and use long-edge duplex at actual size.

Decks live in this browser on this origin. Export a backup before moving between the preview and Pages. Internet is required for streaming. The offline app shell supports deck browsing and local editing.

Download the [starter song list CSV](decks/myster-starter.csv) to import the same 21 cards. The year uses the original game answer, which may predate the Spotify edition. Select Spotify in QRSong for background playback.

The [test checklist](HANDOFF.md) records the device checks. The [countdown prototype](https://balinttel.github.io/music-card-game/countdown-test.html) is the original motion-controlled countdown.

## Import a playlist

1. Open **Deck library → Import playlist**, paste a public Spotify playlist link and select **Load playlist**. You can also use a Spotify playlist URI. Myster sends the playlist ID to QRSong and discards share parameters. Only submit playlists you have the right to share. QRSong may keep or feature submitted playlists under its [terms](https://www.qrsong.io/en/terms-and-conditions).
2. Choose a playlist if the file contains several. Create a new deck or append to the current one. Review the returned track count and any skipped songs. Link imports keep repeats in playlist order unless you select **Skip duplicates**. File imports skip duplicates by default.
3. Check the original release years. Spotify account exports often omit dates. Myster can fill missing years from saved or starter cards with a matching Spotify track or YouTube ID. Use **Review issues** to jump to a missing year or unsupported row. Choose **Import only ready songs** to leave incomplete entries out.
4. Confirm the song count to save. Open a row to edit it or use **Deck options** to export its deck. Spotify-only imports work with QRSong. YouTube mode requires separate video IDs.

Link import uses the public [QRSong playlist preview](https://www.qrsong.io/en/generate/playlist). The preview may change, limit results or be unavailable. For Spotify editorial or personalized playlists, copy the songs to your own public playlist first. For private playlists, use a local file.

Local import supports Myster CSV, Exportify CSV, Spotify account playlist JSON and pasted spreadsheet rows with headers. Files up to 10 MB stay on this device. For a spreadsheet, use columns such as `Track Name`, `Artist Name(s)`, `Release Date` and `Track URI`. See the [starter CSV](decks/myster-starter.csv) for the full Myster format.

## Local development

Open `youtube.html?diagnostics=1` to enable the playback timing panel for a test session. Normal rounds omit the panel and event log.

Run `python3 -m http.server 3000` from the repository root and open [Myster on localhost](http://localhost:3000). A device accessing the server over the network needs HTTPS for camera access.

Run `npm ci` and `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` on Linux with Chromium installed. Use `npm test` with Chrome at the standard location. See [tracker](PROJECT_TRACKER.md), [decisions](DECISIONS.md), [known issues](BUGS.md), [test results](TEST_RESULTS.md) and [repository instructions](AGENTS.md).
