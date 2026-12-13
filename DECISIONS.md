# Myster decisions

| Decision | Rationale |
| --- | --- |
| Static HTTPS GitHub Pages deployment from main | Fits the personal project and supports secure browser APIs such as camera access. The Pages settings previously showed main and the repository root. |
| Share deck data across both modes | One card can hold title, artist, editable original year, Spotify URL or QR payload, optional YouTube ID and edition. |
| Build the QRSong deck first | The owner already observed smooth Spotify playback through QRSong. A separate display leaves the scanning and playback on the Xiaomi. |
| Preserve the manual three-second countdown and motion gate | Reaching zero face up must stay silent. Pickup must stop sound and the next face-down placement should resume from the bookmark. |
| Use the official YouTube embed for full-song playback | The owner wants full songs and compliant playback. Preserve attribution and player visibility. The owner observed ad-free playback after switching to their Premium account with third-party cookies enabled. Ad behavior can vary by session or origin. |
| Keep app and deck preferences local | A static PWA can store deck data and game progress on the device. The owner has ruled out local music. |
| Design original cards | English UI, smooth pastel gradients with two or three related shades, minimal styling, and a subtle retro influence. Verify physical dimensions before matching other decks for duplex printing. |

Spotify PKCE and Web Playback SDK were considered in the original plan. The current playback paths are YouTube and QRSong. Verify current Spotify developer documentation before any future Spotify API work such as playlist import. Verify YouTube rules before making playback changes. Hungarian edition QR formats and mapping coverage still need research.
