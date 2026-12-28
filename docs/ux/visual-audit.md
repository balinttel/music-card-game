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

## Library follow-up on playtest v17

The original overflow checks did not detect the inconsistent card geometry. The new browser regression compares width, height, square artwork and action position across all 21 basic decks and the default personal deck at 320, 393, 620, 768, 1024 and 1440 CSS pixels. It also checks badge hover and filtering to a single personal deck. The collection label on the detail page now follows the deck type. The add dialog uses a snowflake for Christmas instead of requesting a missing cover.

During the revision the five-width layout sweep included library list mode, bringing it to 100 page and dialog checks alongside 50 simulated room checks. These are geometry and browser error checks. They do not establish physical TV or phone behavior.

## Beta release audit

Checked 31 page and dialog states and 13 simulated room states at each of five viewport sizes from 320 to 1440 CSS pixels. A focused recheck covered the deck chooser, print controls, song editor and music-phone controls after the fixes. The deck chooser now keeps Done outside the card scroll area, the narrow song editor gives Artist type its own row, and print controls share predictable rows. Timeline years stay on one line. The music phone uses the room board styles and renders its timer immediately.
