# Myster

Myster is an installable music timeline card game. Listen, guess the year, and reveal the answer. Keep your timeline on the table.

## Play Myster

- **YouTube** plays through the official embedded player. Tap Start round and put the phone face down to play. Pick it up to stop, then turn it face down to resume. A recognized QR scan arms the round automatically.
- **QR deck** displays square cards on a second screen. Choose Myster YouTube scanner for direct video codes or QRSong for Spotify tracks and supported QRSong card codes. Select Spotify as the playback service in QRSong. Reveal the answer when ready.
- **Manage deck** creates and edits local decks. Add the 21-song starter deck with Spotify and YouTube sources, enter cards manually or append a CSV. Use an exported CSV as the column template. Import an exact QR URL and a YouTube video ID on the same row to link them. Download a JSON backup for a lossless copy of every deck. Restoring adds copies to the current library.
- **Print cards** creates 60 mm square A4 duplex sheets for selected cards. Choose the QR source before printing and use long-edge duplex at actual size.

Decks live in this browser on this origin. Export a backup before moving between the preview and Pages. Internet is required for streaming. The offline app shell supports deck browsing and local editing.

Download the [starter song list CSV](decks/myster-starter.csv) to import the same 21 cards. The year uses the original game answer, which may predate the Spotify edition. Select Spotify in QRSong for background playback.

The [test checklist](HANDOFF.md) records the device checks. The [countdown prototype](https://balinttel.github.io/music-card-game/countdown-test.html) is the original motion-controlled countdown.

## Local development

Run `python3 -m http.server 3000` from the repository root and open [Myster on localhost](http://localhost:3000). A device accessing the server over the network needs HTTPS for camera access.

Run `npm ci` and `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` on Linux with Chromium installed. Use `npm test` with Chrome at the standard location. See [tracker](PROJECT_TRACKER.md), [decisions](DECISIONS.md), [known issues](BUGS.md), [test results](TEST_RESULTS.md) and [repository instructions](AGENTS.md).
