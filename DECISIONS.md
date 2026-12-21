# Myster decisions

| Decision | Rationale |
| --- | --- |
| Offer a library edit PIN for shared devices | The beta has local decks and no accounts. A salted verifier stays in browser storage. One tab can unlock temporarily without granting edit access to other tabs. Backups exclude the PIN. |
| Reuse known pairings and offer optional Wikidata lookup | Spotify imports remain Spotify-only until the user saves YouTube suggestions. Local matching works offline and the public lookup needs no YouTube Data API credentials. The official IFrame player still handles playback. |
| Keep example songs available as CSV and matching data | Remove the extra starter deck action from the library while preserving existing decks. |
| Static HTTPS GitHub Pages deployment from main | Fits the personal project and supports secure browser APIs such as camera access. The Pages settings previously showed main and the repository root. |
| Share deck data across both modes | One card can hold title, artist, editable original year, Spotify URL or QR payload, optional YouTube ID and edition. |
| Use Spotify for QRSong playback | The owner confirmed the QRSong test worked and prefers Spotify background playback to avoid showing the answer. QRSong mode and printing accept direct Spotify tracks and supported QRSong card IDs. Select Spotify in the QRSong app for provider cards. |
| Start beta playback on the detected face-down flip | The owner removed the beta countdown after testing early preparation. Manual Start round or a recognized QR arms playback. Face-up silence, pickup stop and bookmark resume still apply. The Pages prototype keeps its countdown. |
| Use the official YouTube embed for full-song playback | The owner wants full songs and compliant playback. Preserve attribution and player visibility. The owner observed ad-free playback after switching to their Premium account with third-party cookies enabled. Ad behavior can vary by session or origin. |
| Read public Spotify playlist links through QRSong | Myster uses the QRSong website preview with a playlist ID. It does not use Spotify developer credentials, the Spotify Web API or an embedded Spotify player. Keep the local importer available for privacy and provider changes. QRSong decks retain Spotify links only for these imports. |
| Keep decks local and portable | Named decks share one active selection per browser. The legacy deck loads as My deck. JSON preserves the library and CSV moves an individual deck. Backup restore adds copies. |
| Prepare the empty player by default in the flip-to-play beta | The phone traces showed reduced setup time. Use `?prepare=0` to compare the cold path. The song is requested only after the face-down gate. |
| Link unfamiliar HTTPS codes by exact payload | Users can add a verified video to a card or import a mapping. Guessing an edition or song from an opaque QR ID risks playing the wrong track. |
| Design original cards | English UI, smooth pastel gradients with two or three related shades, minimal styling, and a subtle retro influence. Verify physical dimensions before matching other decks for duplex printing. |

Spotify PKCE and Web Playback SDK were considered in the original plan. The current playback paths are YouTube and QRSong. Verify current Spotify developer documentation before any future Spotify API work such as playlist import. Verify YouTube rules before making playback changes. Hungarian edition QR formats and mapping coverage still need research.
