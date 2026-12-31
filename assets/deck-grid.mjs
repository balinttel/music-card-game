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
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Done';
  let selected;
  done.onclick = () => {
    dialog.close();
    if (!selected?.size) return;
    if (picker.read().map(deck => deck.id).some(id => !selected.has(id)) || picker.read().length !== selected.size) {
      picker.setDecks([...selected]);
    }
  };
  search.oninput = () => filterDecks(contents, search.value);
  dialog.append(heading, search, contents, done);
  document.body.append(dialog);

  button.onclick = async () => {
    selected = null;
    done.disabled = true;
    search.value = '';
    contents.textContent = 'Loading decks…';
    dialog.showModal();
    try {
      const { basic, personal } = await getDecks();
      if (!dialog.open) return;
      selected = new Set(picker.read().map(deck => deck.id));
      done.disabled = !selected.size;
      const groups = [['Basic decks', basic], ['My decks', personal]];
      contents.replaceChildren(...groups.map(([name, decks]) => {
        const { group, list } = deckGroup(name);
        for (const [index, deck] of decks.entries()) {
          const tile = deckTile(deck, { index });
          tile.setAttribute('aria-pressed', String(selected.has(deck.id)));
          const option = document.createElement('div');
          option.className = 'deck-grid-option';
          option.append(tile);
          const toggle = document.createElement('button');
          toggle.type = 'button';
          toggle.setAttribute('aria-label', 'Include ' + deck.name + ' in the mix');
          const update = () => {
            const checked = selected.has(deck.id);
            toggle.textContent = checked ? 'Included' : 'Include in mix';
            toggle.setAttribute('aria-pressed', String(checked));
            tile.setAttribute('aria-pressed', String(checked));
          };
          toggle.onclick = () => {
            if (selected.has(deck.id)) selected.delete(deck.id);
            else selected.add(deck.id);
            done.disabled = !selected.size;
            update();
          };
          tile.onclick = toggle.onclick;
          update();
          option.append(toggle);
          list.append(option);
        }
        return group;
      }));
      search.focus();
    } catch { contents.textContent = 'Decks could not load. Use the active deck control.'; }
  };
}
