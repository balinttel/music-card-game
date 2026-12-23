# Initial playback diagnosis

The phone report is about three seconds of silence after flipping, about two seconds to resume and near-instant pickup stop. The scan countdown now starts automatically. These observations concern PR #7. The countdown is excluded from the latency diagnosis.

The player API script loads when the page opens. The iframe starts only once both the orientation and countdown conditions hold. Pickup destroys the player, so the next face-down event creates another iframe and requests the saved position. The code contains no fixed post-flip delay. Its 12-second timer shows the manual fallback if playback never starts. The current branch keeps those playback conditions and adds measurements.

## Controlled Chromium trials

The official player endpoint returned a network proxy 403 from Cloud. The trials used the integrated page with synthetic motion and a mock player. Each trial waits for countdown zero before simulating a flip. Four independent tests inserted 3000 ms into one stage each. This validates the diagnostic method. It cannot assign a cause to a physical recording.

| Trial | Detected gate to iframe | Iframe to API initialization | Initialization to play request | Request to PLAYING | Total after gate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control | 0 | 4 | 3 | 0 | 7 |
| Delayed orientation event | 1 | 3 | 4 | 0 | 8 |
| API available late | 0 | 3005 | 1 | 0 | 3006 |
| Player ready late | 0 | 4 | 3001 | 0 | 3005 |
| Buffering | 0 | 6 | 2 | 3002 | 3010 |

Times are milliseconds. Rounded parts can differ from the rounded total. A delayed sensor event produced 3039 ms from simulated flip to observed result while showing just 8 ms after the gate. The page cannot observe physical movement before the sensor reports it.

## Interpretation and next experiment

1. Fresh player initialization is the first suspect because both initial play and resume pay it, and pickup is fast. Check initialization to play request. This includes the ready event and visibility check.
2. Media startup, buffering or provider delays after the play request can account for the same symptom. Check request to PLAYING and the buffering events. An ad or permission block needs separate interpretation.
3. Late iframe API availability can delay initialization. If the log shows API available before countdown zero, rule this out for that attempt.
4. Late sensor delivery or waiting to cross the face-down threshold is plausible if the post-gate time is short. Compare the log against an external recording with sound. PLAYING also precedes some speaker and Bluetooth output delays.

Enable timing with `youtube.html?diagnostics=1` or append `&diagnostics=1` to a test URL that already has a query. Compare three starts and resumes on the same song and origin. Open Playback diagnostics immediately after pickup for the latest attempt. Compare the largest interval with the other runs and record the audible delay separately. If initialization dominates, evaluate earlier player preparation in an isolated build while retaining the official visible player, hidden answers and silent face-up behavior. If the request-to-playing interval dominates, compare network, video and provider session first.

Run with MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium node --test tests/timing.test.cjs. See the [YouTube IFrame API event reference](https://developers.google.com/youtube/iframe_api_reference#Events).
