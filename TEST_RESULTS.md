# Myster test results

## Deck protection and video matching at `17ba98a` in [PR #13](https://github.com/balinttel/music-card-game/pull/13)

- All 26 tests passed locally with `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test`. Cases include exact and conflicting pairings, manual choices, unchanged Spotify links and existing videos, partial results on HTTP 429, PIN setup and removal, a wrong PIN, another tab, reload, QR editor entry, a simulated five-minute idle period and locked deck switching. Player and motion checks are simulated.
- Live Chromium lookup used the 21 example cards with videos stripped and local matching disabled. One run timed out. On retry four Wikidata requests succeeded. Five tracks preselected their expected video, 15 included it among the review choices and Uptown Funk had no match. This checks video IDs only. Availability and accuracy on other playlists remain open. A separate local lookup saved all three selected examples.
- Checked the library dialogs at 393 × 851 in Chromium. Files served on port 3000 under `/library/` matched the workspace build. The external HTTPS preview returned HTTP 401 without authentication. A signed-in Xiaomi test is pending.

YouTube round design at `efbede9` in [PR #13](https://github.com/balinttel/music-card-game/pull/13) passed all 21 local tests. Chromium with simulated motion and a fake YouTube player covered normal and diagnostic sessions, a square reveal, advancing to another song and a Spotify-only deck. Checked layouts at 320, 393, 681, 801, 950 and 1280 CSS pixels. The smallest embedded viewport measured 284 × 200. Real phone playback remains unverified for this change. An independent local check resolved all 21 known Spotify URLs against the starter deck and rejected conflicting mappings. It did not discover any new pairings.

Home actions at `b8023c7` in [PR #13](https://github.com/balinttel/music-card-game/pull/13) passed all 20 local tests. The home cards fit at 320, 393, 559, 681, 801, 1024 and 1280 CSS pixels. Chromium touch emulation opened each destination from its icon. All three explanations stayed visible offline. Android hardware remains untested for this change.

## Direct playlist import at `7822857` in [PR #13](https://github.com/balinttel/music-card-game/pull/13)

All 20 local checks passed. Fixtures covered link validation, share parameter removal, omitted songs, duplicate controls, original year selection, rate limiting, cancellation and file fallback. The static preview on port 3000 matched the committed app files. In a separate Chromium test with live QRSong responses, `/library/manage.html?import=spotify` loaded [Guess the year](https://open.spotify.com/playlist/5hAC4oIL7LG6TVgaUBVpKs) with 23 of 23 entries, including 12 duplicate candidates. The saved deck contained 23 QRSong sources and zero YouTube IDs. The first QR decoded to Spotify track `10H17JhicnxEQgCTRaYFCQ`. Android import and actual playback of this deck remain unverified.

## Deck library at `defc826` in [PR #13](https://github.com/balinttel/music-card-game/pull/13)

All 17 local Chromium checks passed. Synthetic fixtures covered a 150-track Exportify CSV, a repeat import with all 150 duplicates flagged, Spotify playlist JSON selection, a skipped unsupported row, matching and entering years, QRSong routing, tab-separated data, atomic saves, backup restore and offline navigation via query links. Browser simulations covered camera input and YouTube playback. Checked seven pages at 320, 393, 820 and 1280 px without horizontal page overflow. The temporary server on port 3000 served matching files under `/library/`. The external endpoint requires authentication. Real Android export files, file picker and playback of imported tracks remain unverified.

## Beta evidence

| Check | Result |
| --- | --- |
| Standard playback on Android | Recorded post-countdown first flip at 11,832 ms and PLAYING at 14,679 ms, a 2,847 ms interval. Player initialization to ready took about 1,016 ms. Ready to PLAYING took 1,818 ms. |
| Standard resume on Android | Recorded about 1,202 ms from gate to PLAYING. Displayed timing reported 520 ms from initialization to play request and 672 ms from request to PLAYING. The stop event followed pickup detection by 1 ms. |
| PR #9 first phone trial | The owner reported quicker first play and similarly long resume. No new numeric result was supplied. |
| Standard beta comparison on Android | The later trace measured 3,467 ms from the first face-down gate to PLAYING and 1,390 ms on resume. No early preparation events were recorded. |
| Early preparation on Android | In the beta preview with `?prepare=1`, first play reached PLAYING in 1,182 ms. Two resumes reached PLAYING in 772 ms and 742 ms. The empty player was ready 1,099 ms and about 702 ms before the resume gates. Pickup stop was logged within 1 ms on all three pickups. |
| Follow-up Android preload trace on the countdown beta | First play took 2,662 ms after the gate. Resumes took 885 ms and 819 ms. The shorter pickup-to-flip interval was 766 ms, with the empty player ready 35 ms before the gate. Both resumes used preparation. |
| Beta Chromium suite | 12 of 12 passed locally for the app at `5f35c94`. All seven beta routes loaded in Chromium at 393 px without page errors or horizontal overflow. Coverage includes legacy deck migration, named decks, backup round-trip, selected printing, exact QR linking and the standard and early playback paths. Camera and playback use simulated inputs. |
| Beta catalog | 21 Spotify catalog tracks matched by song and artist, with corresponding YouTube IDs. Spotify returned playable catalog results. Per-track Android scanning, Spotify playback and YouTube embedding still need spot checks. |
| Beta scan and QRSong | Browser fixtures verify QR decoding and routing. The owner confirmed that the QRSong playback test worked. Check the direct Spotify sample and lock screen separately. |
| Beta print and PWA | Headless Chromium verifies mirrored card order and cached navigation. Printer alignment, Android PWA install and actual camera permission remain pending. |

YouTube's PLAYING event and the speaker's first audible sound can occur at different times. The recorded trace excludes the three-second countdown. See [playback diagnosis](PLAYBACK_DIAGNOSIS.md) for controlled delay tests and [handoff](HANDOFF.md) for the next physical checks.

In the prepared run, the second resume spent 3 ms from the gate to the play request and 739 ms from the request to PLAYING. The two tested pauses lasted about 1.8 and 1.5 seconds. This trace does not verify sound onset, bookmark accuracy, lock recovery or the fallback on a faster flip.

## Flip-to-play follow-up

The flip-to-play preview at `b8e281e` removes the three-second timer. All 12 browser regressions passed locally and in CI. Those checks used simulated orientation and a mock YouTube API.

The owner’s first phone trace on that preview showed the manual round armed 7 ms after the start request. The player was ready 1,097 ms before the first face-down gate. Myster requested playback 6 ms after the gate, and YouTube reported PLAYING 1,443 ms later, for 1,449 ms total from the gate. Pickup and player stop shared the same logged millisecond. The replacement player was ready about 720 ms after pickup. This trace ends before a second flip, so it does not measure resume or audible onset.

The browser decoded the first QRSong test card as `https://api.qrsong.io/qr2/19005/1771`. That URL responded with QRSong's onboarding page in a normal browser. The owner confirmed the QRSong test worked and requested Spotify for background playback. QRSong mode filters direct YouTube and unsupported QR links in the virtual deck and print preview.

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
