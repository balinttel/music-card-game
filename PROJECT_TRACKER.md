# Myster beta tracker

The beta candidate is on `release/myster-beta`. Drafts #4 through #10 record the individual feature checkpoints. [Draft PR #11](https://github.com/balinttel/music-card-game/pull/11) collects the complete candidate. The preview serves app revision `5f35c94`. The original countdown prototype is available on Pages.

| Feature | Beta capability | Evidence still needed |
| --- | --- | --- |
| Shared design and PWA | Original square cards and installable static shell. Local pages work offline after caching. | Install and reopen offline in Android Chrome. Playback requires internet. |
| Virtual QR deck | Pick a deck and QR mode, reveal, next, shuffle and resume progress. Includes provider samples and a Spotify track example. | Verify audible QRSong playback for the first provider sample and compare the revealed answer. Expand the QRSong catalog with verified tracks after this check. |
| YouTube | Manual launch or automatic countdown after scan, hard face-down gate, pickup stop, bookmark resume and error handling. Optional early preparation measured 1,182 ms on first play and 742–772 ms on resume from the detected gate to PLAYING. | Check audible onset, bookmark accuracy, rapid flip fallback and lock recovery. Check live embedding of the 21-song starter deck on the target device. |
| Diagnostics | Timing by phase and session event log with clipboard export. | Initial phone comparison recorded. Repeat across songs and record audible delay separately. |
| Deck management | Local named decks, selection across modes, card CRUD, search, source filters, sorting, duplicate warnings, CSV and JSON backup. | Verify file picker and downloads on Android. |
| Scan QR | Camera opens on entry. Separate image page. Recognized or linked codes start the countdown automatically. Unmapped HTTPS codes can be linked in the editor. | Test actual camera permission, navigation and scan-to-sound timing. |
| Hungarian Hitster | Public research and exact-payload mapping by card. CSV can load verified mappings into a named deck. | Identify the physical printings and test Original, Hungarian, Bingo and Christmas separately. No edition-wide mappings are confirmed. |
| Card maker | Pick a deck, playback source and cards. Preview mirrored 60 mm A4 duplex sheets. | Print one sheet, measure alignment and scan both QR formats. |

The beta uses physical timeline play. In-app scoring, timed snippets, online sync and Spotify API playlist import are outside this beta scope. See [test results](TEST_RESULTS.md), [known issues](BUGS.md) and [handoff](HANDOFF.md).
