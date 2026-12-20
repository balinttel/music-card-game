# Early player preparation

The flip-to-play beta prepares the empty player when a round is armed or after pickup. Playback can start as soon as the phone is detected face down. Use `?prepare=0` for the cold-start comparison. The original countdown prototype keeps its timer.

## Historical countdown experiment

Based on PR #8 at 43c28af. Add `?prepare=1` to youtube.html or scan.html to enable this experiment. The camera scanner carries that flag into the player. Ordinary visits keep the control behavior. The experiment has a separate session bookmark.

The physical baseline was 2,847 ms from detected face down to PLAYING. Player initialization to ready took 1,016 ms, then ready to PLAYING took 1,818 ms. Resume took about 1,202 ms. Stop was logged 1 ms after pickup detection. These are event intervals, not direct speaker measurements.

The experiment uses a visible empty YouTube iframe during the countdown and calls loadVideoById only after countdown zero, face down and a visibility check. It never preplays audio or cues the song during countdown. If the empty player fails to become ready by the gate, it falls back to the standard embed. Pickup destroys the active player and saves the bookmark. On the early-resume branch, visible pickup also prepares a fresh empty player. On the next flip, loadVideoById receives the saved whole second. An immediate flip can take the standard startup path. Backgrounding never prepares a new player.

Compare three alternating pairs with the same video and origin. After each first pickup, inspect Playback diagnostics before resuming. Record the early readiness margin, gate to play request, request to PLAYING, total after gate and any manual intervention. A preparation fallback is identified in the detailed log. Check silence at zero while face up, pickup stop and resume separately. The first beta Android trace is recorded in [test results](TEST_RESULTS.md). Check quicker flips and lock recovery before changing the default.

Chromium tests exercise a mock iframe API including delayed and stale callbacks, cancellation, backgrounding, early orientation, face-up zero, single play request and resume. The Cloud network denied live player API access. See the [official API](https://developers.google.com/youtube/iframe_api_reference) and [visibility requirements](https://developers.google.com/youtube/terms/required-minimum-functionality).

## Resume experiment

The first phone trial on PR #9 reported a quicker start, a detached small card and little improvement on resume. That version still initialized the resume player after the flip. Compare the updated `?prepare=1` preview with the normal player. Inspect the Resume timing after the second flip. Test both a quick flip back and a pause of several seconds. The countdown and status share a single square with the visible player. The empty YouTube viewport can remain black until a song is selected.
