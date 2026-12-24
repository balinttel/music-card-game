const contextKey = 'myster.room.playback';

export function connectRoomPlayback(videoId, stop) {
  const button = document.createElement('a');
  button.className = 'button';
  button.href = 'join.html';
  button.textContent = 'Back to room';
  document.querySelector('#action').parentElement.append(button);
  let context, session;
  try {
    context = JSON.parse(sessionStorage.getItem(contextKey));
    session = JSON.parse(sessionStorage.getItem('myster.party.phone'));
  } catch { /* The phone can return to the lobby to scan again. */ }
  if (!context || session?.code !== context.code || videoId !== context.id) return null;
  let notified = false;
  let playing = false;
  let timer;
  let closed = false;
  const close = () => {
    closed = true;
    clearTimeout(timer);
    try { sessionStorage.removeItem(contextKey); } catch { /* Storage is optional. */ }
  };
  button.addEventListener('click', close);
  async function check() {
    try {
      const action = playing && !notified ? 'music-playing' : 'state';
      const response = await fetch('api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...session, action, round: context.round, payload: context.scanCode }),
        signal: AbortSignal.timeout(4500),
      });
      const state = await response.json();
      if (closed) return false;
      if (state.error || !state.dedicatedMusic || state.round !== context.round || state.scanCode !== context.scanCode ||
          !['cue', 'lead-in', 'turn', 'steal'].includes(state.phase)) {
        close();
        stop();
        return false;
      }
      if (action === 'music-playing') notified = true;
      return true;
    } catch { return null; }
    finally {
      if (!closed) timer = setTimeout(check, playing && !notified ? 200 : 550);
    }
  }
  return {
    connect: check,
    playing() {
      if (playing) return;
      playing = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
        void check();
      }
    },
  };
}
