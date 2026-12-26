const hostedOrigins = new Set([
  'https://myster-playtest.balynth.chatgpt.site',
  'https://myster-phone-beta.balynth.chatgpt.site',
  'https://balinttel.github.io',
]);

export function parseInvitation(value, app = new URL(location.href)) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.username || url.password) return null;
  const localJoin = new URL('join.html', app).pathname;
  const allowed = url.origin === app.origin && url.pathname === localJoin ||
    hostedOrigins.has(url.origin) && url.pathname === (url.hostname === 'balinttel.github.io' ? '/music-card-game/join.html' : '/join.html');
  if (!allowed) return null;
  const code = url.searchParams.get('room')?.toUpperCase();
  if (!code || !/^[A-Z2-9]{6}$/.test(code)) return null;
  const token = new URLSearchParams(url.hash.slice(1)).get('invite');
  return { code, token: /^[\w-]{32}$/.test(token ?? '') ? token : null };
}
