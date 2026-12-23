// The public QRSong playlist preview is a website integration, not a versioned API.
// Send only the playlist ID and preview settings, never the share token or local deck.
const endpoint = 'https://api.qrsong.io/spotify/playlists';

export function spotifyPlaylistId(value) {
  const input = value.trim();
  const uri = /^spotify:playlist:([A-Za-z0-9]{22})$/.exec(input);
  if (uri) return uri[1];
  let url;
  try { url = new URL(input); } catch { return null; }
  if (url.origin !== 'https://open.spotify.com' || url.username || url.password) return null;
  return /^\/(?:intl-[a-z]{2}\/)?(?:embed\/|user\/[^/]+\/)?playlist\/([A-Za-z0-9]{22})\/?$/.exec(url.pathname)?.[1] ?? null;
}

async function preview(path, options, signal) {
  const response = await fetch(endpoint + path, {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cache: 1, slug: 0, ...options }), signal,
  });
  if (response.status === 429) throw new Error('QRSong is busy. Try again later or import a file.');
  if (response.status >= 500) throw new Error('QRSong is unavailable. Try again later or import a file.');
  const result = response.ok && await response.json();
  if (!result?.success || !result.data) {
    throw new Error('QRSong couldn’t open this playlist. Use a public playlist you created or import a file.');
  }
  return result.data;
}

function spotifyRow(track) {
  const date = /^(\d{4})(?:-|$)/.exec(track?.releaseDate)?.[1];
  const year = /^[1-9]\d{3}$/.test(track?.trueYear) ? track.trueYear : date;
  const id = track?.id;
  const url = typeof id === 'string' && /^[a-zA-Z0-9]{22}$/.test(id)
    ? 'https://open.spotify.com/track/' + id : '';
  return {
    title: track?.name, artist: track?.artist, year: year || '',
    spotifyUrl: url || track?.spotifyLink || track?.link || '',
  };
}

export async function loadSpotifyPlaylist(value, signal) {
  const playlistId = spotifyPlaylistId(value);
  if (!playlistId) throw new Error('Paste a full open.spotify.com/playlist/… link or a Spotify playlist URI.');
  if (/^37i9dQZ(?:F1D[XZ]|F1E|EVX)/.test(playlistId)) {
    throw new Error('QRSong can’t read Spotify editorial or personalized playlists. Copy the songs to your own public playlist and use its link.');
  }
  try {
    const info = await preview('', { playlistId, locale: 'en' }, signal);
    if ((info.playlistId ?? info.id) !== playlistId) throw new Error('QRSong returned a different playlist. Check the link.');
    const data = await preview('/tracks', { playlistId, allowDuplicates: true }, signal);
    if (!Array.isArray(data.tracks) || !data.tracks.length) {
      throw new Error('QRSong returned no songs. Check that your playlist is public and contains Spotify tracks.');
    }
    const rows = data.tracks.map(spotifyRow);
    const skipped = Number(data.skippedTracks?.total) || 0;
    const total = Math.max(Number(info.numberOfTracks) || 0, Number(data.totalTracks) || 0, rows.length + skipped);
    const summary = ['QRSong returned ' + rows.length + ' of ' + total + ' tracks.'];
    if (skipped) summary.push('Skipped by QRSong: ' + skipped + '.');
    if (data.maxReached || total > rows.length + skipped) {
      summary.push('Incomplete playlist. Use a file to import the full list.');
    }
    return { name: String(info.name || 'Spotify playlist'), rows, keepDuplicates: true, summary: summary.join(' ') };
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error('Couldn’t read the QRSong preview. Check your connection or import a playlist file.');
    }
    throw error;
  }
}
