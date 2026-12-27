const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);

export function isYouTubeId(value) {
  return typeof value === 'string' && videoIdPattern.test(value);
}

function asHttpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch { /* QR codes can contain text as well as URLs. */ }
  return null;
}

function youtubeId(url) {
  if (!url) return null;
  let id;
  if (url.hostname === 'youtu.be') {
    id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  } else if (youtubeHosts.has(url.hostname)) {
    id = url.pathname === '/watch' ? url.searchParams.get('v')
      : /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  }
  return isYouTubeId(id) ? id : null;
}

export function youtubeVideoId(value) {
  return youtubeId(asHttpsUrl(value));
}

function spotifyId(value, url) {
  const uri = /^spotify:track:([A-Za-z0-9]{22})$/.exec(value);
  if (uri) return uri[1];
  if (url?.hostname !== 'open.spotify.com') return null;
  return /^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/.exec(url.pathname)?.[1] ?? null;
}

export function resolveScan(payload, cards) {
  const value = payload.trim();
  const url = asHttpsUrl(value);
  const direct = youtubeId(url);
  if (direct) return { videoId: direct };

  const track = spotifyId(value, url);
  const matches = cards.filter(card => card.qrPayload === value ||
    (track && track === spotifyId(card.spotifyUrl, asHttpsUrl(card.spotifyUrl))));
  const ids = [...new Set(matches.map(card => card.youtubeId).filter(isYouTubeId))];
  if (ids.length === 1) return { videoId: ids[0] };
  if (ids.length > 1) return { message: 'This code matches more than one YouTube video in your deck. Check the matching cards in Deck library.' };

  if (track || matches.length || url?.hostname === 'api.qrsong.io' || url?.hostname === 'qrsong.io') {
    return { message: 'Code read. No YouTube video is linked to this card. Add a card with this code and a YouTube video ID in Deck library.' };
  }
  return { message: 'Code read. Scan a YouTube video QR, or a music card linked to a YouTube video in your deck.' };
}
