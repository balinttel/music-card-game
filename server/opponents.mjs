// Schedule once per phase. Requests replay due events in order, even if the
// host switches away to QRSong and no browser polls during the turn.
export function planOpponents(game, start) {
  const song = game.songs[game.round - 1];
  const accuracy = { easy: .32, medium: .57, hard: .82 }[game.difficulty];
  const tasks = [];
  for (const [i, player] of game.players.entries()) {
    if (!player.computer) continue;
    function schedule(action, delay, data) {
      tasks.push({ action, index: i, at: start + Math.round(delay * 1000), ...data });
    }
    const answers = {};
    for (const field of ['title', 'artist', 'year']) {
      const hit = Math.random() < (field === 'year' ? accuracy / 2 : accuracy);
      answers[field] = hit ? String(song[field]) : field === 'year' ? String(song.year + 1) : 'Pass';
    }
    if (game.phase === 'steal') {
      if (i !== game.turn && player.credits) {
        schedule('steal', 2 + Math.random() * Math.min(10, game.stealSeconds - 3), { answers });
      }
    } else if (i === game.turn) {
      const line = player.timeline;
      const correct = line.filter(card => card.year < song.year).length;
      const slot = Math.random() < accuracy ? correct : Math.floor(Math.random() * (line.length + 1));
      const delay = 4 + Math.random() * 6;
      schedule('place', delay, { slot });
      schedule('tip', delay + 4 + Math.random() * 6, { answers });
    } else if (!player.credits) {
      schedule('quiet', 2 + Math.random() * 5, { answers });
    }
  }
  return tasks.sort((a, b) => a.at - b.at);
}
