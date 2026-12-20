# Myster beta handoff

[Draft PR #11](https://github.com/balinttel/music-card-game/pull/11) collects the beta against `main`. The app in the temporary preview is from `5f35c94`. The app builds on draft PRs #4–#10. The early player experiment comes from [PR #10 at 6077e1a](https://github.com/balinttel/music-card-game/pull/10). It is exercised with `?prepare=1`. The first Android trace with early preparation measured 1,182 ms on first play and 742–772 ms on resume after the gate. The standard path remains the default while further device checks are open.

The owner's test device is a Xiaomi 17T Pro with Android and Chrome. Use the balinttel GitHub connection. The [live Pages countdown](https://balinttel.github.io/music-card-game/countdown-test.html) is the baseline from [PR #1](https://github.com/balinttel/music-card-game/pull/1) at `114defe`. PR #2 was rejected after slow, stuttering resume. Preserve the baseline behavior and the rejected experiment's status. Review the [tracker](PROJECT_TRACKER.md), [decision log](DECISIONS.md), [known issues](BUGS.md) and [test results](TEST_RESULTS.md) before further work.

## Phone checks

1. Open the [beta YouTube preview](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/beta/youtube.html?video=dQw4w9WgXcQ). Wait for zero while face up. Confirm silence. Flip face down, listen, pick up and flip again. Run [early preparation](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/beta/youtube.html?prepare=1&video=dQw4w9WgXcQ) with the same song. Compare a quick pickup with a three-second pause. Copy diagnostics after each start or resume and note when sound becomes audible. Try lock and unlock separately.
2. On another screen, show the [QR deck in QRSong mode](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/beta/deck.html). Scan the first sample in QRSong and listen. Reveal the answer and check the track. Record if the scan opens a card-maker page or if lock exposes the track. Check the Spotify example separately.
3. In the [camera scanner](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/beta/scan.html), scan a direct YouTube card. Confirm that the camera opens on entry and countdown starts without tapping. Try an unmapped code, then a valid one. Open Scan an image and verify camera release and photo selection. Measure scan-to-sound time and post-flip time separately.
4. Save a card, export CSV and JSON, restore a copy, then switch decks and check both play modes. Install the PWA and check cached navigation offline. Print a single duplex sheet at actual size and scan the cards.
5. For each physical Hitster edition, record the box identification, exact decoded URL and expected song. Link one verified song in a named deck before attempting bulk mappings. Follow [edition research](HITSTER_COMPATIBILITY.md).

The preview links require Cloud authentication and an active environment. They serve the beta branch while the preview is running. Repeated sign-in and previous 503 errors are tracked as preview access issues. Export a deck before changing origins.

The next checkpoint is quick-flip fallback and lock recovery on the Xiaomi, plus the first QRSong round. Record the revision, browser version, preconditions, timing and result. Keep independently verified results separate from browser simulations.
