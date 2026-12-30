import { findPairs, localPairs } from './pairing.mjs';
import { isYouTubeId, resolveScan } from './scan-target.mjs';

const el = id => document.getElementById(id);
function make(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

export function setupPairing({ getCards, knownCards, show, update, report }) {
  const dialog = el('pair-dialog');
  const lookup = el('lookup');
  const save = el('apply-pairs');
  let rows = [];
  let controller;

  function refresh() {
    const count = rows.filter(row => row.selected).length;
    const missing = rows.filter(row => !row.selected && !row.choices.length).length;
    el('pair-stats').textContent = [count + ' selected', (rows.length - missing - count) + ' to review', missing + ' unmatched'].join(' · ');
    el('pair-online').hidden = !controller && !rows.some(row => !row.checked && !row.selected && !row.choices.length);
    save.disabled = !!controller || !count || rows.some(row => row.invalid);
    save.textContent = count === 1 ? 'Save 1 match' : 'Save ' + count + ' matches';
  }

  function entry(row) {
    const item = make('div');
    const name = row.card.title;
    const title = make('strong', name);
    const artist = make('small', row.card.artist + ' · ' + row.card.year);
    const note = make('small');
    const preview = make('a', 'Open video');
    const search = make('a', 'Search YouTube');
    search.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(row.card.artist + ' ' + name + ' official');
    for (const link of [preview, search]) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    const input = make('input');
    input.type = 'text';
    input.placeholder = 'Paste YouTube link or ID';
    input.setAttribute('aria-label', 'YouTube link for ' + name);
    input.value = row.manual || '';
    const choice = make('select');
    choice.setAttribute('aria-label', 'Video for ' + name);
    choice.add(new Option('Skip this song', ''));
    row.choices.forEach((id, index) => {
      const label = row.choices.length === 1 ? 'Use this video' : 'Video ' + (index + 1);
      choice.add(new Option(label, id));
    });
    choice.hidden = !row.choices.length;
    choice.value = row.manual ? '' : row.selected;
    const sync = () => {
      const video = row.selected || (row.choices.length === 1 && !row.manual ? row.choices[0] : '');
      preview.hidden = !video;
      if (video) preview.href = 'https://www.youtube.com/watch?v=' + video;
      else preview.removeAttribute('href');
      input.setCustomValidity(row.invalid ? 'Enter a valid YouTube video link or ID.' : '');
      input.setAttribute('aria-invalid', String(!!row.invalid));
      if (row.invalid) note.textContent = 'Check this YouTube link or ID.';
      else note.textContent = row.manual ? 'Pasted link' : row.choices.length > 1 ? 'Multiple matches · choose a video' : row.source || (row.checked ? 'No match found' : 'No local match');
    };
    choice.onchange = () => {
      row.selected = choice.value;
      row.manual = input.value = '';
      row.invalid = false;
      sync();
      refresh();
    };
    input.oninput = () => {
      const text = row.manual = input.value.trim();
      choice.value = '';
      row.selected = isYouTubeId(text) ? text : resolveScan(text, []).videoId || '';
      row.invalid = !!text && !row.selected;
      sync();
      refresh();
    };
    const links = make('div');
    links.className = 'actions';
    links.append(preview, search);
    const manual = make('details');
    manual.append(make('summary', 'Paste a different link'), input);
    manual.open = !!row.manual;
    item.append(title, artist, note, choice, links);
    if (row.choices.length) item.append(manual);
    else item.insertBefore(input, links);
    sync();
    return item;
  }

  function render() {
    el('pair-rows').replaceChildren(...rows.map(entry));
    refresh();
  }

  el('pair').onclick = () => {
    rows = localPairs(getCards(), knownCards());
    render();
    el('pair-rows').scrollTop = 0;
    show('pair-dialog');
  };
  dialog.onclose = () => {
    controller?.abort();
    controller = null;
    lookup.textContent = 'Find more matches';
    el('pair-rows').inert = false;
  };
  lookup.onclick = async () => {
    if (controller) return controller.abort();
    const request = controller = new AbortController();
    lookup.textContent = 'Looking up songs · Stop';
    el('pair-rows').inert = true;
    dialog.querySelector('.error').textContent = '';
    refresh();
    try {
      await findPairs(rows, request.signal, (done, total) => {
        if (request === controller) lookup.textContent = 'Stop lookup · ' + done + ' of ' + total;
      });
    } catch (error) {
      if (request === controller && !request.signal.aborted) {
        if (error.name === 'TimeoutError') report(new Error('Lookup timed out. Save completed matches or try again.'));
        else if (error instanceof TypeError) report(new Error('Could not reach Wikidata. Check your connection.'));
        else report(error);
      }
    } finally {
      if (request === controller) {
        controller = null;
        lookup.textContent = 'Find more matches';
        el('pair-rows').inert = false;
        render();
      }
    }
  };
  save.onclick = async () => {
    if (save.disabled || controller) return;
    const next = [...getCards()];
    const chosen = rows.filter(row => row.selected);
    try {
      for (const row of chosen) {
        if (next[row.index] !== row.card || row.card.youtubeId) throw new Error('The deck changed. Reopen matching.');
        next[row.index] = { ...row.card, youtubeId: row.selected };
      }
      await update(next, 'Saved ' + chosen.length + (chosen.length === 1 ? ' YouTube match.' : ' YouTube matches.'));
    } catch (error) { report(error); }
  };
}
