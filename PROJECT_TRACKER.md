# Myster beta tracker

The beta candidate is on `release/myster-beta`. Drafts #4 through #10 record the individual feature checkpoints. [Draft PR #11](https://github.com/balinttel/music-card-game/pull/11) collects the complete candidate. The original beta preview serves app revision `5f35c94`. The flip-to-play preview tracks `feature/flip-to-play`. The original countdown prototype is available on Pages.

| Feature | Beta capability | Evidence still needed |
| --- | --- | --- |
| Shared design and PWA | Original square cards and installable static shell. Local pages work offline after caching. | Install and reopen offline in Android Chrome. Playback requires internet. |
| Virtual QR deck | Pick a deck and QR mode, reveal, next, shuffle and resume progress. QRSong mode and its print option accept direct Spotify tracks and supported provider card codes. Owner confirmed the QRSong playback test. | Verify the direct Spotify track sample separately and expand the deck with confirmed tracks. |
| YouTube | Manual Start round or automatic arming after scan, face-down gate, pickup stop, bookmark resume and error handling. Early preparation is enabled by default in the flip-to-play preview. The first phone trace at `b8e281e` confirmed immediate arming, face-down start and pickup stop. | Check audible onset, bookmark resume in the flip-to-play build, rapid flip fallback and lock recovery. Check live embedding of the 21-song starter deck on the target device. |
| Diagnostics | Timing by phase and session event log with clipboard export. | Initial phone comparison recorded. Repeat across songs and record audible delay separately. |
| Deck management | Local named decks, selection across modes, card CRUD, search, source filters, sorting, duplicate warnings, CSV and JSON backup. | Verify file picker and downloads on Android. |
| Scan QR | Camera opens on entry. Separate image page. Recognized or linked codes arm a round automatically. Unmapped HTTPS codes can be linked in the editor. | Test actual camera permission, navigation and scan-to-sound timing. |
| Hungarian Hitster | Public research and exact-payload mapping by card. CSV can load verified mappings into a named deck. | Identify the physical printings and test Original, Hungarian, Bingo and Christmas separately. No edition-wide mappings are confirmed. |
| Card maker | Pick a deck, playback source and cards. Preview mirrored 60 mm A4 duplex sheets. | Print one sheet, measure alignment and scan both QR formats. |

The beta uses physical timeline play. In-app scoring, timed snippets, online sync and Spotify API playlist import are outside this beta scope. See [test results](TEST_RESULTS.md), [known issues](BUGS.md) and [handoff](HANDOFF.md).
