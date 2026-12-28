import { roundActions } from './round-actions.mjs';
import { bingoCreditLabel } from './bingo.mjs';
import { playLink, songQR as qr } from './music-link.mjs';
const count = n => n + (n === 1 ? ' steal' : ' steals');
const tips = { standard: 'artist and title, or the exact year', title: 'title', artist: 'artist', both: 'title and artist', either: 'title or artist' };
const awards = {
  'miss-year': 'An exact year also wins a misplaced or unplaced card.',
  'none': 'Only the active player can win a card.',
  'miss': 'A steal also wins any misplaced or unplaced card.',
  winner: 'The winning steal takes the card.',
  'any-year': 'An exact year also takes the card, even if placed correctly.',
};
const costs = {
  submit: 'Submitting costs one steal, even if you miss.',
  win: 'Only an approved winner spends a ticket. A winning steal earns one credit.',
  keep: 'Once earned, your steals never run out.',
};
const labels = { title: 'Title', artist: 'Artist', year: 'Release year' };
function node(tag, value, css) {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  if (css) el.className = css;
  return el;
}
function button(text, click, primary = false) {
  const b = node('button', text, primary ? 'primary' : '');
  b.type = 'button';
  b.onclick = click;
  return b;
}
function scoreboard(s, send) {
  const board = node('div', '', 'board');
  board.setAttribute('role', 'region');
  board.setAttribute('aria-label', 'Scoreboard');
  s.players.forEach(({ name, timeline, credits }, i) => {
    const active = s.phase === 'lobby' ? i === s.me : s.turn === i;
    const row = node('div', '', active ? 'person current' : 'person');
    row.append(node('span', name));
    if (s.phase !== 'lobby') {
      row.append(node('b', String(timeline.length)), node('small', count(credits)));
    } else if (s.me === -1) {
      const remove = button('×', () => send('remove', { index: i, name }));
      remove.setAttribute('aria-label', 'Remove ' + name);
      row.append(remove);
    }
    board.append(row);
  });
  return board;
}

function timeline(line, slot = null, showArtist = false) {
  const list = node('div', '', 'timeline');
  for (const { year, artist } of line) {
    const card = node('div', '', 'year');
    card.append(node('b', year));
    if (showArtist) {
      card.title = artist;
      card.append(node('span', artist));
    }
    list.append(card);
  }
  if (slot !== null) {
    const missing = node('div', '?', 'year mystery');
    missing.setAttribute('aria-label', 'Your placement');
    list.insertBefore(missing, list.children[slot] || null);
  }
  return list;
}

function gap(line, i) {
  if (!i) return 'Before ' + line[0].year;
  if (i === line.length) return 'After ' + line[i - 1].year;
  return 'Between ' + line[i - 1].year + ' and ' + line[i].year;
}

function revealCardInTrack(track, card) {
  const trackRect = track.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  if (cardRect.left < trackRect.left || cardRect.right > trackRect.right) {
    track.scrollLeft += (cardRect.left + cardRect.right - trackRect.left - trackRect.right) / 2;
  }
}

function placement(line, send, interaction) {
  const form = node('form');
  form.id = 'place';
  const track = timeline(line);
  track.classList.add('placement-track');
  track.setAttribute('aria-label', 'Timeline placement');
  const cards = [...track.children];
  const label = node('output', '', 'placement-position');
  label.setAttribute('aria-live', 'polite');
  const mystery = button('?', () => {});
  mystery.className = 'year mystery';
  let index = interaction.slot ?? Math.floor(line.length / 2);

  function update(slot, announce = true) {
    index = Math.max(0, Math.min(line.length, slot));
    interaction.slot = index;
    track.insertBefore(mystery, cards[index] ?? null);
    label.textContent = gap(line, index);
    mystery.setAttribute('aria-label', 'Mystery card. ' + label.textContent);
    if (announce) send('preview', { slot: index });
  }

  let drag;
  let frame;
  const ghost = node('span', '?', 'dragged-card');
  ghost.hidden = true;
  ghost.setAttribute('aria-hidden', 'true');
  function dragFrame() {
    if (!drag || !track.isConnected) return;
    const edge = track.getBoundingClientRect();
    if (drag.x < edge.left + 34) track.scrollLeft -= Math.min(13, (edge.left + 34 - drag.x) / 3);
    if (drag.x > edge.right - 34) track.scrollLeft += Math.min(13, (drag.x - edge.right + 34) / 3);
    const current = cards.findIndex(card => {
      const rect = card.getBoundingClientRect();
      return drag.x < rect.left + rect.width / 2;
    });
    const slot = current < 0 ? cards.length : current;
    if (slot !== index) update(slot);
    frame = requestAnimationFrame(dragFrame);
  }
  mystery.onpointerdown = event => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    track.setPointerCapture(event.pointerId);
    track.classList.add('dragging');
    drag = { id: event.pointerId, x: event.clientX, original: index };
    ghost.hidden = false;
    ghost.style.left = event.clientX + 'px';
    ghost.style.top = Math.max(64, event.clientY - 30) + 'px';
    frame = requestAnimationFrame(dragFrame);
  };
  track.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    drag.x = event.clientX;
    ghost.style.left = event.clientX + 'px';
    ghost.style.top = Math.max(64, event.clientY - 30) + 'px';
  };
  function end(event) {
    if (drag?.id !== event.pointerId) return;
    const edge = track.getBoundingClientRect();
    if (event.type === 'pointerup' && event.clientY >= edge.top - 24 && event.clientY <= edge.bottom + 32) {
      drag.x = event.clientX;
      cancelAnimationFrame(frame);
      dragFrame();
    } else {
      update(drag.original);
    }
    drag = null;
    cancelAnimationFrame(frame);
    ghost.hidden = true;
    track.classList.remove('dragging');
  }
  track.onpointerup = track.onpointercancel = track.onlostpointercapture = end;
  mystery.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    update(index + (event.key === 'ArrowLeft' ? -1 : 1));
    mystery.focus({ preventScroll: true });
    revealCardInTrack(track, mystery);
  };
  cards.forEach((card, i) => { card.onclick = event => {
    const rect = card.getBoundingClientRect();
    update(i + (event.clientX >= rect.left + rect.width / 2 ? 1 : 0));
  }; });
  update(index, false);
  form.append(track, ghost, label, node('button', 'Lock in', 'primary wide'));
  requestAnimationFrame(() => {
    if (mystery.isConnected) revealCardInTrack(track, mystery);
  });
  form.onsubmit = event => {
    event.preventDefault();
    send('place', { slot: index });
  };
  return form;
}

function yearPicker(input) {
  const picker = node('div', '', 'year-picker');
  const dialog = node('dialog', '', 'room-sheet year-sheet');
  dialog.setAttribute('aria-label', 'Choose release year');
  const trigger = button('Scroll years', open);
  picker.append(trigger, dialog);
  dialog.append(sheetHeader('Choose year', dialog));
  const wheel = node('div', '', 'year-wheel');
  const first = 1000;
  const last = Math.max(2026, new Date().getFullYear());
  const rowHeight = 40;
  wheel.setAttribute('role', 'listbox');
  wheel.setAttribute('aria-label', 'Choose a year');
  wheel.tabIndex = 0;
  dialog.append(wheel);
  function commit(year) {
    input.value = String(year);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    dialog.close();
  }
  function selectedYear() {
    return Math.max(first, Math.min(last, first + Math.round(wheel.scrollTop / rowHeight)));
  }
  let previous;
  function highlight() {
    const year = selectedYear();
    previous?.removeAttribute('aria-selected');
    previous = wheel.children[year - first];
    previous?.setAttribute('aria-selected', 'true');
    wheel.setAttribute('aria-activedescendant', 'wheel-year-' + year);
  }
  function open() {
    if (!wheel.children.length) {
      const years = document.createDocumentFragment();
      for (let year = first; year <= last; year++) {
        const choice = button(String(year), () => commit(year));
        choice.id = 'wheel-year-' + year;
        choice.tabIndex = -1;
        choice.setAttribute('role', 'option');
        years.append(choice);
      }
      wheel.append(years);
    }
    const start = Math.max(first, Math.min(last, Number(input.value) || 1990));
    dialog.showModal();
    wheel.scrollTop = (start - first) * rowHeight;
    highlight();
    wheel.focus({ preventScroll: true });
  }
  wheel.onscroll = highlight;
  wheel.onkeydown = event => {
    const year = selectedYear();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      commit(year);
      return;
    }
    const next = { ArrowUp: year - 1, ArrowDown: year + 1, PageUp: year - 10,
      PageDown: year + 10, Home: first, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    wheel.scrollTop = (Math.max(first, Math.min(last, next)) - first) * rowHeight;
    highlight();
  };
  return picker;
}

function answerForm(s, send, action, interaction) {
  const form = node('form', '', 'round-answers');
  form.id = 'guess';
  form.dataset.action = action;
  const submit = node('button', { tip: 'Submit tips', quiet: 'Submit quietly', steal: 'Submit steal' }[action], 'primary wide');
  const draft = (interaction.drafts ??= {})[action] ??= {};
  const scoringFields = action === 'steal' && s.skipStealApproval !== undefined && s.stealMode === 'sequential'
    ? ['artist', 'title', 'year']
    : action === 'steal' || action === 'tip' && s.stealMode ? s.required
    : action === 'tip' && ['title', 'artist'].includes(s.tipRule) ? [s.tipRule] : ['title', 'artist'];
  const canSubmit = action !== 'tip' || s.stealMode || s.choice !== null;
  for (const field of ['artist', 'title', 'year']) {
    const row = node('div', '', scoringFields.includes(field) ? 'guess-field scoring-answer' : 'guess-field optional-answer');
    const label = node('label');
    label.append(node('span', labels[field]));
    if (!scoringFields.includes(field)) {
      const exact = action === 'steal' && field === 'year' && s.cardRule.endsWith('year');
      label.append(node('small', exact ? 'Can win the card' : 'Optional', 'answer-hint'));
    }
    const input = node('input');
    input.name = field;
    input.autocomplete = 'off';
    input.value = draft[field] || '';
    input.maxLength = field === 'year' ? 4 : 200;
    if (field === 'year') input.inputMode = 'numeric';
    label.append(input);
    row.append(label);
    if (field === 'year') {
      row.classList.add('year-field');
      row.append(yearPicker(input));
    }
    form.append(row);
  }
  function refresh() {
    const has = field => Boolean(form.elements[field].value.trim());
    const valid = action === 'steal' && s.stealRule === 'standard' && s.skipStealApproval === undefined
      ? has('year') || has('artist') && has('title')
      : action === 'tip' && !s.stealMode || (action === 'tip' ? ['artist', 'title', 'year'].some(has) : scoringFields.some(has));
    submit.disabled = !canSubmit || !valid;
  }
  form.oninput = () => {
    Object.assign(draft, Object.fromEntries(new FormData(form)));
    refresh();
  };
  form.append(submit);
  if (!canSubmit) form.append(node('small', 'Lock your placement to submit your tip.', 'answer-hint'));
  refresh();
  form.onsubmit = event => {
    event.preventDefault();
    if (!submit.disabled) send(action, { answers: Object.fromEntries(new FormData(form)) });
  };
  return form;
}

function sheetHeader(title, dialog) {
  const header = node('div', '', 'sheet-header');
  const close = button('×', () => dialog.close());
  close.setAttribute('aria-label', 'Close');
  header.append(node('h2', title), close);
  return header;
}

function guestAnswers(area, s, send, interaction) {
  const quiet = !s.quietSubmitted && s.quietEligible;
  const sequential = s.stealMode === 'sequential';
  const steal = s.phase === 'steal' && (!s.stealMode || s.stealsOpen) && !s.submitted &&
    s.players[s.me].credits > 0 && (!sequential || s.stealClaim === null || s.stealClaim === s.me);
  const ownsClaim = sequential && steal && s.stealClaim === s.me;
  const choices = node('div', '', 'guest-actions');
  const tipButton = button('Tip', () => open('quiet'));
  const stealButton = button(s.manualSteals ? 'Steal' : steal && s.spending === 'submit' ? 'Steal · −1' : 'Steal',
    () => {
      if (sequential && !ownsClaim) send('claim-steal');
      else open('steal');
    }, steal);
  if (s.manualSteals) {
    const mic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mic.setAttribute('viewBox', '0 0 32 32');
    mic.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(mic.namespaceURI, 'path');
    path.setAttribute('d', 'M16 3a5 5 0 0 0-5 5v6a5 5 0 0 0 10 0V8a5 5 0 0 0-5-5ZM7 13v1a9 9 0 0 0 18 0v-1m-9 10v6m-5 0h10');
    mic.append(path);
    stealButton.classList.add('steal-mic');
    stealButton.prepend(mic);
  }
  tipButton.disabled = !quiet;
  stealButton.disabled = !steal;
  choices.append(tipButton, stealButton);
  const dialog = node('dialog', '', 'room-sheet');
  function open(action) {
    const isSteal = action === 'steal';
    const title = isSteal ? 'Steal' : 'Secret tip';
    dialog.setAttribute('aria-label', title);
    const form = answerForm(s, send, action, interaction);
    dialog.replaceChildren(sheetHeader(title, dialog), node('p',
      isSteal ? (s.stealRule === 'standard' ? 'Artist and title, or the exact year. ' : '') + costs[s.spending] : 'A correct tip earns a secret point.', 'small'), form);
    if (isSteal && s.stealMode === 'sequential' && s.skipStealApproval !== undefined) {
      form.before(node('p', 'Match all three fields to win a wrongly placed card.', 'small'));
    }
    interaction.answerAction = action;
    dialog.showModal();
  }
  dialog.onclose = () => {
    if (!dialog.isConnected) return;
    if (interaction.answerAction === 'steal' && ownsClaim) send('release-steal');
    interaction.answerAction = null;
  };
  area.append(choices, dialog);
  if ((interaction.answerAction === 'quiet' && quiet) || (interaction.answerAction === 'steal' && steal) || ownsClaim) {
    queueMicrotask(() => { if (dialog.isConnected) open(ownsClaim ? 'steal' : interaction.answerAction); });
  }
}

function tvTimelines(s, interaction, revealed) {
  const table = node('section', '', 'tv-timelines');
  table.setAttribute('aria-label', 'Player timelines');
  function row(player, index) {
    const active = s.turn === index;
    const line = node('div', '', active ? 'tv-line active-line' : 'tv-line');
    line.append(node('h2', player.name + ' · ' + player.timeline.length +
      (player.timeline.length === 1 ? ' card' : ' cards') + ' · ' + count(player.credits)));
    const slot = (s.phase === 'turn' || s.stealMode && ['hold', 'steal'].includes(s.phase)) && active ? s.cursor ?? s.choice ?? null : null;
    const track = timeline(player.timeline, slot, true);
    if (revealed && s.winner === index) {
      const match = s.stealMode && active ? s.choice : player.timeline.findIndex(card => card.title === s.song.title &&
        card.artist === s.song.artist && card.year === s.song.year);
      track.children[match]?.classList.add('just-revealed');
    }
    line.append(track);
    if (slot !== null || revealed) {
      requestAnimationFrame(() => {
        const card = track.querySelector('.mystery, .just-revealed');
        if (card?.isConnected) revealCardInTrack(track, card);
      });
    }
    return line;
  }
  table.append(row(s.players[s.turn], s.turn));
  if (s.phase === 'reveal' && s.winner !== null && s.winner !== s.turn && s.players[s.winner]) {
    table.append(row(s.players[s.winner], s.winner));
  }
  const others = s.players.map((player, index) => ({ player, index })).filter(({ index }) => index !== s.turn);
  if (!others.length) return table;
  const dialog = node('dialog', '', 'room-sheet timeline-sheet');
  dialog.setAttribute('aria-label', 'All timelines');
  dialog.append(sheetHeader('All timelines', dialog));
  const panel = node('div', '', 'other-timelines');
  dialog.append(panel);
  const show = button('All timelines', () => {
    panel.replaceChildren(row(s.players[s.turn], s.turn),
      ...others.map(({ player, index }) => row(player, index)));
    interaction.timelinesOpen = true;
    dialog.showModal();
  });
  dialog.onclose = () => { if (dialog.isConnected) interaction.timelinesOpen = false; };
  table.append(show, dialog);
  if (interaction.timelinesOpen) queueMicrotask(() => { if (dialog.isConnected) show.click(); });
  return table;
}

function stealDecisionPanel(s, send, interaction, host) {
  const decision = s.stealDecision;
  const pending = decision.status === 'pending';
  const player = s.players[decision.index];
  if (decision.status === 'declined') return node('p', 'The group declined the steal.', 'small');
  if (pending && !host) return node('p', 'Waiting for the host to review the steal.', 'round-status');

  const title = pending
    ? (decision.partial ? 'Review partial steal' : 'Review winning steal')
    : 'Steal result';
  const panel = node('div', '', 'steal-decision-panel');
  const dialog = node('dialog', '', 'room-sheet steal-decision');
  dialog.setAttribute('aria-label', title);
  dialog.append(sheetHeader(title, dialog));
  dialog.append(node('p', pending
    ? player.name + (decision.partial ? ' has the best partial match.' : ' submitted the winning answer.')
    : player.name + (decision.status === 'defended' ? ' won the race on their turn.' : ' won the steal.'), 'steal-decision-lead'));
  dialog.append(node('p', 'Matched ' + decision.hits.map(field => labels[field]).join(' + '), 'round-status'));
  dialog.append(node('p', s.song.artist + ' · ' + s.song.title + ' · ' + s.song.year, 'small'));
  const recipient = s.players[decision.cardRecipient];
  const outcome = decision.status === 'defended'
    ? 'Correct guess · Earned 1 steal credit'
    : recipient === player
      ? 'Card + 1 steal credit'
      : recipient ? '1 steal credit · Card stays with ' + recipient.name : '1 steal credit only';
  const awardSummary = node('p', (pending ? 'If approved · ' : '') + outcome, 'steal-outcome');
  dialog.append(awardSummary);

  if (pending) {
    if (decision.partial) {
      const submitted = Object.entries(s.stealSubmission ?? {})
        .map(([field, value]) => labels[field] + ' “' + value + '”').join(' · ');
      if (submitted) dialog.append(node('p', 'Submitted ' + submitted, 'small'));
      dialog.append(node('p', 'Discuss the match before approving it.', 'small'));
    }
    const form = node('form');
    let placement;
    if (decision.manualPlacement) {
      const label = node('label', 'Place the unclaimed card');
      placement = node('select');
      placement.append(new Option('Leave the card unclaimed', ''));
      for (let slot = 0; slot <= player.timeline.length; slot++) {
        const left = player.timeline[slot - 1]?.year;
        const right = player.timeline[slot]?.year;
        if ((left === undefined || left <= s.song.year) && (right === undefined || right >= s.song.year)) {
          placement.append(new Option(gap(player.timeline, slot), String(slot)));
        }
      }
      placement.onchange = () => {
        awardSummary.textContent = 'If approved · ' + (placement.value ? 'Card + 1 steal credit' : outcome);
      };
      label.append(placement);
      form.append(label);
    }
    const controls = node('div', '', 'actions steal-decision-actions');
    const decline = button('Decline', () => send('decline-steal', { reviewId: s.reviewId }));
    const approve = node('button', 'Approve steal', 'primary');
    approve.type = 'submit';
    controls.append(decline, approve);
    form.append(controls);
    form.onsubmit = event => {
      event.preventDefault();
      if (!dialog.isConnected) return;
      const slot = placement?.value;
      send('approve-steal', { reviewId: s.reviewId, ...(slot ? { slot: Number(slot) } : {}) });
    };
    dialog.append(form);
  } else {
    dialog.append(button('Done', () => dialog.close(), true));
  }

  const announced = s.round + ':' + decision.status + ':' + decision.index;
  function show() {
    dialog.showModal();
    interaction.stealDialogOpen = announced;
    interaction.stealAnnouncement = announced;
  }
  dialog.onclose = () => {
    if (dialog.isConnected) interaction.stealDialogOpen = null;
  };
  panel.append(button(pending ? 'Review steal' : 'Show steal result', show, pending), dialog);
  if (interaction.stealAnnouncement !== announced || interaction.stealDialogOpen === announced) {
    queueMicrotask(() => { if (dialog.isConnected && !dialog.open) show(); });
  }
  return panel;
}

function reviewSteals(s, send) {
  const dialog = node('dialog', '', 'steal-review');
  dialog.setAttribute('aria-labelledby', 'review-title');
  const title = node('h2', 'Review steals');
  title.id = 'review-title';
  const header = node('div', '', 'page-line');
  header.append(title, button('Cancel', () => dialog.close()));
  dialog.append(header, node('p', s.song.title + ' · ' + s.song.artist + ' · ' + s.song.year, 'reference'));
  dialog.append(node('p', 'Shown in submission order. Choose whose answer the group accepts. The year and card rules still apply.', 'small'));
  const form = node('form');
  const list = node('fieldset');
  list.append(node('legend', 'Steal attempts'));
  const effect = node('p', '', 'effect');
  effect.setAttribute('role', 'status');
  const apply = node('button', 'Award steal', 'primary wide');
  apply.disabled = true;
  let selected;
  for (const attempt of s.attempts) {
    const { index, answers, hits, recipient } = attempt;
    const row = node('label');
    const radio = node('input');
    radio.type = 'radio';
    radio.name = 'challenger';
    radio.value = index;
    const name = s.players[index].name;
    const current = index === s.challenger;
    const restore = index === s.original;
    radio.disabled = current || (!attempt.canAward && !restore);
    const entry = node('span');
    entry.append(node('strong', name + (current ? ' · Current winner' : restore ? ' · Original winner' : '')));
    for (const [field, value] of Object.entries(answers)) {
      const line = node('span', labels[field] + ' · ' + value);
      line.append(node('small', hits.includes(field) ? 'Matched' : 'Missed'));
      entry.append(line);
    }
    radio.onchange = () => {
      selected = attempt;
      apply.disabled = false;
      apply.textContent = restore ? 'Restore original result' : 'Award steal to ' + name;
      const card = recipient === null ? 'No card awarded.' : 'Card goes to ' + s.players[recipient].name + '.';
      const replaced = currentAward(s);
      effect.textContent = (replaced ? 'Replaces the steal earned by ' + replaced + '. ' : '') + card;
    };
    row.append(radio, entry);
    list.append(row);
  }
  form.onsubmit = event => {
    event.preventDefault();
    if (!selected) return;
    dialog.close();
    send(selected.index === s.original ? 'undo' : 'award', { index: selected.index, reviewId: s.reviewId });
  };
  form.append(list, effect, apply);
  dialog.append(form);
  return dialog;
}

function currentAward(s) {
  if (s.bonus) return s.players[s.turn].name;
  return s.players[s.challenger]?.name;
}

function podium(s, area) {
  const scores = s.players.map(p => p.timeline.length);
  const top = Math.max(...scores);
  const dots = Math.max(...s.dots);
  const leaders = values => s.players.filter((_, i) => values[i] === Math.max(...values)).map(p => p.name).join(' & ');
  const names = leaders(scores);
  area.append(node('h1', scores.filter(score => score === top).length > 1 ? 'Tie · ' + names : names), node('p', 'Top score · ' + top + (top === 1 ? ' card' : ' cards'), 'reveal-line'));
  area.append(node('p', dots ? 'Pirospont · ' + leaders(s.dots) + '  ● ' + dots : 'No pirospont this time.', 'result'));
}

export function render(root, s, send, interaction = {}) {
  if (s.waiting) {
    const area = node('div', '', 'panel');
    area.append(node('h1', 'Waiting for approval'), node('p', 'The host can accept your request on the big screen.'));
    root.replaceChildren(area);
    return;
  }
  const host = s.controller ?? (s.me === -1 && !s.dedicatedMusic);
  const area = node('div');
  const grid = node('div', '', 'stage-grid');
  const actions = node('div', '', 'actions');
  const me = s.players[s.me];
  const active = s.players[s.turn];
  const mine = s.me === s.turn;
  const revealed = ['reveal', 'finished'].includes(s.phase) && !interaction.revealed;
  if (revealed) interaction.revealed = true;
  const fields = s.stealRule === 'standard' ? 'artist and title, or the exact year' : s.required.map(f => labels[f]).join(' + ');
  const command = (title, action, primary = true) => {
    const b = button(title, () => send(action, { reviewId: s.reviewId }), primary);
    actions.append(b);
    return b;
  };
  const musicPlayer = () => {
    const link = node('a', 'Open music player', 'button primary');
    link.href = 'youtube.html?room-playback=1';
    actions.append(link);
  };
  let tvControls;
  if (s.stealMode && host && !interaction.onMusicPlayer) {
    const controls = roundActions(s, send);
    if (controls.children.length) {
      if (root.closest('.room')) tvControls = controls;
      else actions.append(controls);
    }
  }
  const heading = value => area.append(node('h1', value, 'turn-heading'));
  const note = value => area.append(node('p', value));
  grid.append(area);
  root.dataset.phase = s.phase;
  root.dataset.practice = String(Boolean(s.practice));
  function musicPicker() {
    const label = node('label', 'Music phone for Scan & play', 'music-picker');
    const picker = node('select');
    picker.dataset.roomFocus = 'music-phone';
    picker.append(new Option('Choose a joined phone', '', false, s.music < 0));
    s.players.forEach(({ name, computer }, index) => {
      if (!computer) picker.append(new Option(name, index, false, index === s.music));
    });
    picker.onchange = () => {
      const index = picker.value === '' ? s.music : Number(picker.value);
      send('music', { index, name: s.players[index].name });
    };
    label.append(picker);
    return label;
  }
  function admissionControls(panel) {
    if (!s.lobby) return;
    const origin = s.joinOrigin || location.origin;
    const url = new URL('join.html', origin + location.pathname);
    const { privacy, invite, locked, requests } = s.lobby;
    panel.append(node('div', s.code, 'code'), node('span', url.host + url.pathname, 'join-link'));
    url.searchParams.set('room', s.code);
    if (invite) url.hash = new URLSearchParams({ invite }).toString();
    if (!locked) {
      panel.append(qr(url.href, 'Scan to join room ' + s.code));
      panel.append(node('p', privacy === 'friends' ? 'Join with this room code.' : 'New players can use the invitation or ask for approval.'));
    } else panel.append(node('p', 'Lobby locked. Only seated players can return.'));
    const tools = node('div', '', 'actions');
    tools.append(button(locked ? 'Unlock lobby' : 'Lock lobby', () => send('lock', { locked: !locked })));
    if (invite) tools.append(button('New invite QR', () => send('rotate')));
    panel.append(tools);
    if (requests.length) panel.append(node('h2', 'Join requests'));
    for (const { id, name, music, rejoin } of requests) {
      const row = node('div', '', 'join-request');
      const approve = button('Accept', () => send('approve', { id }));
      const decline = button('Decline', () => send('decline', { id }));
      approve.setAttribute('aria-label', 'Accept ' + name);
      decline.setAttribute('aria-label', 'Decline ' + name);
      row.append(node('strong', name + (rejoin ? ' · recover seat' : music ? ' · music phone and room controls' : '')), approve, decline);
      panel.append(row);
    }
  }

  if (s.dedicatedMusic && !interaction.onMusicPlayer) {
    if (s.provider === 'youtube') musicPlayer();
    actions.append(button('Close room', () => {
      if (confirm('Close this room for everyone?')) send('close');
    }));
  }
  if (s.phase === 'lobby') {
    if (host) {
      heading(s.dedicatedMusic ? 'Music phone · ' + s.musicPhone : 'Join the room');
      admissionControls(area);
      if (s.provider) {
        if (!s.musicPhone) note('On the spare phone, join with this room code and select Join as the music phone.');
        else command('Remove music phone', 'remove-music', false);
      } else if (s.players.length) actions.append(musicPicker());
      command('Start game', 'start').disabled = !s.players.length || s.players.length + (s.computers || 0) < 2;
    } else if (s.dedicatedMusic) {
      heading('Music phone · ' + s.musicPhone);
      if (s.provider === 'youtube') musicPlayer();
      else note('Wait for the host to start the game.');
    } else {
      area.append(node('div', 'Room ' + s.code, 'kicker'));
      heading('You’re in, ' + me.name);
      note(s.me === s.music
        ? 'You’re the music phone. Scan & play appears here when the host starts the game.'
        : 'Wait here for the host. To scan the songs, ask the host to select your name as the music phone.');
    }
    area.append(node('p', s.seconds + 's turns · First to ' + s.target + ' cards · ' +
      (s.stealMode === 'race' ? 'Race to answer' : s.stealMode === 'sequential' ? 'Take turns stealing' : 'Untimed steals'), 'small'));
    area.append(node('p', 'Steal with ' + fields + '. ' + costs[s.spending] + ' ' + (s.stealMode ? 'Correct placements stay with the active player.' : awards[s.cardRule]), 'small'));
    area.append(node('p', 'Spelling · ' + s.spelling, 'small'));
    const seats = s.players.length + (s.computers || 0);
    area.append(node('h2', seats + (seats === 1 ? ' player' : ' players') + (s.computers ? ' · ' + s.computers + ' CPU' : ' · 2–10 to play')));
    area.append(scoreboard(s, send));
  } else {
    area.append(node('div', (me ? me.name + ' · ' + count(me.credits) + ' left  /  ' : '') + 'Song ' + s.round + ' of ' + s.total, 'kicker'));
    if (s.until || s.phase === 'hold') {
      const timer = node('div', '', 'timer');
      const seconds = node('span');
      seconds.id = 'left';
      timer.setAttribute('role', 'timer');
      timer.append(seconds, node('small', 'sec'));
      (host ? grid : area).append(timer);
    }
    if (host && s.lobby && !s.practice) {
      const admission = node('details', '', 'room-admission');
      const requestCount = s.lobby.requests.length;
      admission.append(node('summary', requestCount ? 'Invite players · ' + requestCount + ' waiting' : 'Invite players · ' + s.code));
      admission.open = Boolean(interaction.admissionOpen || requestCount && !interaction.onMusicPlayer);
      let populated = false;
      function populate() {
        if (!admission.open || populated) return;
        populated = true;
        admissionControls(admission);
      }
      admission.ontoggle = () => {
        if (!admission.isConnected) return;
        interaction.admissionOpen = admission.open;
        populate();
      };
      populate();
      area.append(admission);
    }
    if (s.waitingForTurn && ['cue', 'lead-in', 'turn', 'hold', 'steal'].includes(s.phase)) {
      heading('You’re in, ' + me.name);
      note('Your first turn is available from the next song.');
    } else if (s.phase === 'cue') {
      heading(mine ? 'You’re up' : active.name + '’s turn');
      if (s.provider) {
        if (host) {
          const youtube = s.provider === 'youtube';
          if (!youtube) grid.append(qr(s.payload, 'Scan this song in QRSong with Spotify selected'));
          note(youtube
            ? s.musicPhone ? 'Waiting for ' + s.musicPhone + ' to turn the music phone face down.' : 'The music phone can request to join with the room code.'
            : 'Scan with the official QRSong scanner. Start the timer when the music plays.');
          command(youtube ? 'Start timer manually' : 'Start timer', 'play', !youtube);
          if (s.round < s.total) command('Skip song', 'skip', false);
        } else note('Waiting for the music phone.');
      } else if (host || s.me === s.music) {
        if (host) {
          if (!s.practice) actions.append(musicPicker());
          note(s.practice ? 'Start without music to practise, or scan with QRSong.'
            : s.music >= 0 ? s.players[s.music].name + ' can tap Scan & play on their joined phone.'
              : 'Choose a music phone below to scan automatically, or start the timer manually.');
          grid.append(qr(s.payload, 'Scan this song in QRSong with Spotify selected'));
        } else {
          note('Scan the TV to play the song and start the timer.');
          command('Scan & play', 'scan');
        }
        const link = playLink(s.payload);
        if (link) actions.append(link);
        const start = command('Start timer', 'play', host);
        start.title = 'Start when you hear music';
        if (host && s.round < s.total) command('Skip song', 'skip', false);
      } else {
        note(s.music < 0 ? 'To use Scan & play on this phone, ask the host to select your name.'
          : 'Waiting for ' + s.players[s.music].name + ' to scan the song.');
      }
    } else if (s.phase === 'lead-in') {
      heading('Starting music');
      note(s.provider === 'youtube' ? 'Playback started. The turn begins after the grace period.' : 'The turn begins after the scan delay.');
    } else if (s.phase === 'turn' || s.stealMode && ['hold', 'steal'].includes(s.phase)) {
      const held = s.phase === 'hold';
      const stealing = s.phase === 'steal';
      if (held) {
        area.append(node('span', 'Time’s up · Round paused', 'round-status'));
        if (host) note(s.provider === 'youtube' ? 'Continue opens the steal round. Reveal ends the round.' :
          'Pause playback in QRSong. Continue opens the steal round.');
      }
      if (stealing) {
        area.append(node('span', s.stealsClosed ? 'Steals closed' : s.stealsOpen ? 'Steals open' :
          'Waiting for the active player', 'round-status'));
        if (s.stealClaim !== null) note(s.players[s.stealClaim].name + ' is taking a steal.');
      }
      if (mine) {
        heading(s.submitted ? 'Tips saved' : 'Your turn');
        if (s.choice === null) {
          if (active.timeline.length === 1) note('Drag the ? card into a gap.');
          area.append(placement(active.timeline, send, interaction));
        } else {
          const position = node('div');
          function showSaved() {
            const edit = button('Change placement', () => {
              interaction.slot = s.choice;
              position.replaceChildren(
                placement(active.timeline, (action, details) => {
                  if (action === 'place' && details.slot === s.choice) showSaved();
                  else send(action, details);
                }, interaction),
                button('Keep saved placement', () => {
                  send('preview', { slot: s.choice });
                  showSaved();
                }),
              );
              position.querySelector('.mystery').focus({ preventScroll: true });
            });
            edit.dataset.placementEdit = '';
            position.replaceChildren(node('span', 'Saved · ' + gap(active.timeline, s.choice), 'tag'), edit);
            if (s.stealMode) {
              const track = timeline(active.timeline, s.choice, true);
              track.classList.add('pending-timeline');
              track.setAttribute('aria-label', 'Your timeline with a face-down card');
              position.prepend(track);
              requestAnimationFrame(() => {
                if (track.isConnected) revealCardInTrack(track, track.children[s.choice]);
              });
            }
          }
          showSaved();
          area.append(position);
        }
        if (!s.submitted && !s.passed) {
          if (s.stealMode === 'race') note('The first correct guess wins the answer contest.');
          note('Earn a steal with the correct ' + tips[s.tipRule] + '.');
          area.append(answerForm(s, send, 'tip', interaction));
        }
        if (s.activeCanPass) area.append(button('Pass on guessing', () => send('pass-tip')));
      } else if (host) {
        heading(active.name + '’s turn');
        note(s.choice === null ? 'Choosing a spot' : 'Placement saved');
      } else {
        heading(stealing && s.submitted ? 'Answer sent' : s.quietSubmitted ? 'Quiet guess saved' : active.name + '’s turn');
        guestAnswers(area, s, send, interaction);
      }
    } else if (s.phase === 'steal') {
      heading(host || mine ? 'Overtime' : s.submitted ? 'Answer sent' : 'Steal window');
      if (host) command(s.manualSteals ? 'Next player' : 'End steals', s.manualSteals ? 'next-player' : 'end-steals');
      if (mine) {
        note(s.missed ? 'No placement in time. Your earlier cards are safe.' : s.submitted ? 'Your tips are in.' : 'Submit now. A correct steal closes your tips.');
        if (!s.missed && !s.submitted) area.append(answerForm(s, send, 'tip', interaction));
      } else if (host) note(s.manualSteals ? 'Keep the song playing until you’re ready to close steals.' : 'The first complete answer wins. If nobody gets all fields, the fastest partial can win.');
      else {
        guestAnswers(area, s, send, interaction);
      }
    } else {
      const who = s.players[s.winner];
      const message = !who
        ? (s.stealDecision?.status === 'pending' ? 'Steal under review' : 'No card awarded')
        : who.name + (s.winner === s.turn ? ' placed it!' : ' stole it!');
      if (s.phase === 'finished') {
        podium(s, area);
        area.append(node('p', message, 'reveal-line'));
      } else heading(message);
      if (s.overridden) {
        area.append(node('p', 'Party decision · ' + currentAward(s) + ' earned the steal.', 'reveal-line'));
      } else if (s.hits.length) {
        const type = (s.stealFull ?? s.required.every(field => s.hits.includes(field))) ? 'Full' : 'Partial';
        const award = s.players[s.challenger].name + ' earned a steal credit. ';
        note(award + type + ' match · ' + s.hits.map(f => labels[f]).join(' + '));
      }
      if (s.stealDecision) area.append(stealDecisionPanel(s, send, interaction, host));
      if (s.bonus) area.append(node('span', active.name + ' earned a steal', 'tag'));
      if (me && !mine && s.submitted) {
        const spent = s.spending === 'submit' || s.spending === 'win' && s.challenger === s.me;
        area.append(node('p', (spent ? 'Spent 1' : 'Spent 0') + (s.challenger === s.me ? ' · Earned 1' : '') + ' · ' + count(me.credits) + ' left', 'small'));
      }
      if (s.stealMode && me) {
        const track = timeline(me.timeline, null, true);
        track.classList.add('pending-timeline');
        track.setAttribute('aria-label', 'Your revealed timeline');
        if (revealed && s.winner === s.me) {
          const index = mine ? s.choice : me.timeline.findIndex(item =>
            item.title === s.song.title && item.artist === s.song.artist && item.year === s.song.year);
          track.children[index]?.classList.add('just-revealed');
          requestAnimationFrame(() => {
            if (track.isConnected && track.children[index]) revealCardInTrack(track, track.children[index]);
          });
        }
        area.append(track);
      }
      const card = node('div', '', revealed ? 'tile answer just-revealed' : 'tile answer');
      card.append(node('strong', s.song.year), node('h2', s.song.title), node('p', s.song.artist), node('p', bingoCreditLabel(s.song), 'bingo-credit'));
      if (s.phase === 'finished') {
        const finalSong = node('details', '', 'final-song');
        finalSong.append(node('summary', 'Final song'), card);
        area.append(finalSong);
      } else {
        grid.append(card);
      }
      if (host) {
        if (s.provider !== 'youtube') area.append(node('p', 'Pause the music in QRSong before continuing.', 'small'));
        if (s.attempts) {
          const dialog = reviewSteals(s, send);
          actions.append(button('Review steals', () => dialog.showModal()), dialog);
          if (s.overridden) command('Undo override', 'undo', false);
        }
        if (s.phase === 'finished') command('Play again', 'again');
        else if (s.confirmFinal) command('Confirm final score', 'confirm');
        else if (!s.stealMode) command('Next song', 'next');
      } else if (!s.stealMode && s.phase === 'reveal') area.append(timeline(me.timeline));
    }
    if (s.pausedMs) {
      note('Clock paused');
      if (host) command('Resume clock manually', 'resume-timer', false);
    }
    if (s.canRestartTimer) {
      const restart = command('Restart timer', 'restart-timer', false);
      if (tvControls) {
        restart.classList.add('round-utility');
        tvControls.append(restart);
      }
    }
    if (host || s.song || s.practice) {
      const scores = scoreboard(s, send);
      if (host && !s.practice && s.phase !== 'finished') scores.classList.add('tv-scores');
      else area.append(scores);
      if (scores.classList.contains('tv-scores')) grid.append(scores);
    }
  }
  if (host && s.phase === 'lobby') {
    root.replaceChildren(actions, grid);
  } else {
    if (actions.children.length) area.append(actions);
    root.replaceChildren(grid);
    if (tvControls) {
      const bar = node('div', '', 'tv-round-bar');
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', 'Round controls');
      bar.append(tvControls);
      root.append(bar);
    }
  }
  if (host && !s.practice && s.phase !== 'lobby' && s.phase !== 'finished') {
    root.append(tvTimelines(s, interaction, revealed));
    const scores = grid.querySelector('.tv-scores');
    if (scores) root.append(scores);
  }
}
