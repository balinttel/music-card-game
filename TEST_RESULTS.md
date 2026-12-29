# Myster test results

## Visual alignment verification

Checked 19 setup and library states and ten active-room states at five viewport sizes, for 145 combinations. The duration selector and target stepper share exact top and bottom positions at 320, 393, 768, 1024 and 1440 px. No page-level horizontal overflow was found in the final checks. The final library spot check at 320 px confirmed that the toolbar fits in one row. The print browser test verified that a 2 mm horizontal and −1 mm vertical setting moves the back by those distances relative to the front. All 69 app tests and six Worker tests passed. A signed-out 570 px playtest check matched the settings row from the report. [Visual audit](docs/ux/visual-audit.md)

## Duplex print alignment verification

The six version 13 PDFs had matching mirrored card borders within 0.2 mm across all 35 page pairs. The six version 14 PDFs have cut lines on the fronts and four printed registration marks mirrored within 0.3 mm across all pairs. All 395 QR samples still decoded from the rasterized fronts and matched their original URLs. Two focused app print tests and six Worker tests passed. The print tool and all six downloads matched the signed-out build. Physical duplex alignment is pending. [Classical PDFs](https://myster-playtest.balynth.chatgpt.site/classical-print.html)

## Classical print download verification

All 383 full-deck QR cards and 12 sample cards decoded from rasterized PDF fronts and matched their expected Spotify URLs. All six files were A4, with mirrored answers, 60 mm cards, and a 50 mm calibration guide. Spotify returned track metadata for one sample from each deck. Two app print regressions and all six Worker tests passed. The two public pages and all six download responses matched the tested files byte for byte without sign-in. Physical printing, phone scanning, and playback remain to be checked. [Playtest version 13 downloads](https://myster-playtest.balynth.chatgpt.site/classical-print.html)

## Room recovery and manual steals verification

All 36 focused app tests passed, seven targeted tests passed in the final run, and all six playtest Worker tests passed. Coverage included both accepted steal answers, seat recovery, late-player eligibility, and host actions on the dedicated music phone.

Seven signed-out playtest pages and scripts matched the app build. A live room with synthetic cards confirmed three starting steals, late admission, and seat recovery by the music phone. At the 30-second expiry, the room retained the song payload. Next player closed steals and revealed the round. Next song made the late player eligible. Actual audio and face-down behavior still need a physical phone check. [No-login playtest](https://myster-playtest.balynth.chatgpt.site/room.html)

## Christmas songs and bingo verification

All 65 app tests and five playtest worker tests passed. The final targeted browser checks covered Christmas card selection, hidden credits before reveal, the solo and group labels on the QR cards, and the featured artist on the printed back. CSV credit fields round-tripped, every built-in deck had classified Spotify cards, and signed-out HTTPS QR cards, Live deck and Print routes matched the published build. Provider checks used metadata. Real audio and physical print checks remain pending.

App `51dd920` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14). Sites revision `50a7396` is live as playtest version 11.

## Direct TV playback production contingency

App `b6d65ed` passed eight last-check tests covering invitation privacy, the separate music phone, automatic song selection without a song QR, face-down playback, pause and resume, Next song, two-phone QR cards, and the original player and countdown. Tests used simulated orientation and player events.

All six production worker tests passed. Nine signed-out assets matched [production](https://myster-phone-beta.balynth.chatgpt.site/) version 6, Sites source `f84ea1f`. A live room with a fixture deck verified that regular players cannot start the music clock, a music phone can join by code and approval, the first playback starts a full 30-second turn, and pickup and resumption preserve the deadline. The live smoke used API events and closed the fixture room. Audible playback, motion permission and speaker behavior still need physical confirmation.

## Beta 1.0 playtest verification

App revision `28a972d` in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14). Sites revision `2a609c7`, version 10, deployment `appgdep_6b2d04c3a6d48191affbb21e30f84f13`, is live on the [no-login playtest](https://myster-playtest.balynth.chatgpt.site/).

- All 62 app tests passed on `ba0ccd0`. After the startup changes, targeted browser checks covered two-phone QR cards, TV invitations and the separate music role, the drawer, offline navigation, library and PIN behavior, and the prepared player. The player fixture's readiness is now deterministic, and both player tests passed on the updated build. All five SQLite-backed Sites worker tests passed.
- Fifteen signed-out HTTPS assets matched the deployed app revision byte for byte. The live worker passed private admission, music-role approval, goal 17, cue privacy, scan validation, and an idempotent grace deadline. Browser tests simulated motion and YouTube events. Target arrows were checked at 320, 393 and 1280 pixels.
- The library checks covered basic-deck browsing, persistent list mode and keyboard ordering, local customization and original restoration, hide and restore, and the edit PIN. Chromium produced a two-page A4 PDF with 60 × 60 mm cards and a 50 mm guide. All three sample QRs decoded from the rasterized front, and answer columns matched the rear sheet's mirrored placement.

Lighthouse 13.9.1 ran the mobile and desktop presets against the version 10 app revision. Accessibility, best practices and SEO scored 100 on all 16 runs. Agentic browsing scored 100 except for Deck library on desktop, which scored 99.

| Route | Mobile performance | Desktop performance |
| --- | ---: | ---: |
| Home | 100 | 100 |
| TV setup | 100 | 100 |
| Join | 100 | 100 |
| QR cards | 98 | 100 |
| Live deck | 100 | 100 |
| Deck library | 89 | 100 |
| Print | 94 | 100 |
| Scan to play | 100 | 100 |

Physical checks still needed on Xiaomi and TV include camera permissions and decode, audible timing, pickup and bookmark resume, and QRSong background playback. Printing still needs a ruler check on the owner's card edition and a long-edge duplex run on the owner's printer.


## Scan & play

- Room tests cover designated-phone authorization, rejection of a wrong or repeated QR, a three-second grace period that runs on the server, and a host-only timer restart.
- Chromium tests exercise late music phone assignment, camera decoding and stopping the simulated camera after a match. The real QRSong handoff and Spotify playback on Xiaomi remain unverified.

## Round timing changes

- Regression coverage checks that the active player can replace a saved spot before the deadline, including after tips, and a placement sent after the turn closes is rejected.
- A partial steal remains pending after five simulated minutes. Only the host can end the steal period manually. The earliest eligible partial answer still wins if nobody submits a complete answer.
- Chromium room and practice checks exercise changing placement, all six turn lengths in setup, and practice with a 90-second turn. The Xiaomi touch and TV viewing checks remain open.

## Touch and layout refinement

- A simulated TV and three guest browsers completed a round sequence with a touch drag, Lock in, on-turn tips, a quiet tip, a year-wheel selection, an overtime steal and a host override. The test checks that neither placement arrow is rendered.
- Captured the phone timeline, guest steal sheet, TV turn and reveal, and scanner image fallback in desktop Chromium. The scanner action now has visible text on the light button.
- GitHub's Chromium regression passed after the PIN menu was restored to locked libraries. Mobile and desktop room and join entry scored 100 in all five Lighthouse categories. The library header reserves space for playback controls so saved counts can appear without moving the song list.
- Physical Android drag, keyboard layout, long timeline and TV distance checks remain open. The draft branch has no new public release.


## UI and UX review implementation · PR #14

- A full local application run passed 56 tests after the initial implementation. The focused playback, scanner and party run passed 27 tests. A follow-up exposed duplicate heading text from the live-region announcement in a strict browser locator. Room announcements now describe transitions in distinct language.
- The final check found the illustrated library needed the deck description module offline. The service worker now caches it. The offline navigation, QR and print regression passed in isolation after the fix.
- A simulated TV and three guest browsers completed admission, touch placement, quiet tips, overtime, a disputed steal, host override and final scoring. In a separate synthetic test at 1280 × 720, the active row with nine cards ended at y=596. Paging the other timelines preserved the active player.
- The review captured 56 UI states and ran 23 axe checks without violations. This covers sampled states. Physical Xiaomi, TV distance and remote-control checks are pending.
- Lighthouse found that a sticky setup button obscured part of the privacy selector on mobile. Removing the overlap restored 100 accessibility. Deferring the catalogue until the deck step brought mobile and desktop room entry to 100 in all categories. The idle recheck reported 99 mobile performance for the library, QR deck and print preview. The corresponding desktop runs reached 100 in all categories. These measurements cover initial loads.

## PR #13 · party release at `af5ac66`

- 55/55 baseline and 56/56 final tests passed with `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test`. Default Chrome was absent on the runner. The added Chromium check intercepts the Pages entry URLs and confirms Host, Join and Solo practice route to the hosted origin without forwarding private fragments.
- Hosted checkout `312a1c3` passed 5/5 Worker tests. Public `assets/room.mjs` matched the source byte for byte. No Worker deployment in this merge.
- These checks use simulated devices and mocked playback. Previous Lighthouse results cover initial loads only. Physical Android gestures, real TV readability, streaming time and video intros still require observation.

## Classical catalogue and deck workflow at `c7c6b71`

- Passed 47 targeted Chromium app regressions and five Worker tests. The new flows cover mixed selection across Back and Continue, classical counts, and track deletion cancellation and confirmation.
- Public deployment `appgdep_6b2b6d340f408191b31138734e466512` verified by matching file bytes after edge propagation and by running signed-out room requests. The catalogue contains 20 decks and 1,627 card entries.
- Six Lighthouse 13.9.1 runs scored 100 across all categories. They cover the initial room, library and QR deck pages with mobile and desktop presets. The audit excludes active play and third-party playback.
- Exact Spotify-ID lookup completed for all 1,308 distinct tracks. A second Wikidata pass checked title and artist for tracks without exact-ID candidates, followed by an audio metadata check for the strongest matches. Added 19 audio links to 20 card entries. Left 241 candidate tracks for review and 1,048 without a match. No playback timestamps or intro verdicts were inferred from video titles.

## Public party beta at app revision `13c1efc`

- Local Chromium app tests passed 55 of 55. The compiled Sites Worker passed all five SQLite-backed tests.
- Signed-out production checks on Sites commit `a739d93` and deployment `appgdep_6b2b586cfe148191945511d838b63821` verified the app file bytes, 15 decks and 1,244 cards. Live tests covered Strict approval, Private invitations, isolation between rooms, approval expiry on game start, designated music controls, a 30-second round, placement, a correct tip, reveal and practice. These checks used HTTP clients and closed their rooms.
- Lighthouse 13.9.1 and Chromium 156 scored 100 in all five categories for mobile and desktop on 10 initial pages. The first mobile QR deck and Sound check runs scored 97 and 99 in performance. Moving QR generation into a worker brought both to 100. The final set combines reruns of QR deck, Sound check, host and join with the full sweep's six unchanged entry pages. Actual streaming and in-game performance were outside the audits.
- Physical-device evidence from the owner. Earlier QRSong sample links played, including audio in a background Spotify Web Player PC tab. On December 22, the owner also reported that an ordinary Spotify track played through QRSong in that setup. The route used to start the ordinary track was unspecified. Physical multiplayer and automatic return from QRSong to Myster remain unverified.

## Owner-only Sites test deployment `aea5cce`

- Deployment `appgdep_6b2abda4babc8191b05e4f9fc4f5f4e0` succeeded at [Myster Phone Beta](https://myster-phone-beta.balynth.chatgpt.site/). The connected Sites account is the only user on its access policy.
- Verified HTTP 200 and file hashes through authorized service access for home, TV, guest, library, YouTube, scanner and the catalog. The room endpoint returned its own identity check. Service access does not authenticate as the user.
- Four tests against the packaged Worker with SQLite backing passed, including distinct rooms, Strict acceptance, Spotify cue, a 30-second turn, and competing requests. Hosted signed-in room creation and physical device testing remain pending.

## Cloud phone preview at `77e9ed2`

- All 51 tests passed with headless Chromium and `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test`. The new case verifies the preview hostname and browser origin, invite origin, streamed request bodies, old entry link redirects, and Strict approval.
- The deployed app returned HTTP 200 on loopback and both Cloud interfaces for home, host, join, both playback pages, scan, deck library and the base catalog. The deployed room backend accepted two simulated Strict guests, returned a Spotify cue and ran a 30-second round. The HTTPS edge returned its expected owner sign-in screen before authentication. An Android phone with the owner session still needs testing.
- Registered the foreground Node host in the Cloud preview launcher so it can start again when the environment wakes. Live Pages and PR #13 are separate from this deployment.

## Base decks and multi-deck setup at `836fffb`

- All 50 tests passed using headless Chromium. Tests cover shared Spotify IDs across fields, potential covers and alternate versions, complete year coverage, 15 valid decks, mobile base deck selection, combined QR progress across reload and a four-song TV room drawn from two overlapping decks.
- Preserved repeated entries in a single deck when the user explicitly kept them during import. A mix excludes exact repeats. The TV room still uses the selected tracks' Spotify or QRSong QR payloads.
- Verified the 55-file Wi-Fi ZIP against the checkout and the catalog archive's 15 CSV files against the backup. Spotify returned public metadata for all 44 sampled tracks across the 15 packs. This checks that sampled track pages resolve. Physical Android, QRSong streaming and release date review across the full catalog are pending.

- Lighthouse 13.9.1 on local Chromium 156 scored 100 in all five categories on every initial app page with both mobile and desktop presets. Reports cover 18 fresh runs and exclude active gameplay and streams.

## Private room admission at `356244e` on `feature/party-rooms`

- `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` passed 47/47. The browser flow decoded the real TV invitation QR, joined from one invited phone and used host approval and reload for two others. API and server checks covered cross-room credentials, Strict and Friends, denial, rotation, expiry, locking, rate limits and HTTPS proxy headers.
- Verified all 51 files in the Wi-Fi archive. The extracted build hosted two simultaneous rooms through a local, certificate-verified HTTPS proxy. It preserved separate player lists and 30- and 60-second clocks. This was loopback testing. Home Wi-Fi, Android and television hardware remain unverified.
- Lighthouse 13.9.1 and Chromium 156 scored 100 in all five categories on all 18 fresh initial page loads. The nine routes were each tested with mobile and desktop presets. Audits do not measure active gameplay or playback.

## Private spelling and review build `cc6a379` on `feature/party-rooms`

- `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` passed 44/44. Tests cover normalized text, letter swaps and other edits, short names, digits, exact years, tips, quiet guesses, reassignment, undo, stale actions, all three spending rules and earlier card protection.
- All 50 files in the download matched the checkout. A second run from the extracted server and client files passed the simulated TV and three-guest Chromium test, including Strict mode, a rejected title, award, undo, re-award and confirmation before final scoring. No physical TV or Xiaomi test yet.
- Repeated Lighthouse 13.9.1 on room and join with the mobile and desktop presets. All four initial loads scored 100 in each of the five categories. The combined report retains the previous measurements for the seven unchanged pages. These audits exclude in-game interactions.

## Private LAN build `5f10aed` on `feature/party-rooms`

- Baseline from PR #13 passed 26/26. Final `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` passed 40/40. A TV and three isolated guest contexts used a local host, an imported deck, decoded Spotify QR pixels, simulated deadlines, a placement, a separate tip, a quiet answer, a steal and a final reveal. Other cases cover entry permissions, expiry, replay, timing races, exact year rules, the hidden scoreboard, equal years, spending choices and preservation of previous cards.
- The unpacked archive started on port 3234 through the shell launcher. Three HTTP clients on the local non-loopback address ran two rounds including a real 30-second deadline, a winning overtime tip and room closure. Chromium on localhost completed room flow checks. The Cloud Chromium proxy returned 503 for the network IP, so these results do not verify a second physical device. Windows launcher, native TV browser, Android audio and real QRSong scanning remain unconfirmed.
- Lighthouse 13.9.1, headless Chromium 156, local loopback. Both standard simulated mobile and desktop presets scored 100 each for performance, accessibility, best practices, SEO and agentic browsing on index, manage, youtube, deck, scan, scan-image, print, room and join. Audits cover initial page loads with default data. They exclude prototypes, active rounds, actual streams and real Wi-Fi. See README for reproduction.
- Initial mobile scores included 90 SEO on the original seven pages, 96 performance on manage, 97 on scan and 96 best practices on YouTube. A loaded run gave 99 performance on manage and 92 on print. Reserved layout space, descriptions, on-demand resource loading and off-thread print QR generation addressed those findings. Check timing on a phone since direct YouTube entry now requests its API at play intent, while scans and restored rounds start loading immediately.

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

## Library and catalogue follow-up, playtest 17

Site source `51229e5` on [the no-login playtest](https://myster-playtest.balynth.chatgpt.site/manage.html). All six worker tests passed. Verified deployed HTML, CSS, modules, catalogue and service worker against local bytes. Compared the catalogue with main 59c2209 and the supplied CSV. Only 877 missing ID fields changed, drawn from 705 distinct matched videos.

The three targeted catalogue, mobile import and library geometry tests passed. The practice test originally waited for 112 QRSong cards while the newly linked Hungarian deck showed YouTube. The corrected test passed with 98 YouTube cards, then 112 QRSong cards and saved mode after reload. The five-width library and room picker recheck had no viewport overflow, clipped controls or script errors. No physical device or provider playback claims.

## Beta print, room and catalogue checks

Playtest source `c102f96` contains the release audit fixes and second CSV import. All 407 QR codes in the seven downloadable classical PDFs decoded to their expected URLs at 144 DPI. Registration marks on 36 mirrored A4 sheet pairs aligned within 0.273 mm. Cut lines appeared on the QR faces. These measurements describe the PDFs.

Browser checks covered 155 page and dialog views and 65 simulated room views. The signed-out playtest accepted a rasterized test code and waited for the face-down gate. The live room smoke test confirmed admission, late joining, seat recovery, three starting steals and manual closure of the steal window. Simulated screen lock suspended the YouTube player and shared timer, then a fresh face-down event restored the saved position.

Lighthouse checked 11 routes on mobile and desktop. After raising the Bingo checkbox hit target, all accessibility, best practices, SEO and agentic browsing scores reached 100. Performance ranged from 99 to 100. These runs preceded the second CSV import. The first regression pass after that import exposed two Christmas assertions tied to the old 10-link count. The tests now expect the expanded 29-link coverage. The updated Site worker passed all six checks.

On playtest v19, 22 signed-out live resources matched the build, including all seven PDFs. A rasterized code from the refreshed YouTube PDF routed to the expected video and waited for face down. In the 71-test catalogue run, 70 passed on the first attempt. The remaining assertion inspected hidden diagnostic elements before catalogue startup completed. After moving that assertion after the startup signal, both player tests passed on rerun.

## Round pause, placement and steal flow

The round-flow checks cover placement and tips at zero, protected face-down placement, direct reveal, sequential steal claims, race submission order and ticket costs, track end and confirmed skip. Chromium simulates YouTube player events to check that the music phone pauses at zero and resumes from its bookmark after Continue. The existing TV and player-browser regression now exercises the paused round and checks the player's revealed timeline. Physical playback remains a device check.

Steal review coverage includes the 45-second and eight-win defaults, explicit pass before sequential steals, full match approval and decline, partial review with manual placement, protection of correct placements, and ticket spending on approval. The TV and player browser regression exercises the partial review and placement through the final score.

## TV round score and control follow-up

The scoring regressions cover card-only correct placement, a turn-taking steal with all three answers rescuing a wrongly placed card, a protected placement paying the successful stealer one credit only, and Competition keeping the card unclaimed under its default rule. Reveal still protects the active player's timeline while manual approval is pending. The TV capture checks measured the action bar at 393, 768, 1280 and 1920 CSS pixels. At TV widths the action buttons align on one row above the timeline. The recorded views include paused and open steal states, skip confirmation, full and partial reviews, a protected placement and Competition.

## Move or copy a track

Chromium verifies that copying keeps the full track in both decks, moving updates the source and destination together, and Basic deck changes are saved as local customizations. The test also covers duplicate destinations, unsaved edits, hidden decks and PIN-locked track controls.

## Opening deal and Basic deck visibility

New rooms deal distinct opening cards and reserve the rest for play. Tests verify exclusion of 1950, 2026 and the earliest playable year in the selection, a fresh replay deal, a late seat and a clear error for undersized decks. The TV and three-phone browser regression also checks all three opening timelines. The deck editor regression verifies that a Basic deck edited by a track move remains in Basic decks and stays out of My decks in the navigation drawer.
