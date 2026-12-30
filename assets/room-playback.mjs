export function connectRoomPlayback(onState, onError) {
  let session;
  try { session = JSON.parse(sessionStorage.getItem('myster.party.phone')); }
  catch { /* Storage may be disabled. */ }
  if (!session?.code || !session.key) return null;

  let state;
  let timer;
  let pending = false;
  let closed = false;
  const queue = [];

  function schedule(delay) {
    clearTimeout(timer);
    if (!closed && !pending) timer = setTimeout(sync, delay);
  }

  async function sync() {
    if (closed || pending) return;
    pending = true;
    const event = queue[0];
    let offline = false;
    try {
      const response = await fetch('api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...session, ...(event ?? { action: 'state' }) }),
        signal: AbortSignal.timeout(4500),
        keepalive: true,
      });
      const next = await response.json();
      if (closed) return;
      if (response.status >= 500 || response.status === 409) throw new Error('Room unavailable');
      if (event) queue.shift();
      if (next.closed) {
        closed = true;
        onState(null);
      } else if (!next.error && next.dedicatedMusic && next.provider === 'youtube') {
        state = next;
        onState(next);
      } else if (event) onError(next.error);
      else {
        closed = true;
        onState(null);
      }
    } catch {
      offline = true;
      if (!state) onState(undefined);
    } finally {
      pending = false;
      schedule(offline ? 750 : queue.length || event ? 0 : 400);
    }
  }

  function send(action, details = {}) {
    if (closed || !state) return;
    const event = { ...details, action, round: state.round, phase: state.phase };
    if (action.startsWith('music-')) event.payload = state.scanCode;
    if (queue.some(item => item.action === action && item.round === event.round) &&
        ['next', 'next-player', 'end-steals', 'music-next', 'continue-round', 'reveal', 'skip-player', 'music-ended'].includes(action)) return;
    queue.push(event);
    clearTimeout(timer);
    void sync();
  }

  return { connect: sync, send, playing: () => send('music-playing'), paused: () => send('music-paused') };
}
