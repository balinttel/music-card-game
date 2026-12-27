# Myster visual audit

The Chromium pass used viewports of 320 × 740, 393 × 852, 768 × 1024, 1024 × 768 and 1440 × 900. Screenshots were reviewed at phone, tablet and desktop/TV widths. A layout check measured page overflow and inspected visible interactive controls at all five widths.

| Area | States covered | Changes |
| --- | --- | --- |
| Room setup | Party and solo settings, steal settings, loaded deck chooser and navigation drawer | Turn length and the First to … wins stepper share the same height and vertical position. The compact spacing keeps the duration readable at 320 px. |
| Joining | Player and music phone entry, TV invitation and approval, music lobby | Scan and rejoin actions stay with the join form at wide widths. The music role checkbox has a normal checkbox size. |
| Active game | TV cue, turn and reveal, player placement, steal entry and year wheel, dedicated music player cue | Reviewed with fixture cards and long labels. Browser regression tests cover role, timer and playback state transitions. |
| Decks and scanning | Home, library overview, deck detail, add dialog, QR card, Live deck, camera and image entry, Sound check | Narrow library cards use a wider reading column and the toolbar can wrap. Bingo filters use normal checkbox sizing. |
| Printing | Print preview, card selection, PDF download page, A4 front and answer positions | The Print tool can move the answer cards up to 5 mm per axis. The QR side and its cut lines stay at their original coordinates. |

## Older open items

| Ticket | Remaining check |
| --- | --- |
| [#15](https://github.com/balinttel/music-card-game/issues/15) | TV overscan, remote focus and touch on physical devices |
| [#16](https://github.com/balinttel/music-card-game/issues/16) | Android screen lock, interrupted playback and resume timing |
| [#17](https://github.com/balinttel/music-card-game/issues/17) | Xiaomi camera, printed Spotify card and QRSong handoff |
| [#18](https://github.com/balinttel/music-card-game/issues/18) | Unresolved YouTube catalogue metadata and embed availability |
| [#19](https://github.com/balinttel/music-card-game/issues/19) | Printer-specific duplex offset or skew |

The old lost-seat report is covered by the saved-seat and host-approved recovery flow in playtest version 12. The earlier audition and resume logs are preserved for comparison under [bugs and rejected experiments](../../BUGS.md). No physical device or music streaming was used during this audit.
