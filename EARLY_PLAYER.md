# Early player experiment

Based on PR #8 at 43c28af. Add `?prepare=1` to youtube.html or scan.html to enable this experiment. The camera scanner carries that flag into the player. Ordinary visits keep the control behavior. The experiment has a separate session bookmark.

The physical baseline was 2,847 ms from detected face down to PLAYING. Player initialization to ready took 1,016 ms, then ready to PLAYING took 1,818 ms. Resume took about 1,202 ms. Stop was logged 1 ms after pickup detection. These are event intervals, not direct speaker measurements.

The experiment uses a visible empty YouTube iframe during the countdown and calls loadVideoById only after countdown zero, face down and a visibility check. It never preplays audio or cues the song during countdown. If the empty player fails to become ready by the gate, it falls back to the standard embed. Pickup and resume retain the standard teardown and bookmark behavior.

Compare three alternating pairs with the same video and origin. After each first pickup, inspect Playback diagnostics before resuming. Record the early readiness margin, gate to play request, request to PLAYING, total after gate and any manual intervention. A preparation fallback is identified in the detailed log. Check silence at zero while face up, pickup stop and resume separately. A real device result is needed before adopting this as the default.

Chromium tests exercise a mock iframe API including delayed and stale callbacks, cancellation, backgrounding, early orientation, face-up zero, single play request and resume. The Cloud network denied live player API access. See the [official API](https://developers.google.com/youtube/iframe_api_reference) and [visibility requirements](https://developers.google.com/youtube/terms/required-minimum-functionality).
