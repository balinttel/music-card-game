# Myster

Myster is an installable music timeline card game. Listen, guess the year, and reveal the answer. Play with printed cards or build your timeline on a phone.

## Where to play

[Play Myster](https://myster-phone-beta.balynth.chatgpt.site/) is the public address for Live Deck, QR Cards, TV rooms, printing and the shared Deck Library. The old GitHub Pages links forward to this address. The [catalogue](DECK_CATALOG.md) lists the standard decks and playback coverage.

## Beta 1.0 playtest

- For two phones, open [QR cards to scan](https://myster-playtest.balynth.chatgpt.site/deck.html?mode=youtube) on one and [Scan to play](https://myster-playtest.balynth.chatgpt.site/scan.html) on the other.
- For TV mode, use [Host on TV](https://myster-playtest.balynth.chatgpt.site/room.html). On a spare phone, open [Join as the music phone](https://myster-playtest.balynth.chatgpt.site/join.html?music=1), scan the TV invitation and wait for approval. Players join separately. YouTube starts the grace period when the embedded player reports playback. With QRSong, scan in the official app and have the host start the clock when the music plays.
- For one phone, open [Live deck](https://myster-playtest.balynth.chatgpt.site/youtube.html).

The playtest requires no login. Computer players and difficulty appear under **Playtest settings**. For a local playtest, start the room service with `MYSTER_PLAYTEST=1 npm start`. Release room creation rejects those options.

## Play with friends

Open [Host on TV](https://myster-phone-beta.balynth.chatgpt.site/room.html) on a TV or laptop. Players can [join from their phones](https://myster-phone-beta.balynth.chatgpt.site/join.html) without an account. Private invitations go directly to the name form. Strict rooms require host approval for every player.

Use a [dedicated music phone](https://myster-phone-beta.balynth.chatgpt.site/join.html?music=1) and approve it in the lobby. In YouTube rooms, open the music player once. Turn it face down to start playback and the room clock. Pick it up to pause both. Flip again to resume from the bookmark. After reveal, tap **Next song** on the music phone. The host handles disputed results and can run the clock manually. In QRSong rooms, scan the song with the official scanner set to Spotify and start the clock from the TV.

The service stores room data until the host closes the room or it expires after four hours.

## Base decks

[See the catalog](DECK_CATALOG.md) for the international, Hungarian, classical, genre and decade decks.

## Mix and shuffle decks

1. In **Live Deck**, **QR Cards** or **Print Cards**, open **Choose decks**. Tap the decks you want, then tap **Use selected decks**. Tap a checked deck to remove it. The page lists every deck included in the mix.
2. In **Host on TV**, choose a music provider, then open **Choose decks** and tick each deck you want. The counter shows the number of unique playable songs and selected decks. Remove **Party mix** if you want to use your selection alone.
3. Start playing. YouTube uses songs with video links. QRSong uses Spotify links and supported QRSong codes. Myster combines the compatible songs and counts each recording once. The opening song and the rest of the queue are shuffled together.

**Next song** or **Next card** moves through the queue without repeats. To start another order in Live Deck or QR Cards, tap **Shuffle and restart**. Reloading preserves your place. A printed set uses the same deduplicated selection. Shuffle the physical cards after cutting them.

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
- **QR deck** displays square cards on a second screen. For YouTube, open **Scan a card** on the reading phone. A scan arms playback on that page. Turn the phone face down to play, then tap **Scan next card** when ready for another code. For QRSong cards, choose Spotify in the QRSong app and scan there. Reveal the answer on the screen showing the QR card.
- **Deck library** creates and edits decks. Enter cards manually or append a CSV. Use an exported CSV as the column template. Import an exact QR URL and a YouTube video ID on the same row to link them. Download a JSON backup for a lossless copy of every deck.
- **Print cards** creates 60 mm square A4 duplex sheets for selected cards. Choose the QR source before printing and use long-edge duplex at actual size.

Production deck edits save to the shared online library. Playtest and local development keep separate browser libraries. Internet is required for streaming and for saving shared edits.

Download the [starter song list CSV](decks/myster-starter.csv) to import 21 optional examples with both playback sources. The year uses the original game answer, which may predate the Spotify edition. Select Spotify in QRSong for background playback.

The [test checklist](HANDOFF.md) records the device checks. The [countdown prototype](https://balinttel.github.io/music-card-game/countdown-test.html) is the original motion-controlled countdown.

## Protect shared deck edits

On production, choose **Deck Library → Unlock edits** and enter the owner’s preset PIN to edit, import, delete or restore decks. Everyone can still play, switch decks and export. Leaving the library, reloading or five minutes without interaction locks edits again. The PIN is excluded from backups.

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
