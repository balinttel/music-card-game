import { playLink, songQR } from './music-link.mjs';
import { starterSongs } from './starter.mjs';
const track = starterSongs[0].spotifyUrl;
const link = playLink(track);
if (link) document.getElementById('direct').append(link);
const update = () => { document.getElementById('fallback').hidden = location.hash !== '#scan-song'; };
window.addEventListener('hashchange', update);
update();
document.getElementById('check').append(songQR(track, 'Spotify test track for QRSong'));
