# Myster beta 1.0 handoff

The owner reviewed this plan and requested a full handoff before starting a new conversation. Implementation belongs in that conversation with GPT Sol. This checkpoint contains documentation only.

## Starting point

- Repository [balinttel/music-card-game](https://github.com/balinttel/music-card-game), working branch `review/ui-ux`, [draft PR #14](https://github.com/balinttel/music-card-game/pull/14). The verified GitHub code baseline is `b68f202cf4f11c8a5621fa6cb4c6842a499461542b6693bc205e2647e2e7adec`. The workspace baseline was `ac1bab8` with the same tree. Local and remote histories diverge. Start from the verified remote head in the new conversation and avoid force-pushing the workspace history.
- Read [AGENTS.md](AGENTS.md), [HANDOFF.md](HANDOFF.md), [PROJECT_TRACKER.md](PROJECT_TRACKER.md), [DECISIONS.md](DECISIONS.md), [BUGS.md](BUGS.md), [TEST_RESULTS.md](TEST_RESULTS.md), and [README.md](README.md). Check the remote and actual deployments before coding. Keep a draft PR and leave main and production alone until the owner explicitly approves a merge or release.
- The [public no-login playtest](https://myster-playtest.balynth.chatgpt.site/) is the phone testing destination. [TV setup](https://myster-playtest.balynth.chatgpt.site/room.html) and [Join](https://myster-playtest.balynth.chatgpt.site/join.html) use a stateful Sites worker. Current site source is `/workspace/sites/myster-playtest` if available, revision `8ec0a90`. GitHub Pages serves static files and forwards room routes to a separate room service. Use the existing no-login playtest or a verified equivalent for testing. Avoid sending the owner back to the Cloud preview that previously denied access.
- Preserve the original YouTube motion gate, early preparation of an empty player, visible official player, pickup stop and bookmark resume. Preserve `countdown-test.html` and avoid the rejected PR #2. Keep the existing drag-to-place timeline, editable placement until deadline, turn lengths of 30/40/50/60/75/90 seconds, untimed steals, scoring, typo rules, host overrides and hidden pirospont.
- Owner observed that Scan & play started the TV timer, then the phone returned to Join without playback. The last deployed patch switched to a same-tab QRSong handoff and simulated Android intent rejection in Chromium. Real QRSong playback through that handoff remains unconfirmed. The installed QRSong scanner previously played ordinary Spotify tracks in the background on the owner's phone. QRSong says it offers no supported app-link generation for ordinary tracks, callback or automatic return. QRSong mode stays Spotify-only. No Spotify developer integration was approved.

## Checkpoints

### 1. Lobby admission and navigation

Fix joining from the TV invitation with both an external camera and an in-app **Scan invitation** action. The existing Join page accepts typing and reads the URL, but lacks an invitation scanner. Trace the issued URL, query and private invitation fragment, origin/path redirects, QR resolution and session restoration. Pages currently strips the query and fragment when forwarding Join. Reproduce the actual failing flow before attributing the phone failure to a specific cause. Keep code entry and image fallback. Bring shared side navigation to Join and keep room state when opening and closing menus. Preserve private/strict permissions, host approval, rotated invitations and reconnect. Validate incoming URLs against allowed app origins and avoid logging invitation secrets.

### 2. Catalogue and playback eligibility

The deployed standard catalogue has 20 decks, 1,627 track entries and 1,308 distinct Spotify tracks. Only 20 entries have a YouTube ID, representing 19 unique videos. Fifteen decks have no YouTube coverage. The user-supplied `Myster-results.csv` has 871 Spotify URLs matching the catalogue exactly, with 811 matched, 44 review and 16 missing. Seven video IDs repeat across 14 rows. Intro status is unknown throughout. Reconcile by Spotify URL, preserve established matches, validate candidate metadata and embeddability where available, and review duplicates or version conflicts before accepting links. Keep absent or uncertain matches visible as such. Avoid assuming that links are regionally playable or that intros were checked. Use metadata and simulated player events during development.

Workspace copy if available in the next conversation: `/workspace/myster-handoff/Myster-results.csv`. The owner can attach the original CSV if the new environment cannot see that path. The raw attachment is kept outside the public source repository.

Show playable track counts by provider. Exclude incompatible tracks before shuffle or room start and explain an empty or insufficient selection. Preserve recording deduplication in mixed decks.

### 3. TV playback and synchronized rounds

Default Host on TV to YouTube. Keep an explicit QRSong option. Give a dedicated extra phone a music role without a scoring slot. The TV displays the current song QR, timeline and clock. Players join separately. Use the existing **Scan to play** flow on the music phone and connect it to room state. The room server currently requires Spotify or QRSong payloads. Add provider-aware validation without revealing the answer to ordinary players. Scope scan acceptance to the assigned music phone, current round and current QR, and make retries safe.

Reuse the prepared YouTube player and face-down gate on the music phone. The existing server scan grace period is the timer baseline. Evaluate synchronizing with the YouTube `PLAYING` event so buffering or a late flip does not consume the placement window. Confirm the timing policy through tests, prevent duplicate starts, and retain host recovery for failed playback. QRSong uses the official scanner on the extra phone and needs a host timer fallback because there is no playback callback. Remove **Test QRSong** and the experimental app handoff from the primary experience.

### 4. Home and room setup

- Put **Scan to play** and **QR cards to scan** together as matching square cards. The first uses YouTube. The second displays deck cards for another phone to scan. The pairing is for physical-card play or bingo. Give **Live deck** a clear visual identity as the single-phone mode, using a distinct icon and minimal copy. Keep **Host on TV** and **Join a room** easy to find. Match the Myster palette, square cards and navigation.
- Remove Solo practice as a public mode. Keep computer players and difficulty in a testing section of the playtest build, as the replacement for testing alone. Hide them from release UI and enforce the release configuration server-side.
- Replace the target presets with an editable number and up/down controls, default 10, step 1 and inclusive range 5–17. Validate in the UI and on the server. Keep existing rooms readable.
- Make the steal settings entry read like an actionable settings button with icon, chevron and a live summary of selected fields and spending. Use an equal-size grid for Title, Artist and Year. Give **On your turn** its own styling, with Title and Artist checkboxes for earning a steal. If both are selected, offer Either/Both and preserve existing scoring semantics. Keep spending, card award and typo settings.
- Reserve accessible positions for information buttons. Save help topics for later and leave the copy unwritten until mechanisms are final. Topics include device requirements, QR/printed-card and bingo flows, Live deck, TV/YouTube and QRSong setup, stealing and pirospont, PIN and deck customization, and printing. Remove redundant explanatory copy while keeping necessary controls and feedback.

After this checkpoint, publish a synchronized frontend and worker build to the no-login playtest and verify both device arrangements before moving on.

### 5. Shared deck selector and QR cards

Use the host deck step as the visual baseline for the shared selector across Host, QR cards, Live deck, Print and Library. Use consistent cover art, grouping, ordering, search and playable counts while fitting each flow's selection needs. Support multiple decks where appropriate. Improve the QR cards deck selection screen and retain separate provider choices. Keep current deck progress where compatible.

### 6. Library, PIN and compact track editing

- Open **Deck library** on the deck overview. Provide a persistent Cards/List toggle in the top-right corner. Show two independently collapsible groups in order, **Basic decks** then **My decks**, with quickstarts. Basic decks should appear directly without importing. Keep the default **My deck** last. Reuse themed artwork for basic decks and vary simple colors and patterns for personal decks.
- Show a prominent PIN control in the header. Preserve existing PIN records and lock checks. The current PIN is per browser and origin. Browsing, play and export stay available. Gate edit, delete, import, customization and ordering behind the existing lock. Persist order and support keyboard as well as touch. Keep built-in originals recoverable with local customizations or hiding plus restore.
- List views expose matching pen and trash icons with accessible names and a confirmation dialog before delete. Track rows fit at most two lines, with adequate touch targets. On desktop display compact QR, YT and intro indicators with full text on hover or keyboard focus. Hide these tags on mobile. Preserve duplicate and possible cover flags, filtering and import/export.

### 7. Print selection and output

- Replace the Select cards submenu with an accessible sheet with search, filters, individual selection, select/clear all, a running count and a visible confirmation action. Reuse deck selection. Remove Preview size and fit the preview automatically. The old control only changes on-screen zoom.
- Verify the physical dimensions of the owner's Hitster edition before claiming exact fit. Current CSS is 60 × 60 mm, pending verification. Use physical CSS units, a calibration reference, correctly aligned fronts/backs, and preserve the QR quiet zone and contrast. Test PDF output, browser scaling and duplex alignment.
- Offer Black & white and Color. Color offers the original randomly assigned pastel gradients or lively pattern art. Keep assignments stable within each print job and give color treatments a white QR panel.

### 8. Regression, performance and release evidence

Run baseline and targeted checks at each checkpoint. Protect room admission, token rotation, privacy, reconnect, non-scoring music role, correct scan validation, countdown timing and deduplication, 5 and 17 boundary goals, steal rules, motion gate, pickup stop and bookmark, library lock and ordering, mobile row layout, printed QR decoding and duplex output. Test with simulated player events and report them separately from physical device evidence. Run Lighthouse on main routes with the 100/100 target and record actual results. Keep docs current with commit, PR, evidence, bugs and the next bounded task.

Phone-test links must work signed out over HTTPS and match the tested revision. Give direct links for (1) two phones, one open to QR cards and one to Scan to play, (2) TV/laptop plus dedicated music phone and joined player phones, with bots available for solo testing, and (3) one-phone Live deck. Include a short Xiaomi smoke test and identify what still requires physical confirmation. Maintain the production hold and do not assume automatic resume.
