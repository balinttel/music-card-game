# Myster

Myster is an installable music timeline card game. Listen, guess the year, and reveal the answer. Play with printed cards or build your timeline on a phone.

## Where to play

[GitHub Pages](https://balinttel.github.io/music-card-game/) serves the scanner, YouTube player, QR cards and library. Party rooms and solo practice need the separate hosted service. Pages opens it automatically for those modes. Personal decks are saved separately on each site. Export a JSON backup to move decks. The [catalogue](DECK_CATALOG.md) lists all 20 standard decks and current YouTube coverage.

## Beta 1.0 playtest

- For two phones, open [QR cards to scan](https://myster-playtest.balynth.chatgpt.site/deck.html?mode=youtube) on one and [Scan to play](https://myster-playtest.balynth.chatgpt.site/scan.html) on the other.
- For TV mode, use [Host on TV](https://myster-playtest.balynth.chatgpt.site/room.html). On a spare phone, open [Join as the music phone](https://myster-playtest.balynth.chatgpt.site/join.html?music=1), scan the TV invitation and wait for approval. Players join separately. YouTube starts the grace period when the embedded player reports playback. With QRSong, scan in the official app and have the host start the clock when the music plays.
- For one phone, open [Live deck](https://myster-playtest.balynth.chatgpt.site/youtube.html).

The playtest requires no login. Computer players and difficulty appear under **Playtest settings**. For a local playtest, start the room service with `MYSTER_PLAYTEST=1 npm start`. Release room creation rejects those options.

## Play the public beta

[Host on TV](https://myster-phone-beta.balynth.chatgpt.site/room.html) · [Join from a phone](https://myster-phone-beta.balynth.chatgpt.site/join.html) · [Solo practice](https://myster-phone-beta.balynth.chatgpt.site/room.html?practice=1) · [Sound check](https://myster-phone-beta.balynth.chatgpt.site/soundcheck.html)

The hosted beta accepts guests without a login. Keep the invitation within your group. Choose Strict to approve every player. Only the host can close the room. The room service stores the selected songs, names, guesses and game state until closure or expiry. Rooms expire after four hours and the service clears expired records on room creation.

Choose **Solo practice** for one screen or add computer players to a party for a TV and one human phone. Each computer uses the same deadlines and scoring as a guest. In the lobby, **Set music phone** gives a seated player the current cue and permission to start the clock. A spare phone can also scan the TV without taking a seat.

In QRSong, select Spotify and Hidden Mode. The owner verified playback to a background Spotify Web Player tab with an ordinary Spotify track and with a provider-issued card. **Try QRSong on Android** asks Chrome to hand a plain Spotify URL to the installed QRSong app. This is experimental. If Chrome stays on the page, scan the same song on the TV with QRSong. A spare phone using its regular camera can open the Spotify track if QRSong rejects the code. Keep that display out of view to avoid spoilers. Press **Start timer** when audio starts, and pause in the playback app at reveal.


## Base decks

[See the catalog](DECK_CATALOG.md) for the international, Hungarian, classical, genre and decade decks. Use **Choose decks** after the rules in room setup. QR deck also lists the base packs. Add packs in the library to edit a personal copy.

## Play together on Wi-Fi

Use [the private room guide](PLAY-ON-WIFI.md) to launch the local game with Node.js LTS. Start the host with `npm start` and open the printed address on a TV or laptop. Guests join from their phone browsers. This mode needs its LAN server. GitHub Pages alone cannot synchronize rooms.

To audit page loads in a development checkout with Node 24, install Lighthouse with `npm install --no-save --package-lock=false lighthouse@13.9.1` and run `npm run audit:pages` using a local Chrome installation. The command writes mobile and desktop reports to `lighthouse-reports/` and fails on any score below 100. Specify individual routes with `npm run audit:pages -- room join`. Run separately from the browser regression suite to minimize CPU contention.

### Configure an HTTPS room host

For a future hosted test, run `MYSTER_PUBLIC_ORIGIN=https://room.example.com npm start` on the proxy machine. The backend listens on loopback in this mode and checks the configured host and browser origin. A same-machine TLS reverse proxy must preserve `Host` and overwrite `X-Real-IP` with the client's actual address. For example, use this Caddy configuration with your own domain.

```caddyfile
room.example.com {
    reverse_proxy 127.0.0.1:3000 {
        header_up X-Real-IP {remote_host}
    }
}
```

If another proxy sits in front of Caddy, configure trusted client addresses at that proxy before relying on per-address rate limits. Keep all requests for a room on the same Node process. Game data is held in memory and disappears when the server restarts. A hosted test requires a configured domain and a working HTTPS proxy.

## Play Myster

- **Play with YouTube** plays through the official embedded player. Tap Start round and put the phone face down to play. Pick it up to stop, then turn it face down to resume. A recognized QR scan arms the round automatically.
- **QR deck** displays square cards on a second screen. Choose Myster YouTube scanner for direct video codes or QRSong for Spotify tracks and supported QRSong card codes. Select Spotify as the playback service in QRSong. Reveal the answer when ready.
- **Deck library** creates and edits local decks. Enter cards manually or append a CSV. Use an exported CSV as the column template. Import an exact QR URL and a YouTube video ID on the same row to link them. Download a JSON backup for a lossless copy of every deck. Restoring adds copies to the current library.
- **Print cards** creates 60 mm square A4 duplex sheets for selected cards. Choose the QR source before printing and use long-edge duplex at actual size.

Decks live in this browser on this origin. Export a backup before moving between the preview and Pages. Internet is required for streaming. The offline app shell supports deck browsing and local editing.

Download the [starter song list CSV](decks/myster-starter.csv) to import 21 optional examples with both playback sources. The year uses the original game answer, which may predate the Spotify edition. Select Spotify in QRSong for background playback.

The [test checklist](HANDOFF.md) records the device checks. The [countdown prototype](https://balinttel.github.io/music-card-game/countdown-test.html) is the original motion-controlled countdown.

## Protect edits on a shared phone

Choose **Deck library → Set edit PIN** and enter 6–12 digits twice. The PIN locks changes to all decks in this browser, including deletion, imports and backup restores. Everyone can still play, switch decks and export. Unlocking applies to one tab. Tap **Lock edits** before handing over the phone. Leaving the library, reloading or five minutes without interaction also locks it. To remove protection, unlock and use **Deck options → Remove edit PIN**.

This beta stores decks on each device with no shared account or remote library. The PIN guards against casual changes through this interface. Anyone with access to browser storage can still change or clear it. Keep a JSON backup. The PIN cannot be recovered and is excluded from exports.

## Match Spotify songs to YouTube

After import, choose **Match YouTube** on a deck with Spotify tracks missing videos. Myster checks your other cards and the 21 example songs locally. **Find more matches** optionally sends unresolved track IDs and then unresolved song titles to [Wikidata](https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service). No developer key is required. An exact track match can preselect a video. Review suggestions with **Open video**, choose or skip each video, or search YouTube and paste a link. Save the selections to add videos to the active deck. Existing videos stay intact and QRSong still uses Spotify links.

Wikidata coverage varies by artist and recording. A suggested video may be a different version or unavailable for embedded playback. If lookup stops, save completed matches and retry the remaining songs later.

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
