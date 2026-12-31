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

export function setupDeckGrid(button, picker, getDecks) {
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
  const footer = document.createElement('footer');
  const count = document.createElement('p');
  count.setAttribute('role', 'status');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialog.close();
  const apply = document.createElement('button');
  apply.type = 'button';
  apply.className = 'primary';
  apply.textContent = 'Use selected decks';
  footer.append(count, cancel, apply);
  let selected;
  const refresh = () => {
    count.textContent = selected.size === 1 ? '1 deck selected' : selected.size + ' decks selected';
    apply.disabled = !selected.size;
  };
  apply.onclick = () => {
    const current = picker.read();
    if (current.length !== selected.size || current.some(deck => !selected.has(deck.id))) {
      picker.setDecks([...selected]);
    }
    dialog.close();
  };
  search.oninput = () => filterDecks(contents, search.value);
  dialog.append(heading, search, contents, footer);
  document.body.append(dialog);

  button.onclick = () => {
    search.value = '';
    selected = new Set(picker.read().map(deck => deck.id));
    const { basic, personal } = getDecks();
    contents.replaceChildren(...[['My decks', personal], ['Basic decks', basic]].map(([name, decks]) => {
      const { group, list } = deckGroup(name);
      for (const [index, deck] of decks.entries()) {
        const tile = deckTile(deck, { index });
        tile.setAttribute('aria-label', deck.name);
        const update = () => tile.setAttribute('aria-pressed', String(selected.has(deck.id)));
        tile.onclick = () => {
          if (selected.has(deck.id)) selected.delete(deck.id);
          else selected.add(deck.id);
          update();
          refresh();
        };
        update();
        list.append(tile);
      }
      return group;
    }));
    refresh();
    dialog.showModal();
    search.focus();
  };
  button.disabled = false;
}
