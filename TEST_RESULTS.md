# Myster test results

## Physical device reports

| Build or flow | Report |
| --- | --- |
| Live GitHub Pages countdown baseline | Manual countdown, face-down gating, pickup stop and resume worked. The owner confirmed satisfactory resume. Screen lock recovery remains unresolved. |
| PR #2 temporary preview | The owner reported roughly 3.5 seconds to resume with stutter and no improvement from the proposed lock-recovery changes. These observations apply to PR #2. |
| YouTube embed account check | Two initial ads appeared while signed into a non-Premium account. After switching to the Premium account, playback was ad-free in the user's test. Third-party cookies were enabled. |
| QRSong and Spotify exploration | Spotify played smoothly. The top Android player did not spoil the song in the tested interaction. Screen lock exposed the playing card. A YouTube Music link opened the external app and required switching back. One QR opened the custom-card creation page. Exact working payloads still need confirmation. |

Device is a Xiaomi 17T Pro with Chrome on Android. Exact browser and OS versions are unavailable. Prior latency reports without a pinned revision are directional only.

## Automated results from prior work

Prior headless Chromium testing used simulated motion and YouTube events. PR #1 reported five passing checks covering manual start face up, silence at zero, face-down start, pickup stop and resume at the bookmark. PR #2 also passed its simulation before the phone reported a regression. These simulations cover application logic. Real sensors, actual audible latency, platform media controls, account behavior and lock transitions require the phone.

The regression suite is `tests/countdown.test.cjs`. On Linux with Chromium available at this path, run `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium node --test tests/countdown.test.cjs`. The documentation PR records previous results. It does not add a new playback run.

## First PWA checkpoint

Chromium passed the unchanged countdown suite against the baseline. The live countdown page matched the repository file byte for byte. The QR deck test covers answer concealment, reveal, reload, completion and shuffle. The provider sample QR URLs decoded from its published PDF and returned its onboarding page over HTTPS. Xiaomi playback and lock screen behavior are pending.

The integrated YouTube page passed the same mock-player and motion regression as the unchanged baseline. It also emitted the expected diagnostic events. Time to audible playback, ads, account behavior and real screen-lock recovery remain phone checks.

## Morning feature branch

Five Chromium tests passed with `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test`. They cover the unchanged and integrated YouTube pages with mocked player and motion events, QR deck progress and reveal, generated QR decoding from an image, atomic CSV import and CSV export, service-worker offline navigation, and mirrored print columns. The print test verifies DOM layout order. Phone camera, streaming and actual printer alignment remain open.
