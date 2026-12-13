# Myster project tracker

| Milestone | Status | Acceptance |
| --- | --- | --- |
| Preserve playback baseline and document the project | Documentation PR | Seven Markdown files, rejected experiment retained for reference |
| Shared PWA foundation | Implemented on feature branch | Installable static app, English UI, reusable decks and local game state |
| QRSong virtual deck | Browser flow implemented, Xiaomi playback pending | Second device scans a verified song QR. Deck shuffles, tracks progress and reveals song details on tap |
| Integrated YouTube mode | Integrated preview, phone test pending | Manual countdown, hard face-down gate, pickup stop and resume from bookmark. Recheck on Xiaomi |
| Playback diagnostics | Timestamp log implemented | Record sensor, player initialization, ready, playing and stop timings. Compare with baseline |
| Shared deck management | Local editor and CSV preview | Manual editor, CSV import and export, Spotify track URLs and optional YouTube IDs |
| Hungarian Hitster QR mapping | Public research recorded, samples pending | Verify payload and coverage separately for Basic, Hungarian, Bingo and Christmas |
| QR scanning | Camera and image preview, phone camera pending | Scan custom Spotify track QR codes, then verify edition-specific mapping |
| Card maker | Duplex print preview, alignment pending | Editable title, artist and year, print preview, mirrored duplex sides and measured dimensions |

The initial playable release should first validate one QRSong-compatible card end to end, then add a complete virtual deck. Check current Spotify developer rules before planning any playlist import that calls Spotify. Additional ideas include a full-screen deck, replay, song reveal, and optional timed rounds. Full-song play stays available.

Open playback work is tracked in [BUGS.md](BUGS.md). See [HANDOFF.md](HANDOFF.md) for the next planning checkpoint.
