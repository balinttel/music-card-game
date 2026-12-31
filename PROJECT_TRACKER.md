# Myster beta tracker

## QR scanner and deck selection

[PR #23](https://github.com/balinttel/music-card-game/pull/23) merged at `ffc6a5b` and is available on [Playtest v22](https://myster-playtest.balynth.chatgpt.site/deck.html). Verify the selected deck names and use the same reading phone for two consecutive YouTube cards. Production release requires approval.

## Shuffled deck pools

[PR #22](https://github.com/balinttel/music-card-game/pull/22) merged at `c4e6fd1` and is live on [production v10](https://myster-phone-beta.balynth.chatgpt.site/). All selected decks feed one pool of provider-compatible recordings. The browser player and QR decks shuffle once per run. TV rooms accept the full pool, subject to the existing request size limit. The remaining device checks are multi-deck Live Deck, QR playback and the TV music phone.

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

Fixed the offset room settings row, split join form, oversized checkboxes, and cramped library toolbar. The Print tool can now shift the back by up to 5 mm per axis. The [audit](docs/ux/visual-audit.md) tracks the five outstanding device and catalogue items. The build is on the no-login playtest.

## Duplex print alignment

Playtest version 14 adds printed registration marks and front-side cut lines to the print tool and classical PDFs. Measure the physical test sheet before printing a full deck. [One-sheet QR test](https://myster-playtest.balynth.chatgpt.site/decks/classical-scan-test.pdf) · [Verification](TEST_RESULTS.md)

## Classical print downloads

Playtest version 13 adds five full classical PDFs and a one-sheet sample. Signed-out download, PDF decoding, and sampled Spotify metadata were verified. Next, print the sample and confirm phone scanning and audible playback. [Classical downloads](https://myster-playtest.balynth.chatgpt.site/classical-print.html)

## Room recovery and manual steals

Playtest version 12 adds saved-seat rejoining, players joining mid-game, three starting steals, the microphone Steal button, and shared host controls for the dedicated music phone. Countdown expiry keeps the song available until Next player closes steals. Physical phone verification is pending. [No-login playtest](https://myster-playtest.balynth.chatgpt.site/room.html) · [Verification](TEST_RESULTS.md)

## Christmas songs and bingo

Playtest version 11 adds the [Christmas songs deck](https://myster-playtest.balynth.chatgpt.site/deck.html?deck=base-christmas&mode=qrsong&bingo=1) and bingo credits in the library, reveals, and print. The 21 built-in decks contain 961 classified card entries out of 1,657. Unclassified credits can be reviewed and edited in the library. App revision `51dd920` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14). See [verification](TEST_RESULTS.md).

## Beta 1.0 playtest

The [no-login playtest](https://myster-playtest.balynth.chatgpt.site/) serves Sites version 10, built from source `2a609c7`. App revision `28a972d` is in [draft PR #14](https://github.com/balinttel/music-card-game/pull/14).

Lobby admission works through private invitation links, camera and image scanning, or code entry. A host approves one dedicated music phone separately from scoring seats. In YouTube rooms, the phone scans an opaque round QR, uses the existing face-down player, and starts the server grace period on PLAYING. QRSong uses the official scanner and host timer. The winning target uses stacked arrows beside Turn length. Computer players and difficulty are in Playtest settings.

The shared deck selector shows basic and personal decks with provider counts. The library stores view mode, deck order and local basic-deck customizations. Existing PIN protection covers edits. Printing supports filtered selection, black and white or color, a 50 mm guide and A4 duplex pages.

The private catalogue reconciliation is in [DECK_CATALOG.md](DECK_CATALOG.md). Next, record physical Xiaomi, TV and printer results and verify provider metadata for the review candidates. The production release remains on hold.

## Room scan timing

- Draft PR #14 adds Scan & play to the designated music phone, a server-timed grace period and a host restart for a stalled handoff.
- Next device check is whether QRSong opens from an asynchronous scan on Xiaomi Chrome and how long playback takes to start.

## Round timing playtest

- Editable placement until zero, six turn lengths and untimed steals implemented for draft PR #14 and the separate playtest.
- Next phone check: save a spot, change it, wait for the deadline, then check that the host can end the untimed steal round.

## UI refinement · draft PR #14

- Finger placement and compact phone actions, TV timeline and score layout, searchable deck covers and library sheets implemented on `review/ui-ux`.
- Next, review the screenshots and run the device checks in [HANDOFF.md](HANDOFF.md).


## UI and UX implementation

The approved review is implemented on `review/ui-ux`. TV setup prioritizes game settings, the lobby keeps Start visible, and the active timeline stays above paged timelines. Phone play has a keyboard-selectable year wheel, touch placement feedback and scoring hints. Quiet points require zero steal credits, and a submitted steal blocks a quiet tip for the same song. Library actions precede the song list, with illustrated standard choices and explicit playback counts. The scanner offers image upload inline on camera failure, and the print preview supports keyboard access and actual-size zoom.

The [original audit](docs/ux/README.md) records the pre-change baseline. Physical Xiaomi, TV distance and remote-control checks are the next milestone. The production Sites worker needs a synchronized release of the scoring and interface changes after review.

## UI and UX review · awaiting discussion

[PR #13](https://github.com/balinttel/music-card-game/pull/13) merged at `4cc7cc5`. GitHub CI passed. Pages served matching home, room, join, service worker and catalogue files. The [illustrated audit](docs/ux/README.md) on `review/ui-ux` covers 65 captured states, including a three-player walkthrough. Discuss TV layout, quiet-point eligibility and provider selection before implementation. The release remains unchanged.

## Party beta release · [PR #13](https://github.com/balinttel/music-card-game/pull/13)

App snapshot `af5ac66` includes the deck library, 20 standard packs, mixed decks, TV rooms, solo practice, hidden points, host review and Pages routing. See [release checks](TEST_RESULTS.md) and [handoff](HANDOFF.md). Next deliver a UI and UX audit on a separate branch for owner review before implementation. Earlier entries below describe historical builds.

## TV timelines and phone controls at `84026e6`

[Public beta](https://myster-phone-beta.balynth.chatgpt.site/) serves Sites commit `312a1c3`. Released collapsible deck groups with covers, year-only touch placement, TV artist timelines, all three answer fields and the scrollable year picker. Automated room and Worker checks passed. Next verify touch placement and year selection on a physical phone during one TV round.

## Classical packs and deck controls at `c7c6b71`

[Public beta](https://myster-phone-beta.balynth.chatgpt.site/) serves Sites source `5d0f509`. Five classical packs, the two-step room picker and direct track edit/delete actions are released. All 47 targeted app and five Worker tests passed. The catalogue gained 19 metadata-matched YouTube audio links. The review CSV records the remaining candidates and tracks without a match. Listening checks and a physical party round remain pending.

## Public party beta at `13c1efc`

[Live beta](https://myster-phone-beta.balynth.chatgpt.site/) serves Sites revision `a739d93`. Completed account-free entry, private invitations and approvals, 15 visible base decks, solo practice, computer seats and music-phone assignment. Verified the release without credentials. The owner confirmed ordinary Spotify-track audio via QRSong and PC Web Player. Next test the music-phone role in one real room and record whether the direct Android link or the QR scan was used. The earlier GitHub draft remains [PR #13](https://github.com/balinttel/music-card-game/pull/13).

## Owner-only Sites beta at `aea5cce`

[Hosted test site](https://myster-phone-beta.balynth.chatgpt.site/). The Cloud portal denied access on both devices, so this Site now carries the beta and the room backend. The production files and API endpoint were verified with service access. Local adapter checks passed for room isolation, Strict approval and concurrent guests. Next verify owner sign-in and one hosted room on physical devices.

## Earlier Cloud phone preview at `77e9ed2`

The active HTTPS preview serves the Node room backend and 15 catalog decks on port 3000. Host approval, the Spotify cue and the timer passed the deployed-listener check. Gateway access is owner-only. No public PR. Next verify mobile sign-in and one real room on a phone.

## Catalog and combined games at `836fffb`

Private build with 15 Spotify/QRSong decks, duplicate and cover warnings, and a multi-deck selection for TV and solo play. No public PR. Verified annual coverage and local browser flow. Next, confirm playback and spot-check recording dates on a physical device.

## Private room admission at `356244e`

Private LAN branch `feature/party-rooms` supports QR invitations, host approval, Strict and Friends policies, lobby locking and invitation rotation. Approved seats can reconnect while admission stays closed. All 47 regression tests passed. No public PR. Next test scanning, denial and reload from two physical phones.

## Spelling and disputed steals at `cc6a379`

Private `feature/party-rooms` update, no public PR. Hosts can configure typo tolerance, review submitted steals and undo a decision before continuing. The same spelling setting applies to tips and quiet guesses. All 44 tests passed, including a separate run of the multiplayer flow from the unpacked download. Next check the TV review dialog and phone balances together on home Wi-Fi.

## Local party rooms at `5f10aed`

Private branch `feature/party-rooms` based on PR #13. The host creates a 2–10 player room. Players place via slider, identify the song separately and use configurable steals or play for secret pirospont. A missing placement affects only that song. The default goal is ten cards including the seed. The LAN package and auditing script are ready. All 40 tests and 18 Lighthouse page loads passed. No new PR. Next check real TV controls, Xiaomi joining and separate QRSong playback over home Wi-Fi.

[Draft PR #13](https://github.com/balinttel/music-card-game/pull/13) at `17ba98a` adds reviewable YouTube matches, optional Wikidata lookup and local PIN protection. The 21-song catalog remains available as CSV and local matching data. All 26 local regressions passed. Next, verify one matched track in both playback modes and guest access on Xiaomi.

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `efbede9` brings the YouTube mode in line with the home cards and removes diagnostics from normal play. All 21 local checks passed. Verify the new controls on the Xiaomi.

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `b8023c7` adds matching home icons and always-visible mobile explanations. All 20 local checks passed. Confirm the labels and tap targets on Android.

## Direct import in review

[PR #13](https://github.com/balinttel/music-card-game/pull/13) at `7822857` accepts public Spotify playlist links and URIs through QRSong. The preview keeps playlist order and repeats, shows skipped songs and supports year edits before saving. Local tests passed 20/20 and QRSong returned all 23 entries in the live example. Verify a user-owned playlist and QRSong playback on Android next.

## In review

[Draft PR #13](https://github.com/balinttel/music-card-game/pull/13) at `defc826` adds navigation with direct deck shortcuts and a new Deck library. Playlist file import covers Exportify and Myster CSV, tabular paste and Spotify account playlist JSON, with duplicate review and missing-year handling. All 17 local checks passed. Next, verify a real playlist import and QRSong launch on Android. The live beta below remains at `5603b5b`.

[PR #11](https://github.com/balinttel/music-card-game/pull/11) brings the beta to GitHub Pages with [PR #12](https://github.com/balinttel/music-card-game/pull/12) included. Drafts #4 through #10 record the feature checkpoints. The countdown prototype remains available on Pages.

| Feature | Beta capability | Evidence still needed |
| --- | --- | --- |
| Shared design and PWA | Original square cards and installable static shell. Local pages work offline after caching. | Install and reopen offline in Android Chrome. Playback requires internet. |
| Virtual QR deck | Pick a deck and QR mode, reveal, next, shuffle and resume progress. QRSong mode and its print option accept direct Spotify tracks and supported provider card codes. Owner confirmed the QRSong playback test. | Verify the direct Spotify track sample separately and expand the deck with confirmed tracks. |
| YouTube | Manual Start round or automatic arming after scan, face-down gate, pickup stop, bookmark resume and error handling. Early preparation is enabled by default in the flip-to-play preview. The first phone trace at `b8e281e` confirmed immediate arming, face-down start and pickup stop. | Check audible onset, bookmark resume in the flip-to-play build, rapid flip fallback and lock recovery. Check live embedding of the 21-song starter deck on the target device. |
| Diagnostics | Enable timing, the session event log and clipboard export with `?diagnostics=1`. | Initial phone comparison recorded. Repeat across songs and record audible delay separately. |
| Deck management | Local named decks, selection across modes, card editing, search, source filters, sorting, duplicate warnings, CSV and JSON backup. The starter deck has 21 Spotify and YouTube pairings. | Verify file picker and downloads on Android. |
| Scan QR | Camera opens on entry. Separate image page. Recognized or linked codes arm a round automatically. Unmapped HTTPS codes can be linked in the editor. | Test actual camera permission, navigation and scan-to-sound timing. |
| Hungarian Hitster | Public research and exact-payload mapping by card. CSV can load verified mappings into a named deck. | Identify the physical printings and test Original, Hungarian, Bingo and Christmas separately. No edition-wide mappings are confirmed. |
| Card maker | Pick a deck, playback source and cards. Preview mirrored 60 mm A4 duplex sheets. | Print one sheet, measure alignment and scan both QR formats. |

The beta uses physical timeline play. In-app scoring, timed snippets, online sync and Spotify API playlist import are outside this beta scope. See [test results](TEST_RESULTS.md), [known issues](BUGS.md) and [handoff](HANDOFF.md).
