# Myster bugs and rejected experiments

## Current issue list

The [visual audit](docs/ux/visual-audit.md) links to the five open tickets for physical TV and phone checks, Android lock recovery, Xiaomi QRSong, catalogue matches, and printer registration. The older entries below record their original observations and previous attempts.

## Scanner and deck selection

The QR reader previously navigated to Live Deck after a recognized card, leaving no clear path back to the reader. Camera and image scans now play one card in the reader and return to the same input. The camera ignores the just-played card until it leaves view. QR Cards, Live Deck and Print Cards show every selected deck and apply changes through one confirmation button.

## Beta 1.0 verification gaps

- The submitted YouTube candidates await independent metadata and embed checks. The provider metadata endpoint returned a proxy 403. The private reconciliation report retains conflicts and missing entries.
- Signed-out HTTP and simulated phone checks cover invitation forwarding, QR admission, the music role and synchronized timing. External-camera behavior, motion, audible timing and QRSong on Xiaomi require a physical test.
- The A4 PDF uses 60 mm cards and a 50 mm guide. The owner's card size and physical long-edge printer alignment are unverified.


## Scan & play app handoff

The Xiaomi reported an armed TV timer but a return to Join room with no playback. The automatic Android link opened a separate tab, where the room's session was unavailable. The scanner now keeps the room open and offers a same-tab Open QRSong link after the QR is accepted. A rejected Android intent returns to that joined tab and shows the direct QRSong scanner fallback. Actual playback from an ordinary Spotify link still requires a Xiaomi check.

## Fixed in the second UI pass

- The camera fallback inherited white text on a white button. The Scan an image action now uses dark text.
- The library action menu initially inherited a rule that hid it while edits were locked. The settings trigger stays accessible for PIN unlock and backup, with cross-tab and idle-lock coverage.
- Sticky submit controls could cover the year input or wheel. The active player's fields stay inline and the wheel opens in its own dialog.


PR #9 at `6cc7de7` showed a detached miniature cover and retained cold resume. PR #10 at `6077e1a` puts the countdown and official player in one square and prepares the empty player on pickup. Beta Android traces show prepared resume in 742–772 ms. A flip before the empty player becomes ready can still fall back to standard startup. That case remains untested on Android.

| Scope | Observation | Follow-up |
| --- | --- | --- |
| Base deck visibility | The owner reported missing packs. The deployed catalog matched the source, but TV required expanding the secondary picker and fetching separately. Both TV and QR deck now load packs on entry. | Verify the actual device displays all 20 packs in the current release. The original device failure was not reproduced. |
| Android music links | Two provider cards played, with a top media notification on the first test. The owner also heard an ordinary track in the background PC Web Player through QRSong. | An automatic return was observed once. QRSong confirms this is unsupported. Keep the QR fallback and manual timer. Keep the playback display out of view if it reveals the answer. |
| Private LAN room at `5f10aed` | The Cloud browser proxy returned 503 for a non-loopback IP. Direct HTTP worked, and browser tests passed on loopback. | Test real devices on the same trusted Wi-Fi. Avoid VPNs and guest isolation. The host uses local HTTP and volatile storage. |
| Room lifecycle | A closed guest tab may lose its seat. Server restart or four-hour expiration clears the game. | Keep room tabs open during play. Verify recovery by reloading in the same tab. |
| Lighthouse variance | Library and print performance dropped under concurrent test load. New tests check deferred CSV handling and offline print QR generation. | Repeat on an idle machine and verify a large deck before publishing. |
| PR #13 `17ba98a` online matching | A live lookup timed out once. A retry missed Uptown Funk and two songs had more than one choice. Video IDs alone cannot confirm playback. | Save partial results, review the recording and paste a link for missing songs. Retest with a Hungarian playlist. |
| PR #13 `17ba98a` local edit PIN | The PIN only guards edits through this build in the current browser. Older builds, direct storage changes and clearing site data can bypass it. | Keep backups. Account-based permissions would require server-side enforcement if shared storage is introduced. |
| Playlist links | QRSong’s website preview can omit tracks, restrict editorial playlists or change its response. The default QRSong preview returned 14 of 23 on the example. | Request all versions and review the returned count. This returned 23 of 23. Use file import if the preview is incomplete or unavailable. |
| Live main | The owner says resume works satisfactorily. Screen lock can stop playback and reset the round. | Preserve the satisfactory resume. Investigate restoring the round and bookmark after lock and unlock. |
| Integrated standard YouTube | Device trace measured 2,847 ms from detected first flip to PLAYING and about 1,202 ms on resume. This is post-countdown. | Compare with early preparation. YouTube buffering and actual audible output are separate measurements. |
| Temporary preview | The owner reported 503s and repeated sign-in. | Track expiry and authentication separately from app behavior. Stable sign-in-free hosting is a deployment decision. |
| Live main | Start latency after the face-down flip can be noticeable. Earlier timings varied by revision. | Instrument sensor detection, player initialization, ready and playing events before tuning. |
| PR #2 preview | Resume took about 3.5 seconds and stuttered. No improvement in lock recovery or noticeable benefit from the wake-lock change was reported. | Closed without merging. Keep the branch for reference and avoid rerunning the same patch as a proposed fix. |
| Earlier motion prototypes | Some builds started while face up or kept playing after pickup. | Retest both directions and zero while face up for every playback change. |
| QRSong flow | A tested QR led to the QRSong card-maker page. Spotify playback can expose the playing card when Android locks. | Verify the exact working QR payload and test screen-awake behavior on the playback phone. |

[PR #2](https://github.com/balinttel/music-card-game/pull/2) added a persistent bookmark sampled every second with a 30-minute expiry, a screen wake lock, and a 140 ms pickup debounce. It still recreated the YouTube iframe on resume. The device test did not establish which change caused the regression. Use timed observations from the same device and deploy origin before attributing delays.

## Deck library alignment and provider counts

The previous viewport check missed severely squeezed artwork and the lone personal deck expanding across the grid. Both fit within the screen. The grid used auto-fit and inherited a flex button layout. Shared column tracks, square covers and an explicit action row fix the default library. The regression test compares every card at six widths. Earlier CSV reconciliation generated a report without writing compatible IDs. See DECK_CATALOG.md for applied and pending coverage.
