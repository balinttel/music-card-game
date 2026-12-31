# Myster base decks

## Production genre deck refresh

The shared online library overrides the two packaged decks below on the [production site](https://myster-phone-beta.balynth.chatgpt.site/manage.html).

| Deck | Cards | YouTube links | QRSong links |
| --- | ---: | ---: | ---: |
| Punk rock & nu metal | 82 | 73 | 82 |
| Hungarian trash & party rap · Explicit | 65 | 55 | 64 |

Punk rock & nu metal adds 24 tracks, including five from Rise Against, and keeps five pre-1980 recordings. Hungarian trash & party rap adds 11 tracks from Fürgerókalábak, Hétköznapi Csalódások, Rózsaszín Pittbull, Aljas Kúszóbab and Cetli. Cetli’s “Vallomás” uses the artist’s 2014 upload. The saved library keeps the exact deck IDs for game setup and printing.

Spotify catalogue metadata identifies the track links. Matched YouTube additions use title and channel metadata. Regional playback and video intros still need a device check.

## Christmas songs and bingo credits

**Christmas songs** adds 30 recordings spanning 1957–2021. Each has a Spotify track ID and an explicit performer classification. Ten also have YouTube IDs whose title and channel metadata matched. Spotify track metadata came from [Spotify Christmas Hits](https://open.spotify.com/playlist/37i9dQZF1DX0Yxoavh5qJV). Embedding and regional playback still need a device check.

Bingo distinguishes solo artists, groups, and co-billed collaborations. Featured artists are credited separately. Every basic deck has a classified subset. Existing cards use known exact artist names and explicit featuring credits. Classical classifications follow the credited performers for the specific recording. Cards without a verified type can be reviewed using the library filter. Set the type or featured artists in the song editor. CSV and JSON exports preserve those fields. In QR Cards and Print, choose **Only cards with a known artist type** for a classified set.


Open **Deck library → Browse base decks** and add the decks you want to keep in this browser. TV rooms, solo practice and QR decks load the catalog automatically. Pick your main deck and check any extras in **Include more decks**. YouTube uses decks saved in your library. The built-in catalog contains Spotify links for QRSong. YouTube play uses cards that have YouTube links.

| Deck | Cards |
| --- | ---: |
| International classics, 1950–2026 | 231 |
| Hungarian classics, 1970–2026 | 112 |
| Classic metal, 1970–1990 | 65 |
| Heavy metal, all eras | 85 |
| Punk rock and nu metal | 75 |
| Rap hits, 1990–2020 | 70 |
| Hungarian hits, 2000s | 65 |
| Hungarian hits, 2010s | 65 |
| Hungarian hits, 2020–2026 | 65 |
| International hits, 2000s | 70 |
| International hits, 2010s | 70 |
| International hits, 2020–2026 | 70 |
| Hungarian alternative | 65 |
| Hungarian trash and party rap, explicit | 60 |
| Electronic beats, 2000–2026 | 76 |
| Classical Top 150 | 150 |
| Bach & the Baroque | 51 |
| Mozart & the Classical Era | 44 |
| The Romantic Era | 103 |
| Late 1800s & Early 1900s | 35 |

The international base deck has three songs per year. The Hungarian base deck has one in 1972 and 1976 and two in every other year. The separate decade packs are curated hit selections. They do not reproduce official chart rankings. The explicit pack is opt-in and uses Spotify's explicit labels.

### Recordings and years

The catalog uses Spotify track links from searches and public playlists. A~E informed the selection, especially Hungarian alternative and modern Hungarian picks. The pack contains individual song links without the private playlist or account details.

For dates we used QRSong's original-year field where it was available, Spotify release metadata, and manually chosen recording dates for anchor tracks. The timeline year refers to the recording or version in the card. Album editions and reissues can give later dates, particularly for archival tracks. The catalog is a first edition for playtesting. Full discographic review and playback availability in the user's market are pending.

Sources include the [Filtr '60s collection](https://open.spotify.com/playlist/4ZuX2YvKAlym0a8VozqV1U), the [Hungarian classics collection](https://open.spotify.com/playlist/7cpcRrShMygvTN8tPQVePE), the [Hungarian 2000s hits collection](https://open.spotify.com/playlist/0PGpIEfVdeQaJ4ebdgLGEy) and [Tomorrowland MainStage](https://open.spotify.com/playlist/0yS25E7g9xQZ1Dst5SqUZn).

### Duplicates

Use **Duplicates and possible covers** in the deck library to review matching cards. The app detects shared playback links and matching title, artist and year. Same-title tracks and version labels are warnings for review. Different songs can share a title, and the same artist can release several recordings of a song. To correct a card, open it and edit its details or delete it. Imports can skip exact duplicates and keep possible covers. Combined games use one card per exact recording and leave the source decks intact.

## Classical dates and recordings

The Top 150 is a curated overview of recognizable works and movements. The era decks include Bach and Mozart alongside other composers and intentionally share some cards with the overview. The mixed selector drops repeated recordings. Different movements can appear as separate cards.

The card uses the original work's composition, premiere or first publication year. For works with uncertain dates, the card uses a conventional approximate year. The recording or arrangement can be much newer. The edition field identifies performers when Spotify provided them.

Recording sources include [100 of the most famous classical music pieces](https://open.spotify.com/playlist/2AIyLES2xJfPa6EOxmKySl), [Best Classical Music of All Time](https://open.spotify.com/playlist/2ORtw9DNaLeuvvExilqX7O), and [The 50 Greatest Pieces of Classical Music](https://open.spotify.com/album/0bgjJ99UFbk0yBOzjJl7cq). Availability can vary by market.

## YouTube review

The catalogue was checked against Wikidata by exact Spotify track ID. Tracks with a usable audio candidate from an artist Topic channel or an official audio upload get a YouTube ID. A metadata match is not an opening audio check. The editor keeps **Unreviewed**, **No added intro**, and **Long video-only intro** separate. Existing library copies can still be edited independently.

The current review CSV has 1,308 distinct tracks, including 19 link
assignments based on official-audio metadata and 418 tracks with leads to
review. A [public cross-reference](https://www.kaggle.com/datasets/salvatorerastelli/spotify-and-youtube) added leads for 177 previously unmatched tracks. The 871 tracks with no lead need a deeper search. Metadata alone
does not verify the opening of a video.

Run the [candidate search script](scripts/find-youtube-candidates.mjs) from
this checkout using Node 22 or later. It reads the review CSV, searches the
official YouTube Data API and writes a separate review copy. Set
`MYSTER_YOUTUBE_API_KEY` in the runner's environment using a key with YouTube
Data API v3 enabled. Do not put credentials in the CSV or the repository.

```sh
node scripts/find-youtube-candidates.mjs ../Myster-YouTube-Review-v2.csv ../Myster-YouTube-API-Review.csv 100
```

The last argument caps requests per run. Review the project's current
[YouTube quota](https://developers.google.com/youtube/v3/determine_quota_cost)
before choosing a limit. The same command continues from its output, with
tracks that have no earlier lead first. It tries alternate wording for empty
results after the first pass. Search results remain candidates until the
recording and opening are checked.

## Beta 1.0 YouTube reconciliation

The private results file joins to 871 distinct Spotify tracks by exact URL. Of 811 marked matched, 705 compatible YouTube IDs were added to 877 card occurrences. The remaining 92 have metadata or version conflicts and 14 share video IDs. Another 44 rows require review and 16 are missing. All prior video IDs were preserved. Classical cards credit composers, so matching also considers the supplied performer and recording evidence alongside the work title.

Run `node scripts/reconcile-youtube-catalogue.mjs <private-csv> <private-report>` to generate a report. Append `--apply` to fill compatible missing IDs after review. Subsequent runs report previously applied matches as preserved. Do not publish the private files. Counts indicate link coverage only. No playback, intro timing, regional access or embeddability is implied.

## Second CSV pass

The 454-row submission covers 454 distinct Spotify tracks without a previously supplied YouTube URL. The importer accepted 373 compatible IDs, added them to 468 card occurrences and preserved all existing IDs. It held 24 metadata conflicts and 45 rows flagged for review. Twelve rows had no candidate. The earlier 150 candidates are still open, for a total of 231 tracks without a YouTube link. Coverage is 1,107 of 1,338 distinct tracks and 1,375 of 1,657 card occurrences. The CSV's metadata and intro estimates do not establish device playback or regional embedding. Intro flags were left unchanged.
