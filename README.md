# Myster

Personal music timeline card game PWA. The repository contains browser prototypes served by GitHub Pages.

- [Live project home](https://balinttel.github.io/music-card-game/)
- [Live YouTube countdown test](https://balinttel.github.io/music-card-game/countdown-test.html)

Myster has two planned play modes. The YouTube mode uses a single phone with motion controls. In QRSong mode, Myster displays a virtual deck on one screen while QRSong scans the cards and plays music on another device.

Start with the [handoff](HANDOFF.md) and [tracker](PROJECT_TRACKER.md). See [decisions](DECISIONS.md), [known issues](BUGS.md), [test results](TEST_RESULTS.md), and [repository instructions](AGENTS.md) before changing playback.

## Running the feature preview locally

From the repository root, run `python3 -m http.server 3000` and open [Myster on localhost](http://localhost:3000). Other devices need HTTPS for features such as camera access. The QR deck and local editor can load offline after the app shell is cached. Playback streams from the provider and requires internet.

Run the regression suite with `npm ci`, then `MYSTER_CHROME_EXECUTABLE=/usr/bin/chromium npm test` on Linux with Chromium installed. Use `npm test` if Chrome is installed at the standard location. For the phone checklist and feature branch status, see the [handoff](HANDOFF.md).
