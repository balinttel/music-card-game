import { loadBaseDecks } from './deck-picker.mjs';
import { cardPayload } from './cards.mjs';
import { youtubeVideoId } from './scan-target.mjs';
import { playableMix, recordingDuplicates } from './deck-mix.mjs';
import { parseInvitation } from './room-invitation.mjs';
import { render } from './room-view.mjs';

const el = id => document.getElementById(id);
const host = document.body.classList.contains('room');
const parameters = new URLSearchParams(location.search);
let storage = 'myster.party.' + (host ? (parameters.has('practice') ? 'practice' : 'tv') : 'phone');
let invitation = host ? null : parseInvitation(location.href);
const setup = el('setup');
const notice = el('notice');
let session, state, current, poll, pending, busy, offset;
const decks = [];
const selected = new Set(['party']);
const provider = () => el('provider').value;
const selectedTracks = () => {
  const playable = playableMix(decks.filter(deck => selected.has(deck.id)), provider());
  const repeats = recordingDuplicates(playable);
  return playable.filter((_, index) => !repeats[index]);
};

function updateRoomMix() {
  const chosen = decks.filter(deck => selected.has(deck.id));
  const size = selectedTracks().length;
  el('mix-count').title = chosen.map(deck => deck.name).join(' · ');
  el('mix-count').textContent = size + (size === 1 ? ' unique song' : ' unique songs') + ' · ' + chosen.length + (chosen.length === 1 ? ' deck' : ' decks') +
    (size < 2 ? ' · Choose at least two songs linked for ' + (provider() === 'youtube' ? 'YouTube' : 'QRSong') : size > 300 ? ' · 300 randomly selected per game' : '');
  el('create').disabled = size < 2;
}

function deckStep(choosing, focus = true) {
  el('rules-step').hidden = choosing;
  el('decks-step').hidden = !choosing;
  if (focus) (choosing ? el('decks-heading') : el('rules-heading')).focus();
}

function remember(value) {
  session = value;
  try {
    if (session) sessionStorage.setItem(storage, JSON.stringify(session));
    else sessionStorage.removeItem(storage);
  } catch { /* A blocked storage policy only disables reload recovery. */ }
}

function reset() {
  remember(null);
  clearTimeout(poll);
  state = current = null;
  el('landing').hidden = el('switch').hidden = false;
  el('game').hidden = el('leave').hidden = true;
  el('game').replaceChildren();
  el('room-announcement').textContent = '';
  if (host) deckStep(false, false);
  if (invitation) {
    invitation = null;
    history.replaceState(null, '', location.pathname);
  }
}

async function initDecks() {
  const [{ starterSongs }, { getLibrary, normalizeLibrary }] =
    await Promise.all([import('./starter.mjs'), import('./cards.mjs')]);
  const { deckDetails } = await import('./deck-details.mjs');
  const groups = new Map();
  for (const name of ['Standard decks', 'My decks']) {
    const group = document.createElement('details');
    group.className = 'deck-group';
    group.open = name === 'Standard decks';
    const summary = document.createElement('summary');
    summary.textContent = name;
    const list = document.createElement('div');
    list.className = 'deck-options';
    if (name === 'Standard decks') list.classList.add('standard-options');
    group.append(summary, list);
    el('music-grid').append(group);
    groups.set(name, list);
  }

  el('deck-search').oninput = event => {
    const query = event.target.value.trim().toLocaleLowerCase();
    for (const list of groups.values()) {
      for (const label of list.children) {
        label.hidden = !label.textContent.toLocaleLowerCase().includes(query);
      }
      if (query && [...list.children].some(label => !label.hidden)) list.parentElement.open = true;
    }
  };

  function add(name, cards, key, group) {
    const id = key === 'party' ? key : group + '-' + decks.length;
    decks.push({ name, cards, id });
    const [glyph, description] = deckDetails(key);
    const list = groups.get(group);
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = selected.has(id);
    check.value = id;
    check.setAttribute('aria-label', name);
    check.onchange = () => {
      if (check.checked) selected.add(id);
      else selected.delete(id);
      updateRoomMix();
    };
    const symbol = document.createElement('span');
    symbol.className = 'deck-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    if (group === 'Standard decks') {
      const cover = document.createElement('img');
      cover.src = new URL('./covers/' + key + '.webp', import.meta.url);
      cover.alt = '';
      cover.width = cover.height = 48;
      cover.loading = 'lazy';
      cover.decoding = 'async';
      cover.onerror = () => { symbol.textContent = glyph; };
      symbol.append(cover);
    } else {
      const index = list.children.length;
      const hue = ((index * 137.50776 + 18) % 360).toFixed(1);
      symbol.style.setProperty('--cover-paper', 'hsl(' + hue + ' 45% 86%)');
      symbol.style.setProperty('--cover-ink', 'hsl(' + hue + ' 32% 32%)');
      symbol.classList.add('personal-cover', ['rings', 'stripes', 'dots'][index % 3]);
    }
    const nameplate = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = name;
    const subtitle = document.createElement('small');
    subtitle.textContent = description;
    const count = document.createElement('small');
    count.className = 'deck-count';
    const countFor = mode => {
      const playable = cards.filter(card => cardPayload(card, mode));
      return recordingDuplicates(playable).filter(duplicate => !duplicate).length;
    };
    count.textContent = countFor('youtube') + ' YouTube · ' + countFor('qrsong') + ' QRSong';
    nameplate.append(title, subtitle, count);
    label.append(symbol, nameplate, check);
    list.append(label);
  }
  add('Party mix', starterSongs, 'party', 'Standard decks');
  for (const d of getLibrary().decks) add(d.name, d.cards, d.id, 'My decks');
  el('backup-file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 5000000) throw new Error();
      const data = JSON.parse(await file.text());
      if (data.version !== 1) throw new Error();
      const first = decks.length;
      for (const d of normalizeLibrary(data).decks) add(d.name, d.cards, d.id, 'My decks');
      if (first === decks.length) return showError('No decks found in this file.');
      updateRoomMix();
      groups.get('My decks').parentElement.open = true;
      event.target.closest('details').open = false;
    } catch { showError('Choose a Myster library JSON backup up to 5 MB.'); }
    finally { event.target.value = ''; }
  };
  const button = el('room-base-decks');
  const status = el('catalog-status');
  async function loadCatalog() {
    button.disabled = true;
    try {
      const catalog = await loadBaseDecks();
      for (const deck of catalog) add(deck.name, deck.cards, deck.id, 'Standard decks');
      status.textContent = catalog.length + ' base decks available';
      button.hidden = true;
      updateRoomMix();
    } catch {
      status.textContent = 'Base decks unavailable. Your saved decks are still here.';
      button.hidden = false;
    }
    finally { button.disabled = false; }
  }
  button.onclick = loadCatalog;
  updateRoomMix();
  loadCatalog();
}

function setupRoomSettings() {
  const rulesDialog = el('steal-options');
  el('steal-summary').onclick = () => rulesDialog.showModal();
  el('close-steal-options').onclick = () => rulesDialog.close();
  rulesDialog.onkeydown = event => {
    if (event.key === 'Enter' && event.target.matches('select, input')) event.preventDefault();
  };
  let deckInitialization;
  el('choose-decks').onclick = async () => {
    if (!new FormData(setup).getAll('field').length) return showError('Choose at least one field for steals.');
    notice.textContent = '';
    deckStep(true);
    try {
      deckInitialization ??= initDecks();
      await deckInitialization;
    } catch {
      deckInitialization = null;
      deckStep(false);
      showError('Deck settings could not load. Check your connection and try again.');
    }
  };
  el('provider').onchange = () => {
    el('scan-delay').closest('label').hidden = provider() !== 'youtube';
    if (decks.length) updateRoomMix();
  };
  for (const [id, delta] of [['goal-down', -1], ['goal-up', 1]]) {
    el(id).onclick = () => { el('goal').value = Math.max(5, Math.min(17, (el('goal').valueAsNumber || 10) + delta)); };
  }
  for (const control of [el('earn-title'), el('earn-artist')]) {
    control.onchange = () => {
      if (!el('earn-title').checked && !el('earn-artist').checked) {
        (control === el('earn-title') ? el('earn-artist') : el('earn-title')).checked = true;
      }
      el('earn-combination').hidden = !(el('earn-title').checked && el('earn-artist').checked);
    };
  }
  el('back-to-rules').onclick = () => deckStep(false);
  function updateStealSummary() {
    const fields = new FormData(setup).getAll('field')
      .map(field => field[0].toUpperCase() + field.slice(1));
    const spending = { submit: 'spend on submit', win: 'spend on win', keep: 'keep credits' };
    el('steal-summary-text').textContent = 'Steal: ' + [...(fields.length ? fields : ['Choose fields']), spending[el('spending').value]].join(' • ');
  }
  setup.addEventListener('change', updateStealSummary);
  updateStealSummary();
  const computers = el('computers');
  function setMode() {
    const practice = setup.elements.mode.value === 'practice';
    el('setup-title').textContent = practice ? 'Solo practice' : 'Play together';
    el('party-help').hidden = el('music-help').hidden = practice;
    el('practice-help').hidden = !practice;
    el('scan-delay').closest('label').hidden = practice || provider() !== 'youtube';
    el('privacy').closest('label').hidden = el('privacy-help').hidden = practice;
    computers.options[0].disabled = practice;
    computers.value = practice ? '2' : '0';
    el('difficulty').disabled = !practice;
    el('create').textContent = practice ? 'Start practice' : 'Create room';
  }
  computers.onchange = () => { el('difficulty').disabled = computers.value === '0'; };
  setMode();
  const chooseDecks = el('choose-decks');
  if (parameters.has('practice')) chooseDecks.disabled = true;
  fetch('api/config').then(response => response.json()).then(({ testing }) => {
    if (!testing) return;
    el('testing-settings').hidden = false;
    if (parameters.has('practice')) {
      setup.elements.mode.value = 'practice';
      el('provider').value = 'qrsong';
      el('testing-settings').open = true;
      setMode();
    }
  }).catch(() => { /* The regular room setup can still open. */ }).finally(() => { chooseDecks.disabled = false; });
}

function showError(message) {
  notice.textContent = message;
  if (el('game').hidden) notice.scrollIntoView({ block: 'nearest' });
}

function tick() {
  const timer = el('left');
  if (!timer || !state) return;
  const left = Math.max(0, Math.ceil((state.until - offset - Date.now()) / 1000));
  if (timer.textContent !== String(left)) timer.textContent = left;
  timer.parentElement.classList.toggle('urgent', left <= 5);
  for (const control of el('game').querySelectorAll('#place button, [data-placement-edit]')) {
    control.disabled = left === 0;
  }
  const duration = state.phase === 'lead-in' ? state.scanDelay : state.seconds;
  timer.parentElement.style.setProperty('--sweep', Math.min(100, left * 100 / duration) + '%');
}
setInterval(tick, 100);

let interaction = {};
let interactionRound;
function display(data) {
  const { now, key, ...next } = data;
  if (key) {
    if (host) {
      storage = next.practice ? 'myster.party.practice' : 'myster.party.tv';
      history.replaceState(null, '', location.pathname + (next.practice ? '?practice=1' : ''));
    }
    remember({ code: next.code, key });
    if (!host) {
      invitation = null;
      if (location.search || location.hash) history.replaceState(null, '', location.pathname);
    }
  }
  if (next.waiting) next.phase = 'waiting';
  offset = now - Date.now();
  state = next;
  const signature = JSON.stringify(next);
  if (signature !== current) {
    el('landing').hidden = el('switch').hidden = true;
    el('game').hidden = false;
    el('leave').hidden = !host && !next.dedicatedMusic && !['waiting', 'lobby', 'finished'].includes(next.phase);
    if (host) el('leave').textContent = next.practice ? 'End practice' : 'Close room';
    const changed = current && JSON.parse(current).phase !== next.phase;
    const roundKey = next.code + ':' + next.round + ':' + next.turn;
    if (interactionRound !== roundKey || next.phase === 'cue' || next.waiting) {
      interaction = {};
      interactionRound = roundKey;
    }
    const focused = el('game').contains(document.activeElement) ? document.activeElement : null;
    const previousForm = el('game').querySelector('#guess')?.dataset.action;
    render(el('game'), state, send, interaction);
    if (focused?.name && el('game').querySelector('#guess')?.dataset.action === previousForm) {
      el('game').querySelector('#guess')?.elements.namedItem(focused.name)?.focus({ preventScroll: true });
    } else if (focused?.dataset.roomFocus) {
      const selector = '[data-room-focus="' + focused.dataset.roomFocus + '"]:enabled';
      el('game').querySelector(selector)?.focus({ preventScroll: true });
    }
    if (!current || changed) {
      el('room-announcement').textContent = {
        waiting: 'Request sent to the room host.',
        lobby: 'The room lobby is open.',
        cue: 'The next song is ready.',
        'lead-in': 'Song scanned. The turn is about to start.',
        turn: 'The placement clock has started.',
        steal: 'The steal window has opened.',
        reveal: 'The song answer is available.',
        finished: 'The final scores are available.',
      }[next.phase] ?? '';
    }
    if (changed) {
      notice.textContent = '';
      if (location.hash === '#scan-song') history.replaceState(null, '', location.pathname + location.search);
      if (!focused && next.phase !== 'steal') window.scrollTo(0, 0);
    }
    current = signature;
  }
  tick();
}

// Preview movements on the TV without blocking the authoritative submit.
let movement;
function preview(slot) {
  clearTimeout(movement);
  const { round, phase } = state;
  movement = setTimeout(() => {
    if (!session || busy || state.round !== round || state.phase !== phase) return;
    fetch('api/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...session, round, phase, action: 'preview', slot }),
    }).catch(() => { /* A missed preview does not affect the submitted placement. */ });
  }, 70);
}

async function send(action, details = {}) {
  if (action === 'scan') {
    const { payload, scanCode, phase, round, provider: roomProvider } = state;
    try {
      if (roomProvider === 'youtube') {
        const { openRoomScanner } = await import('./room-scanner.mjs');
        if (state?.phase !== phase || state.round !== round || document.querySelector('.room-scanner[open]')) return;
        openRoomScanner('Scan to play', 'Point at the song QR on the TV.', async value => {
          if (value !== scanCode) return 'Scan the current song QR on the TV.';
          const result = await send('scan-play', { phase, round, payload: value });
          const id = result && youtubeVideoId(result.payload);
          if (!id) return 'The room did not accept this scan. Try again.';
          sessionStorage.setItem('myster.room.playback', JSON.stringify({ code: result.code, round, scanCode, id }));
          location.assign('youtube.html?video=' + id + '&room-playback=1');
        });
      } else {
        const { scanRoomSong } = await import('./room-scan.mjs');
        if (state?.phase !== phase || state.round !== round || document.querySelector('.room-scanner[open]')) return;
        scanRoomSong(payload, async code => Boolean(await send('scan-play', { phase, round, payload: code })));
      }
    } catch { showError('Cannot open the room scanner. Ask the host to start the timer.'); }
    return;
  }
  if (action === 'preview') {
    if (!state.practice) preview(details.slot);
    return;
  }
  const passive = action === 'state';
  if (busy) return;
  if (!passive) busy = true;
  clearTimeout(poll);
  pending?.abort();
  const task = pending = new AbortController();
  const timeout = setTimeout(() => task.abort(), 5000);
  try {
    const response = await fetch('api/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...session, round: state?.round, phase: state?.phase, action, ...details }),
      signal: task.signal,
    });
    if (!response.headers.get('content-type')?.includes('application/json')) {
      return showError('Room service unavailable. Check the host address and reconnect.');
    }
    const data = await response.json();
    if (task !== pending) return;
    if (data.error) {
      const waiting = state?.waiting;
      if (session && passive && ['Room not found or expired.', 'This session has ended.'].includes(data.error)) reset();
      showError(waiting && passive && data.error === 'This session has ended.' ? 'Your join request has ended. Ask the host to try again.' : data.error);
    } else {
      if (!passive || notice.dataset.offline) notice.textContent = '';
      delete notice.dataset.offline;
      if (data.closed) {
        reset();
        showError('The host closed this room.');
      }
      else {
        display(data);
        return data;
      }
    }
  } catch {
    if (pending === task) {
      notice.dataset.offline = 'true';
      showError(session ? 'Connection lost. Reconnecting…' : 'Cannot reach the host. Check your connection.');
    }
  } finally {
    clearTimeout(timeout);
    if (pending === task) {
      pending = null;
      busy = false;
      if (session) {
        const left = state?.until - offset - Date.now();
        const delay = document.hidden ? 2500 : left > 0 && left < 1000 ? Math.min(120, left + 5) : host && state?.phase === 'turn' ? 180 : 500;
        poll = setTimeout(() => send('state'), delay);
      }
    }
  }
}

el('leave').onclick = () => {
  if (!host && (state.dedicatedMusic || ['lobby', 'waiting'].includes(state.phase))) return send('leave');
  if (!confirm(state.practice ? 'End practice?' : host ? 'Close this room for everyone?' : 'Exit this game?')) return;
  if (host) return send('close');
  pending?.abort();
  pending = null;
  busy = false;
  reset();
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && session && !pending) send('state');
});
setup.onsubmit = async event => {
  event.preventDefault();
  if (!host) {
    const code = el('code').value.trim().toUpperCase();
    return send('join', { code, name: el('name').value.trim(), invite: invitation?.code === code ? invitation.token : null, music: el('join-music').checked });
  }
  if (el('decks-step').hidden) return el('choose-decks').click();
  const required = new FormData(setup).getAll('field');
  if (!required.length) return showError('Choose at least one field for steals.');
  const { shuffled } = await import('./cards.mjs');
  const deck = selectedTracks();
  if (deck.length < 2) return showError('Choose at least two different songs linked for the selected provider.');
  return send('create', {
    provider: setup.elements.mode.value === 'practice' ? undefined : provider(), practice: setup.elements.mode.value === 'practice', computers: Number(el('computers').value), difficulty: el('difficulty').value,
    cards: deck.length > 300 ? shuffled(deck).slice(0, 300) : deck, required, spending: el('spending').value, cardRule: el('card-rule').value, tipRule: !el('earn-title').checked ? 'artist' : !el('earn-artist').checked ? 'title' : el('tip-rule').value,
    privacy: el('privacy').value, spelling: el('spelling').value, target: Number(el('goal').value), seconds: Number(el('duration').value), scanDelay: Number(el('scan-delay').value),
  });
};
if (host) setupRoomSettings();
else {
  if (invitation) el('code').value = invitation.code;
  el('join-music').checked = parameters.get('music') === '1';
  el('scan-invitation').onclick = async () => {
    try {
      const { openRoomScanner } = await import('./room-scanner.mjs');
      if (document.querySelector('.room-scanner[open]')) return;
      openRoomScanner('Scan invitation', 'Point at the invitation QR on the TV.', value => {
        const scanned = parseInvitation(value);
        if (!scanned) return 'This QR is not a Myster room invitation.';
        invitation = scanned;
        const url = new URL(location.pathname, location.origin);
        url.searchParams.set('room', scanned.code);
        if (scanned.token) url.hash = 'invite=' + scanned.token;
        history.replaceState(null, '', url);
        el('code').value = scanned.code;
      }, () => el('name').focus());
    } catch { showError('Cannot open the invitation scanner. Enter the room code instead.'); }
  };
}
try { session = JSON.parse(sessionStorage.getItem(storage)); } catch { /* Start fresh. */ }
if (session && (!invitation || session.code === invitation.code)) send('state');
else remember(null);
