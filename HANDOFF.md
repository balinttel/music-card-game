# Myster handoff

Myster is an original English-language music timeline card game. The owner develops primarily on PC and tests on a Xiaomi 17T Pro with Android and Chrome. The phone is also a backup development device. The owner has YouTube and YouTube Music Premium. The exact Android, HyperOS and Chrome build numbers are unrecorded. Use the GitHub account balinttel for the [repository](https://github.com/balinttel/music-card-game).

## Start here

1. Inspect the repository and the current Pages deployment. Look up the latest documentation PR if these files are still on its branch. Read [AGENTS.md](AGENTS.md), [PROJECT_TRACKER.md](PROJECT_TRACKER.md), [DECISIONS.md](DECISIONS.md), [BUGS.md](BUGS.md), [TEST_RESULTS.md](TEST_RESULTS.md), and [README.md](README.md).
2. Use the [verified working baseline](https://github.com/balinttel/music-card-game/commit/114defe6448a929f67a1a51afe1da8ed0fbee73afa4b891bf4f96535356de04b). GitHub Actions recorded a [successful Pages deployment](https://github.com/balinttel/music-card-game/actions/runs/49048538928) for that commit. The [live phone test](https://balinttel.github.io/music-card-game/countdown-test.html) is the countdown prototype. [PR #1](https://github.com/balinttel/music-card-game/pull/1) provided the baseline. [PR #2](https://github.com/balinttel/music-card-game/pull/2) is the rejected lock-recovery experiment. Its branch `fix/playback-lock-recovery` is available for reference.
3. The live version resumes satisfactorily according to the owner. The 3.5-second resume delay and stutter were reported for PR #2. Lock recovery remains unresolved. Keep the manual countdown and hard face-down gate, pickup stop, and resume behavior intact.
4. Plan the next development checkpoint before coding. Verify available unattended execution and preview capabilities. Present a checkpoint plan and get the owner's GO before building. Save progress in commits and PRs so another conversation can continue. Usage resets and automatic continuation are unverified.

## Two play modes

- **QRSong** is first priority for a playable game. Show a large QR code on a PC, tablet or second phone. Scan with QRSong on the Xiaomi and play through Spotify there. Hide song details until the player flips or reveals the card in Myster. Verify a working QR payload before expanding the deck. A QR that opens a custom-card creation page does not count as successful playback.
- **YouTube** is the single-phone version. Keep the official embedded player visible when playing. The user manually starts a three-second countdown. At zero a face-up phone must remain silent until it lies face down. Picking up the phone stops playback. Flipping down again resumes at the saved position. Build diagnostics around the current prototype before changing its timing. A lock may interrupt playback. Preserve the round and bookmark where Android and Chrome permit, and require the face-down gate again on recovery.

Use a static HTTPS PWA on GitHub Pages with original Myster styling, smooth pastel gradients and two or three close shades per card. No local music. Develop on separate feature branches and provide a direct clickable HTTPS link for each build tested on the phone. Give a separate link to the changed source. See the tracker for later deck editing, QR scanning, edition research and duplex printing.

## PWA and QR deck checkpoint

The feature branch adds an installable static shell and a QR deck with reveal, next, shuffle and local progress. The two QRSong sample payloads came from the center column of the [provider example PDF](https://www.qrsong.io/assets/images/example.pdf). The Spotify starter is a direct track QR and its acceptance by QRSong is unverified. First phone check: show the first card on another screen and scan in QRSong on the Xiaomi. Confirm audible playback and compare the revealed answer. Next checkpoint is the integrated YouTube mode and playback diagnostics.

## YouTube checkpoint

[Draft PR #4](https://github.com/balinttel/music-card-game/pull/4) contains the PWA and QR deck. The next branch adds an integrated YouTube page with a track-specific session bookmark and diagnostic events. It retains the original thresholds, player teardown and recreation, and manual playback fallback. See [YouTube embedded player rules](https://developers.google.com/youtube/terms/required-minimum-functionality). Run both countdown paths on the Xiaomi and export or copy the timestamps before considering latency tuning. The next development checkpoint is shared deck editing and CSV.

## Morning handoff

The work is split across [PWA and QR deck](https://github.com/balinttel/music-card-game/pull/4), [YouTube and diagnostics](https://github.com/balinttel/music-card-game/pull/5), and the deck-management branch stacked above them. Review in that order. The live Pages countdown file is unchanged. The scheduled run and manual retry occurred this morning. If a later run is interrupted, resume from the highest committed branch and check its actual status before editing.

The current branch adds local card editing, CSV append import and export, camera and image QR scanning, and a 60 mm print preview. This dimension follows the public QRSong FAQ. The mirrored print preview was checked in Chromium. Physical alignment still needs a test sheet. See [Hungarian Hitster compatibility](HITSTER_COMPATIBILITY.md) for what is known per edition.

### Xiaomi checks

1. On a PC or second display, open the authenticated [temporary QR deck preview](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/deck.html). Scan the first sample in QRSong on the Xiaomi. Confirm audible playback, then reveal and compare the song. Check whether locking the phone exposes the answer.
2. On the Xiaomi, open the [temporary YouTube preview](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/youtube.html). Start face up and wait for zero, then flip down, pick up and flip down again. Record how long playback takes to become audible and whether it returns near the same point. Repeat with a lock and unlock. Copy the diagnostics and record the browser version. Compare with the [live countdown baseline](https://balinttel.github.io/music-card-game/countdown-test.html).
3. In the [temporary deck editor](https://9029cb1e94308191882517dd47b0c8c8--3000--preview.chatgpt.site/manage.html), scan a Spotify track QR with the camera. Confirm the editor prefills the URL without opening it and the camera stops after the scan.

The Cloud links require the owner's signed-in session and a running preview environment. The port served the exact feature pages locally and the hosted endpoints returned an authentication challenge from an unsigned client. These are temporary phone-test links. The preview origin and live Pages each keep their own deck data. Use CSV to move a deck between them.

The next checkpoint is the first Xiaomi QRSong and YouTube comparison. Expand the built-in QR deck only after confirming the first scan starts the right song. Preserve the existing player and motion thresholds while comparing timings.
