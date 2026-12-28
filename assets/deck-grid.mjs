import { cardPayload } from './cards.mjs';
import { deckDetails, hasDeckCover } from './deck-details.mjs';

export function deckTile(deck, { index = 0, control, label = 'button' } = {}) {
  const tile = document.createElement(label);
  if (label === 'button') tile.type = 'button';
  tile.className = 'deck-tile';
  const art = document.createElement('span');
  art.className = 'deck-symbol';
  art.setAttribute('aria-hidden', 'true');
  const [glyph, description] = deckDetails(deck.id);
  if (deck.id === 'base-christmas') {
    art.classList.add('christmas-cover');
    art.textContent = glyph;
  } else if (hasDeckCover(deck.id) || deck.id === 'party') {
    const cover = document.createElement('img');
    cover.src = new URL('./covers/' + deck.id + '.webp', import.meta.url);
    cover.alt = '';
    cover.width = cover.height = 96;
    cover.loading = index < 2 ? 'eager' : 'lazy';
    cover.decoding = 'async';
    cover.onerror = () => art.replaceChildren(glyph);
    art.append(cover);
  } else {
    const hue = (index * 137.50776 + 18) % 360;
    art.style.setProperty('--cover-paper', 'hsl(' + hue + ' 45% 86%)');
    art.style.setProperty('--cover-ink', 'hsl(' + hue + ' 32% 32%)');
    art.classList.add('personal-cover', ['rings', 'stripes', 'dots'][index % 3]);
  }
  const nameplate = document.createElement('span');
  const title = document.createElement('strong');
  title.title = deck.name;
  title.textContent = deck.id.startsWith('base-') ? deck.name.replace(' · ', '\n') : deck.name;
  const subtitle = document.createElement('small');
  subtitle.textContent = description;
  const count = document.createElement('small');
  count.className = 'deck-count';
  const youtube = deck.cards.filter(card => card.youtubeId).length;
  const qrsong = deck.cards.filter(card => card.spotifyUrl || cardPayload(card, 'qrsong')).length;
  for (const [provider, total] of [['YouTube', youtube], ['QRSong', qrsong]]) {
    const badge = document.createElement('span');
    badge.className = 'source-' + provider.toLowerCase();
    badge.textContent = (provider === 'YouTube' ? 'YT' : 'QR') + ' ' + total;
    count.append(badge);
  }
  const descriptionText = youtube + ' of ' + deck.cards.length + ' have YouTube links. ' +
    qrsong + ' of ' + deck.cards.length + ' support QRSong.';
  count.dataset.details = descriptionText;
  count.setAttribute('role', 'img');
  count.setAttribute('aria-label', descriptionText);
  nameplate.append(title, subtitle, count);
  tile.append(art, nameplate);
  if (control) tile.append(control);
  return tile;
}

export function deckGroup(name, open = true) {
  const group = document.createElement('details');
  group.className = 'deck-group';
  group.open = open;
  const summary = document.createElement('summary');
  summary.textContent = name;
  const list = document.createElement('div');
  list.className = 'deck-options';
  group.append(summary, list);
  return { group, list };
}

export function filterDecks(container, query) {
  const keyword = query.trim().toLocaleLowerCase();
  for (const list of container.querySelectorAll('.deck-options')) {
    for (const tile of list.children) tile.hidden = !tile.textContent.replace(/\s+/g, ' ').toLocaleLowerCase().includes(keyword);
    if (keyword && [...list.children].some(tile => !tile.hidden)) list.parentElement.open = true;
  }
}

// The picker reuses the established native controls and change handlers.
export function setupDeckGrid(button, select, extras, getDecks) {
  const dialog = document.createElement('dialog');
  dialog.className = 'deck-grid-sheet';
  dialog.setAttribute('aria-label', 'Choose decks');
  const heading = document.createElement('h2');
  heading.textContent = 'Choose decks';
  const search = document.createElement('input');
  search.type = 'search';
  search.setAttribute('aria-label', 'Find decks');
  search.placeholder = 'Find decks';
  const contents = document.createElement('div');
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Done';
  done.onclick = () => dialog.close();
  search.oninput = () => filterDecks(contents, search.value);
  dialog.append(heading, search, contents, done);
  document.body.append(dialog);

  button.onclick = async () => {
    search.value = '';
    contents.textContent = 'Loading decks…';
    dialog.showModal();
    try {
      const { basic, personal } = await getDecks();
      if (!dialog.open) return;
      const selected = new Set([select.value, ...[...extras.querySelectorAll('input:checked')].map(input => input.value)]);
      const groups = [['Basic decks', basic], ['My decks', personal]];
      contents.replaceChildren(...groups.map(([name, decks]) => {
        const { group, list } = deckGroup(name);
        for (const [index, deck] of decks.entries()) {
          const tile = deckTile(deck, { index });
          tile.setAttribute('aria-pressed', String(selected.has(deck.id)));
          tile.onclick = () => {
            if (select.value === deck.id) return;
            select.value = deck.id;
            select.dispatchEvent(new Event('change'));
            dialog.close();
          };
          const option = document.createElement('div');
          option.className = 'deck-grid-option';
          option.append(tile);
          const extra = [...extras.querySelectorAll('input')].find(input => input.value === deck.id);
          if (select.value === deck.id) {
            const active = document.createElement('span');
            active.className = 'active-deck-label';
            active.textContent = 'Active deck';
            option.append(active);
          } else if (extra) {
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.setAttribute('aria-label', 'Include ' + deck.name + ' in the mix');
            const update = () => {
              toggle.textContent = extra.checked ? 'Included' : 'Include in mix';
              toggle.setAttribute('aria-pressed', String(extra.checked));
            };
            toggle.onclick = () => {
              extra.checked = !extra.checked;
              extra.dispatchEvent(new Event('change', { bubbles: true }));
              tile.setAttribute('aria-pressed', String(extra.checked));
              update();
            };
            update();
            option.append(toggle);
          }
          list.append(option);
        }
        return group;
      }));
      search.focus();
    } catch { contents.textContent = 'Decks could not load. Use the active deck control.'; }
  };
}
