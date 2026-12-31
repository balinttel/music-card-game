# Myster beta handoff

## QR scanner and deck selection

[Playtest v22](https://myster-playtest.balynth.chatgpt.site/deck.html) puts Basic decks before My decks in the shared chooser and Move or copy. Site source `2671ed5` passed six Worker checks. [PR #23](https://github.com/balinttel/music-card-game/pull/23) merged at `ffc6a5b` after 17 targeted checks. The full GitHub regression suite also passed.

[Playtest v21](https://myster-playtest.balynth.chatgpt.site/deck.html) uses Site source `345249d`. QR Cards, Live Deck and Print list every included deck. The chooser applies its checked tiles with **Use selected decks**.

The reader stays on its camera or image route and runs one scanned video. **Scan next card**, Cancel and the playback-ended event return to the same reader. The camera waits for the previous code to leave view before reading it again. The player is framed only on the same origin. All 92 app regressions and six playtest Worker tests passed. Device checks remain for motion permission and consecutive real camera scans.

## Shuffled deck pools

[Production v10](https://myster-phone-beta.balynth.chatgpt.site/) runs Site source `644c77c` and deployment `appgdep_6b368ba0ca5c8191bc6b9077a65a8235`. [PR #22](https://github.com/balinttel/music-card-game/pull/22) merged at `c4e6fd1`. Choose multiple decks and apply them with **Done**. Live Deck, QR Cards, TV rooms and practice shuffle the combined eligible recordings without replacement. Print uses the same deduplicated pool. A browser reload preserves an in-progress queue.

All 92 regression checks and eight production Worker tests passed. Production accepted 451 unique recordings for each music provider after removing ten duplicates. Shared library revision 31 and all eight saved decks matched the snapshot taken before deployment. The existing edit PIN still worked. Physical playback and card scanning remain unverified.

## A~E and Magyar mulatós

Shared library revision 31 adds nine party staples to Magyar mulatós, including “Nika se perimeno,” “Reptér,” and Groovehouse’s “Hajnal.” The existing “Csók Csók Puszi” stays in the deck. The updated deck has 42 QRSong recordings and seven YouTube links.

The [production Deck Library](https://myster-phone-beta.balynth.chatgpt.site/manage.html) serves both new personal decks from shared library revision 30 on Site build `dca469e`. A~E has 124 unique Spotify recordings in playlist order, with 34 previously matched YouTube links. Magyar mulatós has 33 Spotify recordings, including five featuring Kis Grófo. “No Roxa Áj” is excluded. Use QRSong for the full selections. The shared save preserved all existing decks and was verified by independent readback.

## Shared Punk and Hungarian deck refresh

The [production Deck Library](https://myster-phone-beta.balynth.chatgpt.site/manage.html) serves the refreshed decks from shared library revision 29 on the existing Site build `dca469e`. The update replaced only the two edited deck records, with a backup of revision 28. A separate production request confirmed the saved revision. See [production deck coverage](DECK_CATALOG.md#production-genre-deck-refresh) for counts and remaining provider checks. Mr. Klaus still needs a recording link or an exact track title.

## Opening cards and deck organization

New rooms draw a different starting recording for each player from the selected tracks. The deal excludes 1950, 2026 and the earliest playable year in the selection. Dealt cards are removed from the round queue. New seats need an eligible unplayed card and a future song. Replays deal again. Move or copy is available in the track editor. Basic deck edits stay under Basic decks and out of My decks in the side menu. The ChatGPT Site and GitHub Pages store browser libraries separately. Use Library settings → Library backup on the site and browser where the edits were made to keep a separate copy. Draft PR #21 remains the review checkpoint.


## Placement and steal rewards

Correct placement awards the card in its saved slot without awarding a steal credit. A separately correct on-turn guess still uses the configured tip rule. In turn-taking mode, a matching artist, title and year can win the card and a steal credit when a submitted placement was wrong. An earlier credit-only match does not outrank that answer. A correctly placed card stays with its player. Competition defaults to credit only, and manual partial placement remains an explicit decision for an unclaimed card. The TV uses an action bar above the timeline with Reveal and Skip grouped separately. Draft PR #21 is the review checkpoint.


## Room defaults and steal review

New rooms default to 45 seconds, eight wins, relaxed spelling and artist plus title or exact year for the active player's tip and for steals. Challengers wait for the active player to pass. Competition is available in Steal settings. A winning steal spends a ticket and the default card rule keeps the current card out of automatic steal awards. Full matches are approved automatically when Skip manual approval is checked. Partial matches always go to the host or music phone for a decision, with an explicit placement option for an unclaimed card only. Draft PR #21 remains the review checkpoint before production.


## Round flow follow-up

New party rooms pause at zero and keep the active player's placement and tip available. Continue opens the selected steal mode. Reveal closes steals and settles the grey pending card in the player's timeline. The host and music phone use matching controls and confirm before skipping. Older rooms and standalone playback keep their existing workflow. Review the button screenshots before updating the production Site and GitHub Pages.


## Beta release checks and second catalogue pass

[Draft PR #20](https://github.com/balinttel/music-card-game/pull/20) adds the remaining playtest UI fixes, the classical YouTube print test, and 373 further video IDs from the second CSV. The [playtest](https://myster-playtest.balynth.chatgpt.site/) is the phone testing target. See [test results](TEST_RESULTS.md) and [catalogue coverage](DECK_CATALOG.md). Remaining checks are physical duplex alignment and scanning, Android playback and interruptions, TV display and focus, and the 231 outstanding catalogue entries. Production release requires approval.


## Deck library follow-up

[Playtest version 17](https://myster-playtest.balynth.chatgpt.site/manage.html), Site source `51229e5`, branch `fix/deck-library` based on main `59c2209`. Basic and personal decks share card dimensions, cover sizes and aligned actions. Small badges report link coverage. The [catalogue](DECK_CATALOG.md) includes 705 additional supplied YouTube IDs. Keep #18 open for unresolved recordings and provider checks. Physical phone and TV testing remains open. Production unchanged by this follow-up.

## Visual alignment audit

The [room settings](https://myster-playtest.balynth.chatgpt.site/room.html), [library](https://myster-playtest.balynth.chatgpt.site/manage.html) and [print tool](https://myster-playtest.balynth.chatgpt.site/print.html) use playtest version 16, source `889422f`. Turn length and First to … wins align on one row, join actions stay with their form, and the Print tool can offset the answer side for a particular printer. The [visual audit](docs/ux/visual-audit.md) lists the cases and five open device and catalogue checks. Code is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14).

## Duplex print alignment

The [one-sheet QR test](https://myster-playtest.balynth.chatgpt.site/decks/classical-scan-test.pdf) and all five classical downloads have four registration marks on both sides and cut lines on the QR side. Playtest version 14 uses source `b2659a0`, deployment `appgdep_6b2feea8081c8191aad194cb4f23b606`. Print one copy on A4 at 100% with long-edge flip and compare all four marks against a light. The next check is on the physical printer. [Draft PR #14](https://github.com/balinttel/music-card-game/pull/14)

## Classical print downloads

The [classical PDF downloads](https://myster-playtest.balynth.chatgpt.site/classical-print.html) are live without a login in Sites version 13, source `68b41da`, deployment `appgdep_6b2e7e96158881919bedd363eba8a113`. Both the five full decks and the [12-card scan test](https://myster-playtest.balynth.chatgpt.site/decks/classical-scan-test.pdf) use A4 with answers on the reverse. Print at 100% with long-edge flip and scan with QRSong using Spotify. The [draft PR #14](https://github.com/balinttel/music-card-game/pull/14) includes the print entry link and the PDF generator. Run `node scripts/classical-print.mjs decks` with Chromium available to regenerate locally. See [verification](TEST_RESULTS.md).

## Room recovery and manual steals

The [no-login TV playtest](https://myster-playtest.balynth.chatgpt.site/room.html) runs Sites version 12, source `201f739`, deployment `appgdep_6b2d4a8c46e48191857edeee1c9f3e5d`. App revision `4b800c6` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14).

An existing player can use Rejoin room on their original browser or request their seat by entering the same name on another device. The TV host or approved music phone can approve the recovery without changing the seat or score. Late players enter on the next song. Start a new room for three steals per player and the standard answer rule of artist and title together or the exact year. The countdown opens steals while playback stays available. Next player closes steals and reveals the result, then Next song starts the next round. The music phone exposes the same in-room controls. See [verification](TEST_RESULTS.md).

## Christmas songs and bingo playtest

The [no-login Christmas deck](https://myster-playtest.balynth.chatgpt.site/deck.html?deck=base-christmas&mode=qrsong&bingo=1) is in Sites version 11, source `50a7396`, deployment `appgdep_6b2d2d725dcc81919756792e8de723ad`. App revision `51dd920` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14).

The deck has 30 recordings with Spotify track links and 10 with YouTube links. Artist type and featured credits appear after reveal and on printed answer sides. Use the filter for cards with classified artists. Device checks still need to confirm actual playback and a printed bingo round. Production release requires separate approval.

## Public TV release with a dedicated music phone

The [public room service](https://myster-phone-beta.balynth.chatgpt.site/room.html) runs Sites version 6, source `f84ea1f`, deployment `appgdep_6b2d231d30f08191a8a3f9bda9fa0558`. App source is `b6d65ed` on `review/ui-ux`.

An approved [music phone](https://myster-phone-beta.balynth.chatgpt.site/join.html?music=1) opens the room-controlled YouTube player once. It loads the current song from the room. Face-down playback starts the clock, pickup pauses playback and the clock, and the next flip resumes both. Next song becomes available after reveal unless the host must review a steal. The host can run the clock manually. Players use the [separate Join page](https://myster-phone-beta.balynth.chatgpt.site/join.html).

GitHub Pages still publishes from `main`, which already forwards the room routes to this public service. Changing the Pages source to `review/ui-ux` requires the repository owner to sign in. Use the direct public links for friend testing. The [contingency results](TEST_RESULTS.md) distinguish browser simulation from physical phone checks.

## Beta 1.0 implementation handoff

Read the [beta 1.0 handoff](BETA_1_0_HANDOFF.md) for the approved plan, current code and playtest baselines, catalogue input, and checkpoint acceptance criteria. The next conversation uses GPT Sol.

## Beta 1.0 playtest

The [no-login playtest](https://myster-playtest.balynth.chatgpt.site/) serves Sites version 10, source `2a609c7`, deployment `appgdep_6b2d04c3a6d48191affbb21e30f84f13`. App revision `28a972d` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14). Frontend and worker were built together. See [verified results](TEST_RESULTS.md) for the automated evidence.

- Two phones use [QR cards to scan](https://myster-playtest.balynth.chatgpt.site/deck.html?mode=youtube) and [Scan to play](https://myster-playtest.balynth.chatgpt.site/scan.html).
- TV mode uses [Host on TV](https://myster-playtest.balynth.chatgpt.site/room.html), [Music phone](https://myster-playtest.balynth.chatgpt.site/join.html?music=1), and [Join as a player](https://myster-playtest.balynth.chatgpt.site/join.html). The host approves the music role separately. Computer seats and difficulty are in Playtest settings.
- One phone uses [Live deck](https://myster-playtest.balynth.chatgpt.site/youtube.html).

Confirm the camera permission prompt and face-down start on Xiaomi, then pick up and flip again to check bookmark resume. Repeat with QR Cards and Scan to play on separate phones, then with the TV and approved music phone. Confirm the TV gets the full turn after the grace period. For QRSong, check Spotify background playback and the manual host timer. Exact card fit and long-edge alignment require a physical print from the owner's printer and a measurement of the owner's cards.

The next bounded work is reviewing provider metadata for the private catalogue candidates and recording physical results. Keep the production release on hold until the owner approves. Help copy remains deferred.

## Earlier QRSong handoff experiment

The host can choose a music phone next to Start game or on the song screen before the timer starts, and set a scan delay of 0–10 seconds during room setup. On the music phone, Scan & play checks the TV's current song QR, starts the room's grace period, then shows Open QRSong. Tap it to hand off using the joined tab. If Android rejects the link, open QRSong directly and scan the TV QR. The host can restart the clock once before answers are submitted. Scanning directly in QRSong still uses Start timer. Verify the app handoff and Spotify background playback on the Xiaomi in the [no-login playtest](https://myster-playtest.balynth.chatgpt.site/room.html).

## Editable placements and untimed steals

The separate [no-login playtest](https://myster-playtest.balynth.chatgpt.site/) is the test destination for these rules. Players can change a saved spot until the turn deadline, including after submitting a tip. The last saved spot counts. Turns offer 30, 40, 50, 60, 75 and 90 seconds. Steals have no countdown. The host can end them and let the current partial result settle. The scoring rules and music providers stay the same.

## Touch and layout refinement

Draft [PR #14](https://github.com/balinttel/music-card-game/pull/14) carries the second UI pass. Phone placement uses the square mystery card with a floating drag preview and a separate Lock in action. The TV shows the active timeline and compact scores, with other timelines in a dialog. Tip, Steal, release-year selection, library actions and advanced room rules open on demand. The catalogue step has square covers, search and a persistent mix summary. Game scoring and playback integrations are unchanged.

The next device check is a full round on Xiaomi and a TV, including a drag to both ends of a long timeline, the keyboard and year picker, and a no-camera upload. See [TEST_RESULTS.md](TEST_RESULTS.md). Publish the room service and static build only after approval.

## UI and UX implementation

The approved review is implemented in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14) on `review/ui-ux`. See [verification](TEST_RESULTS.md). TV setup prioritizes game settings, the lobby keeps Start visible, and the active timeline stays above paged timelines. Phone play has a keyboard-selectable year wheel, touch placement feedback and scoring hints. Quiet points require zero steal credits, and a submitted steal blocks a quiet tip for the same song. Library actions precede the song list, with illustrated standard choices and explicit playback counts. The scanner offers image upload inline on camera failure, and the print preview supports keyboard access and actual-size zoom.

The [original audit](docs/ux/README.md) records the pre-change baseline. Physical Xiaomi, TV distance and remote-control checks are the next milestone. The production Sites worker needs a synchronized release of the scoring and interface changes after review.

## UI and UX review · awaiting discussion

[PR #13](https://github.com/balinttel/music-card-game/pull/13) merged at `4cc7cc5`. GitHub CI passed. Pages served matching home, room, join, service worker and catalogue files. The [illustrated audit](docs/ux/README.md) on `review/ui-ux` covers 65 captured states, including a three-player walkthrough. Discuss TV layout, quiet-point eligibility and provider selection before implementation. The release remains unchanged.

## Release checkpoint · [PR #13](https://github.com/balinttel/music-card-game/pull/13)

GitHub app snapshot `af5ac66` consolidates the local party work through `c339a20` plus the Pages routing fix. GitHub Pages serves the static app. Host, Join and Solo on Pages open the separate [public room service](https://myster-phone-beta.balynth.chatgpt.site/room.html) at Sites revision `312a1c3`. Its Worker and database are maintained separately. A GitHub merge does not redeploy them. Browser storage is per origin. Export a backup to move personal decks.

Next review the UI and UX plan with the owner before implementing changes. Physical Xiaomi and TV checks remain open, including the timer handoff, year wheel, long timelines and reconnecting. Preserve the no-countdown face-down gate, pickup stop, bookmark and visible player. Keep QRSong on Spotify. The provider confirmed no supported custom link generator, playback callback or automatic return. Host or music phone starts the timer by ear.

## TV timelines and phone controls at `84026e6`

[Host on TV](https://myster-phone-beta.balynth.chatgpt.site/room.html) · [Join on a phone](https://myster-phone-beta.balynth.chatgpt.site/join.html) · [Solo practice](https://myster-phone-beta.balynth.chatgpt.site/room.html?practice=1)

Public release `appgdep_6b2bb92c7d60819193c13f5a0ab30d3c` uses Sites commit `312a1c3`. The deck picker has Standard decks with Party mix and 20 catalogue covers, then My decks with simple color and pattern covers. Backup imports appear under My decks. The TV shows all collected cards with artist and year. The active phone shows a year-only timeline and supports dragging the mystery card or using the arrows.

The active player can draft the artist, title and year immediately and submit after locking the placement. Optional fields have a different background and a label. Guests open a form with Tip or Steal. A quiet tip remains available even to players holding steals. It scores independently. Steal still opens during overtime and uses the room's selected scoring rules. The year can be typed or chosen through the scroll control.

All 55 app tests and five hosted Worker tests passed. A separate three-guest test used simulated touch to drag the mystery card, checked draft preservation and selected a year with the scroll control. Verify the controls on a real phone and TV next. The YouTube matching backlog is tracked separately below.

## YouTube candidate search

The v2 workspace review sheet contains 871 tracks without a candidate, 418 tracks with
candidates to review and 19 selected official-audio or Topic links. A further
parallel search did not yield a bulk source for the remaining rows. Direct
YouTube search returned 403 and public Songlink pages did not include YouTube
destinations for the sampled tracks. MusicBrainz returned 503.

The [candidate search script](scripts/find-youtube-candidates.mjs) uses the
official YouTube Data API when a key is available through the runner's
environment. A fixture confirmed ranking, resuming, and retaining prior results
when quota stops the run. Live requests without credentials returned
`PERMISSION_DENIED`. The full 871-row Gemini input was prepared. No returned results have been verified. Reconcile by Spotify URL when available. Keep intro judgments
separate from candidate metadata.

## Classical decks and two-step room setup at `c7c6b71`

[Room setup](https://myster-phone-beta.balynth.chatgpt.site/room.html) · [Deck library](https://myster-phone-beta.balynth.chatgpt.site/manage.html) · [QR deck](https://myster-phone-beta.balynth.chatgpt.site/deck.html?mode=qrsong)

The public Site runs source `5d0f509` in deployment `appgdep_6b2b6d340f408191b31138734e466512`. The catalogue has 20 packs and 1,627 card entries. Room rules come first. The second step shows deck icons, three-word descriptions, counts and a deduplicated mix. Each library row has its own Edit and Delete buttons. Deletion requires a dialog confirmation and respects the library lock.

All 47 targeted app regressions and five Worker tests passed. Six mobile and desktop Lighthouse runs across room, library and QR deck each scored 100 in all categories. Signed-out live checks matched the app files and completed Strict and Private admission, timer control, scoring and solo setup. Physical-device playback was outside these checks.

The [catalogue](DECK_CATALOG.md) has the recording sources and date convention. The workspace review sheet `/workspace/Myster-YouTube-Review.csv` covers 1,308 distinct Spotify URLs. Added 19 official-audio or artist Topic matches identified from metadata. There are 36 exact-ID candidates needing review, 205 more with the same title and artist, and 1,048 without a candidate from these searches. Actual opening audio and regional embed availability remain unverified. The next bounded audio task is to listen to a short batch of matched tracks and distinguish video-only intros from introductions on the recordings.

## Public party beta at app revision `13c1efc`

[Host on TV](https://myster-phone-beta.balynth.chatgpt.site/room.html) · [Join on a phone](https://myster-phone-beta.balynth.chatgpt.site/join.html) · [Solo practice](https://myster-phone-beta.balynth.chatgpt.site/room.html?practice=1) · [Sound check](https://myster-phone-beta.balynth.chatgpt.site/soundcheck.html)

Sites source `a739d93` deployed as version 3 in `appgdep_6b2b586cfe148191945511d838b63821`. The public beta needs no ChatGPT account. Private rooms use the invitation QR or host approval and Strict rooms require approval for every guest. All 15 base decks load directly into room setup and the QR deck picker. A player can control the round timer from the assigned music phone. Solo practice and computer seats use the same turn and scoring rules.

All 55 app and five hosted adapter tests passed. Signed-out production requests matched deployed files and exercised Strict and Private rooms, cross-room credential isolation, the assigned music seat, a 30-second timer, placement, tip, reveal and solo practice. All 20 combined mobile and desktop initial-page audits scored 100 in every category. Six unchanged pages retain measurements from the full sweep and the other four were rerun after moving QR rendering off the main thread. See [test results](TEST_RESULTS.md).

The owner reported QRSong played an ordinary Spotify track through Spotify Web Player in a background PC tab. The owner did not specify whether this used the Android link button or the scan path. Room integration and playback on physical devices should now be checked together. Select a built-in deck, assign a music phone, start one round when the audio begins and check what the phone shows when returning to the game. QR scanning remains available as a fallback.

The app work is on local `feature/party-rooms`. GitHub [draft PR #13](https://github.com/balinttel/music-card-game/pull/13) still covers the earlier deck-library work. The hosted beta has its own deployment checkout at `/workspace/sites/myster-phone-beta`.

## Sites phone beta

[Open the owner-only test site](https://myster-phone-beta.balynth.chatgpt.site/). The earlier Cloud portal denied the owner's access on both Android and PC, even though its backend was healthy. The new Site belongs to the connected Sites account and uses its own sign-in and access policy.

The separate Sites checkout is `/workspace/sites/myster-phone-beta` at `aea5cce` and uses Myster app revision `88e69ab` as its source. The Site Worker preserves the existing game rules and stores room state in D1. Conditional updates protect simultaneous writes. Closing a room deletes its state. An expired room becomes inaccessible and is removed on the next room creation. The Site runs independently of the Cloud computer.

All four hosted-adapter tests passed locally with SQLite-backed storage. After production publication, protected service requests matched the deployed app files and 15-deck catalog, and the room API was reachable. The service identity supplies no player session. Next verify owner sign-in, a real hosted room across PC and Android, and playback on the phone. Keep the Site owner-only unless the user requests a change in audience.

## Superseded Cloud preview

Private `feature/party-rooms` app revision `77e9ed2` serves the full beta from the [Cloud preview](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/), including the live [TV host](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/room.html) and [guest page](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/join.html). The owner account signs in to the Cloud gateway. The registered Node process restarts when the environment wakes. Rooms stay in process memory until expiry, shutdown or restart. This replaces the earlier static preview while preserving its entry links. No public PR or Pages deployment.

Verified both Cloud network interfaces, all requested app routes and the deployed listener using the preview host and origin. Two simulated guests joined a Strict room, were approved and started a 30-second round. The cue uses Spotify, and the invitation points to the HTTPS guest page. The unauthenticated gateway returned its expected sign-in page. Next, open the preview from the owner's Android account, join a room with a phone browser and play a QRSong card.

## Base catalog and mixed decks

Private `feature/party-rooms` app revision `836fffb`. **Deck library → Browse base decks** adds selected packs to the current browser. **Include more decks** combines saved decks in solo play, and the TV can load the base catalog for a room without importing it into the library. Exact repeats are skipped in a mix. Retained repeats in a single deck are preserved. Possible covers and alternate recordings are marked for review.

The 15-pack [catalog](DECK_CATALOG.md) has 1,244 cards and covers every base year. Spotify returned metadata for 44 of 44 sampled tracks. A~E was read as a curation reference. All 50 app regressions passed. All 18 fresh Lighthouse audits scored 100 in all categories. Private Wi-Fi and CSV/JSON downloads are ready. Next, play a mixed deck on home Wi-Fi and verify both dates and QRSong audio for a 1950s pick, a Hungarian archival track and one 2026 electronic song.

## Private room admission

Local `feature/party-rooms` at `356244e` adds three join policies. Private is the default. Scan the private TV invitation for direct admission, or type the room code and wait for the host. Strict requires approval for everyone. Friends allows code-only joining. The TV can rotate invitations, lock a lobby and accept or decline requests. Starting a game closes admission. Existing seats can reconnect. Each room has its own timer, deck and credentials.

All 47 regressions passed. All 18 fresh Lighthouse audits scored 100 in every category. The unpacked Wi-Fi build also served two simultaneous games through a local HTTPS proxy with isolated players and independent timers. The app can run behind a configured HTTPS proxy as documented in README. No deployment or PR for this checkpoint. Remote main and Pages were verified at `5603b5b` and draft PR #13 at `6a20483`. Next test Strict approval from a Xiaomi and a second phone on home Wi-Fi, then close and rejoin a separate room.

## Private multiplayer test build

Local branch `feature/party-rooms` at `cc6a379` builds on the unmerged [draft PR #13](https://github.com/balinttel/music-card-game/pull/13) at `6a20483`. The owner requested private testing. No public push, PR, site, merge or Pages change for the room. The older Cloud preview does not run the LAN game. Use [the Wi-Fi guide](PLAY-ON-WIFI.md). Keep this branch private until the owner changes that decision.

Room settings now include Strict, Standard (default) and Relaxed spelling. On the TV after a reveal, use **Review steals** to accept an in-time title or artist and **Undo override** to restore the automatic result. Earlier cards and exact year checks stay protected. The host confirms any reviewable final result before the pirospont standings appear.

All 44 regressions passed. The nine app pages each scored 100 in five Lighthouse categories with mobile and desktop presets. A real 30-second server test used three simulated players on the machine's network address. See [results](TEST_RESULTS.md) for the browser limitation.

Next, test one room on home Wi-Fi with a laptop, Xiaomi and a second phone. Confirm both guests can join and the music phone can scan the song via QRSong. Earn a steal, then intentionally misspell a title in Strict mode. Use Review steals, award it, undo, and verify both phone balances and timelines. Check that an earlier card cannot move. Separately check direct YouTube startup and automatic scanner entry on the secure app after resource-loading changes.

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
