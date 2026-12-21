# Myster beta handoff

## Matching and shared-phone edits

[Draft PR #13](https://github.com/balinttel/music-card-game/pull/13) at `17ba98a` adds optional Spotify-to-YouTube suggestions and a local library edit PIN. The starter action is gone. Existing decks stay intact. The CSV and 21 example pairs remain available. No release tag or SSO was introduced. Pages was last verified at `5603b5b`.

All 26 local tests passed. Live Wikidata returned the expected video among candidates for 20 of 21 examples on a completed run. An earlier run timed out. The [temporary Cloud library](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/library/manage.html) requires sign-in and a running server. Its files matched the tested build on port 3000. Android access and these new features on physical hardware are unconfirmed.

Next on Xiaomi, import a short playlist, open **Match YouTube**, review a suggestion and save it. Check the same card in both modes, including the original Spotify QR. Then set a PIN on a test library, reload, verify guests can play and cannot delete a deck, and unlock to remove the PIN. Keep a JSON backup.

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `efbede9` updates the YouTube round screen, controls and square reveal. Playback diagnostics are opt-in for developers. All 21 local browser checks passed. On the Xiaomi, check a normal round, pickup, resume and reveal before testing the same route with `?diagnostics=1` if needed.

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `b8023c7` labels the home actions **Scan a card**, **Play a deck** with YouTube, and **Show QR cards**. All 20 local tests passed. On the Xiaomi, check the three choices at the usual display size and confirm that Play a deck opens the YouTube round screen.

## Public Spotify playlist links

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `7822857` supports **Import playlist → Spotify playlist link → Load playlist**. The shortcut is `manage.html?import=spotify`. QRSong receives the playlist ID on submit and may retain or feature the playlist. See the [import guide](README.md#import-a-playlist). Keep direct import Spotify-only. All 20 local tests passed and a real QRSong preview produced 23 cards. The next check is to paste one public user-owned playlist on the Xiaomi, compare the counts and scan one saved card with QRSong on a second device. Pages remains at `5603b5b`.

## Deck library preview

[Draft PR #13](https://github.com/balinttel/music-card-game/pull/13) at `defc826` adds the side menu, mobile drawer and local playlist import. Pages was verified on `5603b5b`. The preview is separate from Pages. All 17 automated checks passed locally. The next device check is to open Deck library → Import playlist in Android Chrome, choose one real Exportify CSV and confirm the count and years before saving as a new deck. Test Play deck with QRSong set to Spotify on another device. See the [import guide](README.md#import-a-playlist).

[PR #11](https://github.com/balinttel/music-card-game/pull/11) brings the beta to `main`, including the [flip-to-play changes in PR #12](https://github.com/balinttel/music-card-game/pull/12). The live app is published by GitHub Pages from `main`. The 21-song starter deck includes matched Spotify tracks and separate YouTube IDs. The [starter CSV](decks/myster-starter.csv) contains the same cards.

The owner's test device is a Xiaomi 17T Pro with Android and Chrome. Use the balinttel GitHub connection. The [live Pages countdown](https://balinttel.github.io/music-card-game/countdown-test.html) is the baseline from [PR #1](https://github.com/balinttel/music-card-game/pull/1) at `114defe`. PR #2 was rejected after slow, stuttering resume. Preserve the baseline behavior and the rejected experiment's status. Review the [tracker](PROJECT_TRACKER.md), [decision log](DECISIONS.md), [known issues](BUGS.md) and [test results](TEST_RESULTS.md) before further work.

## Phone checks

1. Open the [beta YouTube preview](https://balinttel.github.io/music-card-game/youtube.html?diagnostics=1&video=dQw4w9WgXcQ). Tap Start round and confirm silence while face up. Flip immediately, listen, pick up and flip again. Run the [cold-start comparison](https://balinttel.github.io/music-card-game/youtube.html?prepare=0&diagnostics=1&video=dQw4w9WgXcQ) with the same song. Compare a quick pickup with a three-second pause. Copy diagnostics after each start or resume and note when sound becomes audible. Try lock and unlock separately.
2. On another screen, show the [QR deck in QRSong mode](https://balinttel.github.io/music-card-game/deck.html?mode=qrsong). Select Spotify in QRSong, then scan a sample. The owner confirmed the QRSong test worked. Check the direct Spotify-track example and the Android lock screen separately.
3. In the [camera scanner](https://balinttel.github.io/music-card-game/scan.html), scan a direct YouTube card. Confirm that the camera opens on entry and the round arms without tapping. Try an unmapped code, then a valid one. Open Scan an image and verify camera release and photo selection. Measure scan-to-sound time and post-flip time separately.
4. Save a card, export CSV and JSON, restore a copy, then switch decks and check both play modes. Install the PWA and check cached navigation offline. Print a single duplex sheet at actual size and scan the cards.
5. For each physical Hitster edition, record the box identification, exact decoded URL and expected song. Link one verified song in a named deck before attempting bulk mappings. Follow [edition research](HITSTER_COMPATIBILITY.md).

The GitHub Pages links do not require Cloud sign-in. Cloud preview and Pages store decks in different origins. Use the editor to export a backup and restore it on Pages if you already have a custom deck.

The first manual flip-to-play start is verified in the phone trace at `b8e281e`. It reached YouTube PLAYING in 1,449 ms after the detected flip. The owner confirmed QRSong playback. The next checkpoint is the direct Spotify sample and lock screen behavior. YouTube resume in this build, quick-flip fallback and lock recovery remain open. Record the revision, browser version, preconditions, timing and result. Keep independently verified results separate from browser simulations.
