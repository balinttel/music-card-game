# Myster on your Wi-Fi

## Start a game

1. Unzip the folder on a laptop or desktop with [Node.js LTS](https://nodejs.org/) installed. Open **Start Myster.bat** on Windows or **Start Myster.command** on macOS. You can also run `node server/local.mjs` inside the folder from a terminal. No dependency installation is needed to play.
2. Keep the window open. Copy the printed TV address into a browser on your TV or laptop. It ends in `/room.html`. If several appear, use the address of the Wi-Fi network shared with your guests. A laptop connected to the TV over HDMI works too.
3. Choose a deck, turn length, winning score, join policy and steal settings. The party mix has 21 songs. **Open a Myster backup** reads a library JSON exported from another browser or device and offers its decks for this session. It leaves your stored library untouched. Base decks appear automatically. Open **Include more decks** to combine them. Choose at least two distinct Spotify or QRSong tracks in total. The host samples up to 300 unique tracks. See [base deck details](DECK_CATALOG.md).
4. Select **Create room**. Each player scans the lobby QR with the phone's regular camera and enters a name. They can also type the join address on the TV and the six-character code. In the default Private room, the host accepts players who type the code. No Myster account is needed. Start with 2–10 players including any computer seats. For one screen choose **Solo practice** instead. You can practise scoring without music.
5. Select **Set music phone** in the lobby to let a player handle music. They can use an eligible direct link or scan the TV in QRSong with Spotify selected. Android handoff for ordinary Spotify links is experimental. A spare phone can also scan the song. If QRSong rejects a Spotify track, a regular camera can open it on the spare phone, with its screen out of view. The host or music player presses **Start timer** once the music begins. Stop playback on the music phone at the reveal. Use **Skip song** before starting the timer if a recording is unavailable.

## Room invitations

| Who can join | How it works |
| --- | --- |
| Private (default) | The invitation QR admits guests. Typing the six-character code sends a request to the host. |
| Strict | The host approves each guest, including guests who scanned the QR. Use this mode if you might share a screenshot of the lobby. |
| Friends | Anyone with the six-character code can join while the lobby is open. |

Use **Accept** or **Decline** beside each name. **Lock lobby** clears pending requests and pauses all new admissions. **New invite QR** expires the old QR and clears pending requests. Seated players keep their seats. If you remove someone with a copy of the invitation, rotate the QR or lock the lobby before reopening admission. Rooms lock automatically when the host starts the game. An approved player can reload their current tab and recover their seat.

Each group uses its own room code and game state. The server can hold up to 64 rooms. Games last up to four hours before their data is cleared. Closed tabs can lose access to their seats.

## Play

Everyone starts with the same one-card timeline. Take turns in joining order. Listen for the release year. The TV shows everyone’s cards with the year and artist. On your turn, drag the **?** card along your year-only timeline, or use the arrows. Press **Submit placement** before the clock runs out. A matching year fits on either side.

You can draft the artist, title and year while placing your card. Choose **Scroll years** or type the year. After locking your placement, use **Submit tips**. You can submit blank to pass. A correct placement adds the song to your timeline. Naming the title or artist earns one steal even if your placement was wrong. You can earn both rewards. A successful tip closes the round before anyone can spend a steal. Under **Spelling, card and tip rules** the host can require the title, artist or both.

After time runs out you cannot change or submit a placement. If you already placed, your pending tips can still win during overtime. A correct challenger closes your tips. Missing the deadline only puts the current song at risk. Earlier cards and existing steals stay yours. The default goal is 10 cards including the first card. If the deck runs out earlier, the longest timeline wins and ties are shared.

### Steals

- Everyone starts with zero steals. Each phone shows how many are left.
- On another player's turn, any other player can tap **Tip** and quietly name the title or artist for a secret **pirospont**. Submit before the reveal. A correct quiet guess is worth one pirospont. These never change the main score. The final screen names the leader or tied leaders separately.
- Players with steals can tap **Steal** when the steal window opens. Each gets one submission. The host selects title, artist, release year or a combination. The first complete answer received by the server wins. If nobody gets everything, the first partial answer with a correct title or artist wins. Year alone only wins when it is the only field selected. The window can close early when all eligible players have submitted.
- A successful challenger earns one steal. By default they also need the exact four-digit year to take the card, and only a misplaced or unplaced card can transfer. The host can instead allow credit only, allow a missed card without the year, or allow an exact-year steal even on a correctly placed song. The host’s choice applies only to the current song.
- By default an accepted submission costs one steal, even on a miss. The host can charge only the winner or let players keep eligibility forever. No submission means no charge. A rejected late submission costs nothing. With the default rule a winner spends one and earns one back, so the balance stays the same.

### Spelling and disputed steals

Before creating the room, open **Spelling, card and tip rules** and choose **Typo tolerance**. The same rule applies to tips, steals and quiet guesses. All settings ignore capitalization, accents, punctuation and spaces. You can omit a featured artist. A missing, extra or substituted letter or a pair of swapped neighboring letters counts as one typo.

| Setting | Allowed typos in each title or artist |
| --- | --- |
| Strict | None |
| Standard (default) | One from 5 characters, so “Septmeber” counts for “September” |
| Relaxed | One from 5 characters and two from 9 characters, so “Septambor” also counts |

Myster counts the letters and digits in the expected answer after removing spaces and punctuation. Short names such as ABBA must match. The digits in a title or artist must match in order. The release year always needs all four digits exactly right.

If the group thinks a rejected answer deserves the steal, the host can choose **Review steals** on the TV after the reveal. The TV shows submissions in arrival order, with the automatic verdict for each field. Select a player, check who would get the card, then press **Award steal** for that player. Only a challenger who submitted a title or artist in time can receive the override. Guests' phones never receive the submitted text. Quiet guesses stay secret.

The decision replaces the automatic winner and recalculates the steal balances and the current card using the room rules. Earlier cards are safe. Use **Undo override** to restore the original result before **Next song** or **Confirm final score**. When a review could affect the final score, secret pirospont results stay hidden until confirmation.

## Network and privacy

Use a trusted private network. Allow the server on private networks only if a firewall asks. The host uses HTTP on port 3000 and listens on all network interfaces. Keep the server off the public internet. Guest Wi-Fi isolation, VPNs or a firewall may prevent devices from reaching each other. Use the same Wi-Fi and the printed LAN address, never localhost on another device. The room works over the LAN. Streaming needs internet access and a working QRSong and Spotify setup.

Only the selected cards and game state go to the LAN host. The server keeps rooms in memory for up to four hours. Keep the same tab open on each phone. Reloading can recover the seat through that tab's session storage. Closing the tab can lose the seat. **Close room** ends the room. Stop the server with Ctrl+C to clear all rooms.

Myster's separate camera, motion, install and edit-PIN features require a secure browser context on many devices. Use the original HTTPS app for these features. The LAN game needs none of them. Your deck library belongs to its original browser and address. To bring your own deck, export a JSON library backup there and open it on the host.
