if (location.hostname === 'balinttel.github.io' && location.pathname.startsWith('/music-card-game/')) {
  const page = location.pathname.slice('/music-card-game/'.length);
  // Existing browser-only libraries can still be exported from the old address.
  if (!(page === 'manage.html' && new URLSearchParams(location.search).get('recover') === '1')) {
    const destination = new URL('https://myster-phone-beta.balynth.chatgpt.site/');
    destination.pathname = '/' + page;
    destination.search = location.search;
    destination.hash = location.hash;
    location.replace(destination);
  }
}
