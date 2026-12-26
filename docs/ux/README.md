# Myster UI and UX review

[Release 4cc7cc5](https://github.com/balinttel/music-card-game/commit/4cc7cc5bef45b17945225ef9ad5302defbedcca2316d6af1e1938119855d6c52) · [PR #13](https://github.com/balinttel/music-card-game/pull/13) · **Baseline audit used for the approved implementation**

**Start with the TV and the timed turn.** A host with three guests cannot see Start game on a 768px-high TV without scrolling. A player can accidentally select a different year using the keyboard. The library also hides the way to add more decks beneath every song. These three fixes would do more for play than changing the palette.

Keep the square pastel cards, illustrated covers, waveform mark, record timer, short artist names on TV and year-only phone timeline. Preserve the visible YouTube player, face-down gate, pickup stop, resume and Spotify-only QRSong path. The screenshots show the baseline before implementation. See the latest checkpoint in the [handoff](../../HANDOFF.md).

## Decisions to discuss

| Question | Recommendation | Trade-off |
|---|---|---|
| What stays visible on the TV? | Pin the active timeline, timer and standings. Fit the other full timelines when possible. For large groups, let the host page through the rest with left and right. | Other players see fewer details at once, but the active row always stays readable. |
| Who gets secret points? | Restore the earlier rule that only players without steals earn pirospont. Keep Tip and Steal visible, explain eligibility and show the cost before submission. | The release currently lets anyone outside the turn earn a secret point and separately steal. This needs a scoring decision before implementation. |
| What opens first on a phone? | Put Host and Join in a compact pair above the scanner. Keep the large scan card and give Solo and Library equal weight below it. | Frequent scanners move down slightly. A returning player can find the party without opening the menu. |
| How should a mixed-source deck start? | Show explicit QRSong and YouTube actions with playable counts. Remember the last choice, but never silently switch providers. | One extra line buys clarity about skipped songs. |

## 1 · The shared screen

![TV during a turn, after reveal and at the end](tv.jpg)

At 1366 × 768, Choose decks begins at y=924. With three guests, Start game begins at y=800. During play the page is 833px tall, at reveal 974px and at the end 1,100px. The bottom player disappears first. The timer and reveal card work well at a distance. Artist text is only 0.8rem. The player chips repeat the names in the timeline rows while most horizontal space stays empty early in a game.

- **Setup.** Put Party or Practice, turn time, goal, privacy and computers first. Summarize steal rules in a single editable line with the current cost. Move advanced exceptions into a panel. Keep Choose decks visible. In practice, lead with the human’s task and remove instructions about inviting friends.
- **Lobby.** Keep the code, invite QR and Start game fixed. Put admission requests above the roster. Replace repeated music-phone buttons with a single assignment control and a clear current owner. Keep Lock lobby, rotate invite and removal available to the host. Explain that typing a code may require approval.
- **Playing.** Give the active row the full width. Show large years, short artists and a distinct active marker independent of color. Combine each other player's card count and steals with their name. Keep answers and secret totals concealed. Provide a compact view for ten seats. Avoid automatic scrolling or moving targets.
- **Reveal and finish.** Animate the claimed square into its timeline once, with a reduced-motion equivalent. Separate who won the card from who earned or spent a steal. Keep Review steals, Undo and the next action together. At the end show winner, ties, final scores, secret award and Play again in the first screen. Leave the final song accessible as a secondary detail.

**Pass when** setup and lobby actions fit 1280 × 720 and 1366 × 768. At 2, 4, 6 and 10 seats with up to ten cards each, nobody must scroll to follow the active player. Verify from a sofa and with a keyboard or TV remote.

## 2 · A timed turn on the phone

![Active turn, locked placement, spectator and open year control](phone.jpg)

At 360 × 760 the placement button begins at y=381. The active draft form extends below the screen. Once placement locks, Submit tips moves to y=540 and is reachable. The open year wheel pushes Submit steal to y=771 until a year is picked. The optional year currently gets the strongest colored background, which can make it look mandatory.

| Finding | Proposed change | Check |
|---|---|---|
| On the year wheel, press End then Enter. The last visible year is 2026 and the input becomes 2024. The handler selects the centre of five rows even at the end. | Use one explicit selected year, centre padding, a visible focus band, arrow keys, Home and End. Keep numeric input and tap-to-select. | First and last year, leap between decades, classical years and fast scrolling all commit the highlighted value. |
| Dragging works with a simulated finger. A long timeline needs feedback at the edges. | Show a live insertion gap and text such as “Between 1985 and 1991”. Preserve arrows, equal-year placement and separate placement and tip submissions. | Drag before, between and after nine cards. Test cancellation, scrolling, a finger covering the target and one-handed use. |
| Placement unlocks the second action, but the form changes position. | Keep the timer and current valid action in view. Show all three fields immediately, label scoring fields positively, mute optional ones and preserve focused drafts. | Repeat with the Android keyboard open, through overtime and when another player submits first. |
| A disabled Steal can mean no credits or time remaining. | Name the reason and the exact cost under each action. Show “1 steal left” and “Spend 1 steal” only when that cost applies. A quiet tip never spends one. | Check all spending rules, failed attempts, server rejection and override. Never expose secret totals early. |

The quiet-point issue spans [guestAnswers](../../assets/room-view.mjs) and [server scoring](../../server/game.mjs). If eligibility changes, enforce it on the server and test both routes. Do not infer eligibility from button color.

## 3 · Finding and managing music

![Home, 231-song library, catalogue dialog and room deck picker](library.jpg)

A 360 × 800 home screen places Join at y=662 and Deck library at y=848. At 320 × 640 the party buttons are partly cut off. In the library, Browse base decks starts at y=1,286 with five songs and **y=34,909** after adding International classics. There is no practical reason to make adding a deck depend on how many songs are in the current one.

1. Put Standard decks and My decks at the top of Library. Keep New, Import and Backup reachable before the song list. Reuse the illustrated picker everywhere. Today the library shows a plain checkbox list and the imported International classics cover differs from the room artwork.
2. Make both group headers reachable without scrolling past 20 covers in a nested list. Keep quick starts and Party mix visible. Show the selected packs, unique count, repeats removed and any 300-song sampling limit before creating a game. Preserve selections on Back.
3. Keep search, filters, provider counts, duplicate review, separate Edit and Delete and cancel-first confirmation. Shorten phone rows by grouping the actions beside metadata. Make the title expandable for long works and versions. Keep possible covers reviewable.
4. Replace ambiguous Play deck. In the captured example the same pack offers 231 QRSong cards and 14 YouTube links. Show both counts and explain omissions. Label the library as saved on this device. Pages and the hosted beta have separate storage. Offer backup transfer before switching origins.

**Pass when** adding a standard pack requires no scrolling through songs, switching providers never replaces a library, and mixed-deck counts match the actual playable queue. Include empty, locked, 231-song, duplicate, malformed import and offline cases.

## 4 · Playback, scanning and utilities

![YouTube start, camera unavailable, song editor and playlist import](modes.jpg)

- **YouTube.** Keep the square and official controls. Distinguish armed, waiting for face down, buffering, blocked and resumed. Keep diagnostics out of the normal round. Do not promise instant sound or infer a clean intro from a title.
- **QR deck and sound check.** Lead with who scans and which app to use. The first-run QR screen can show the Myster YouTube scanner. Make that choice obvious before the code. Keep QRSong strictly on Spotify. Make Reveal and Next reachable together on short screens. Explain the manual timer once, then show “Start when you hear music”. QRSong cannot confirm playback or promise automatic return.
- **Camera.** Keep automatic opening and separate image upload. For no camera or denied permission, put Scan an image inside the empty frame as the main action and give permission guidance. For a decoded but unpaired track, explain the missing mapping and link to the matching song. No camera or retry buttons.
- **Editor and import.** Start with title, artist and year. Group additional provider data and intro review below. Keep the QRSong data-sharing notice by Load playlist. Preserve import preview, counts, skipped rows and file fallback. Make failures recoverable without clearing input.
- **Print.** On a phone, fit an entire sheet first and offer zoom. Keep 60 mm physical squares, duplex order and a one-sheet proof. Keyboard users must be able to reach and pan the preview.
- **Resilience.** Distinguish waiting for approval, wrong invite, disconnected, room closed and expired. Preserve the same seat across a same-tab reload. Explain that a new tab can lose it. Do not retry paid-in-game actions blindly.

## 5 · Accessibility and release checks

Automated axe checks flagged three distinct issues. The empty lobby board has a prohibited ARIA attribute. Use a named region or list where appropriate. The three “Set music phone” buttons omit “Set” from their accessible names. Include the visible phrase and player name. The scrollable print region needs keyboard access. Retest with TalkBack, large text, visible focus, reduced motion, and keyboard-only play. Announce state changes once without reading every timer tick.

| Order | Deliverable after approval | Exit check |
|---|---|---|
| 1 | Year selection fix, accessible names and print focus, fixed lobby actions | Reproduce before and after. Add keyboard and viewport assertions. |
| 2 | TV layout, compact setup, mobile actions and agreed eligibility rule | Two real phones and a TV complete a timed round, overtime, override and replay. |
| 3 | Unified deck browsing, provider counts and navigation | Import, add, combine, play, edit, cancel deletion and restore across origins. |
| 4 | Reveal, endgame, error states and visual polish | Repeat the full suite and mobile and desktop Lighthouse audits. Retain the 100 target for each category and separately measure active play. |

### Evidence and limitations

- Chromium local build at the merge. Ten entry routes plus the deck selection step at 320 × 640, 360 × 800, 820 × 1180 and 1366 × 768. No document-level width overflow in those 44 captures. Nested scrolling still matters.
- 65 captured states overall, including dialogs, a large library and a three-guest game. 31 states checked with axe against WCAG A and AA rules. This does not establish full accessibility conformance.
- Used the [party regression](../../tests/party.test.cjs) with screenshots, mocked time and an imported deck. Exercised admission, touch placement, drafts, quiet tip, overtime, disputed steal, host override, undo and final score. A separate synthetic layout check copied timeline rows to ten seats and reached 1,944px high. This was not a real ten-person game.
- The release passed [GitHub CI](https://github.com/balinttel/music-card-game/actions/runs/51339997936), 56 local app tests and five separate hosted Worker tests. After deployment the Pages home, room, join, service worker and catalogue matched the merged files byte for byte. Prior Lighthouse scores cover initial loads. No fresh Lighthouse score is claimed in this review.
- Physical TV distance, Android keyboard and sensors, actual camera scans, provider playback, printing and network interruptions remain field checks. No real guest invitations are shown.
