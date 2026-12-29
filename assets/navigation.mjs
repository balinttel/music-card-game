import { getLibrary } from './cards.mjs';
import { onlyPersonalDecks } from './deck-picker.mjs';

const paths = {
  tv: 'M2 4h20v13H2ZM8 21h8m-4-4v4M9 8l6 2.5L9 13z',
  phone: 'M6 2h12v20H6zM11 18h2',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  settings: 'M4 6h16M8 3v6M4 12h16m-4-3v6M4 18h16m-9-3v6',
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  scan: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m3-3h12',
  video: 'M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4ZM10 9v6l5-3z',
  stop: 'M5 5h14v14H5z',
  next: 'M5 5v14l10-7zM19 5v14',
  eye: 'M2 12q10-16 20 0-10 16-20 0zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  play: 'M8 5v14l11-7z',
  deck: 'M3 6h15v15H3zM7 3h14v14M7 10h1m5 0h1m-7 7h1m5-2v2h1',
  library: 'M4 4v16M9 4v16m5-15 5 15',
  print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M19 5 5 19',
  plus: 'M12 4v16M4 12h16',
  more: 'M4 12h.1m7.9 0h.1m7.9 0h.1',
  import: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  trash: 'M4 6h16M9 6V3h6v3m3 0-1 14H7L6 6m4 4v6m4-6v6',
  edit: 'M4 16 16 4l4 4L8 20H4zM13 7l4 4',
  down: 'm6 9 6 6 6-6',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'glyph');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', paths[name]);
  if (name === 'more') path.setAttribute('stroke-width', '4');
  svg.append(path);
  return svg;
}

const roomNav = document.querySelector('[data-room-nav]');
const header = roomNav || document.querySelector('.site-header');
const current = location.pathname.split('/').pop() || 'index.html';
const pages = [
  ['index.html', 'Home', 'home'],
  ['scan.html', 'Scan to play', 'scan'],
  ['youtube.html', 'Live deck', 'video'],
  ['deck.html', 'QR cards to scan', 'deck'],
  ['room.html', 'Host on TV', 'tv'],
  ['join.html', 'Join a room', 'phone'],
  ['manage.html', 'Deck library', 'library'],
  ['print.html', 'Print cards', 'print'],
];
const drawer = document.createElement('dialog');
drawer.className = 'drawer';
drawer.setAttribute('aria-label', 'Navigation');
const rail = document.createElement('aside');
rail.className = 'rail';
const brand = '<a class="brand" href="./"><span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>Myster</a>';
header.innerHTML = '<button type="button" aria-label="Open menu" data-icon="menu"></button>' + brand;
rail.innerHTML = '<div class="rail-top">' + brand + '<button type="button" aria-label="Close menu" data-icon="close"></button></div><nav aria-label="Main"></nav><div class="rail-decks"><div class="rail-label">My decks<a href="manage.html?new=1" aria-label="New deck" data-icon="plus"></a></div><div id="deck-links"></div></div>';
document.body.prepend(drawer);
const nav = rail.querySelector('nav');
for (const [href, title, symbol] of pages) {
  const link = document.createElement('a');
  link.href = href;
  link.append(icon(symbol), title);
  if (current === href || (current === 'scan-image.html' && href === 'scan.html')) {
    link.setAttribute('aria-current', 'page');
  }
  nav.append(link);
}
const mobile = matchMedia('(max-width: 800px)');
function placeMenu() {
  drawer.close();
  if (roomNav || mobile.matches) drawer.append(rail);
  else header.after(rail);
}
placeMenu();
mobile.addEventListener('change', () => {
  placeMenu();
  if (!roomNav && !mobile.matches) renderDeckLinks();
});
header.querySelector('button').onclick = () => {
  drawer.showModal();
  renderDeckLinks();
};
rail.querySelector('button').onclick = () => drawer.close();
drawer.onclick = event => { if (event.target === drawer) drawer.close(); };
for (const node of document.querySelectorAll('[data-icon]')) node.prepend(icon(node.dataset.icon));

export function renderDeckLinks(library) {
  if ((roomNav || mobile.matches) && !drawer.open) return;
  library ??= getLibrary();
  rail.querySelector('#deck-links').replaceChildren(...onlyPersonalDecks(library).map((deck, i) => {
    const link = document.createElement('a');
    link.href = 'manage.html?deck=' + encodeURIComponent(deck.id);
    const art = document.createElement('span');
    art.className = 'mini art-' + (i % 5);
    const title = document.createElement('span');
    title.textContent = deck.name;
    const count = document.createElement('small');
    count.textContent = deck.cards.length;
    link.append(art, title, count);
    if (library.active === deck.id) link.classList.add('current-deck');
    return link;
  }));
}
renderDeckLinks();
window.addEventListener('pageshow', event => { if (event.persisted) renderDeckLinks(); });
document.getElementById('active-deck')?.addEventListener('change', () => renderDeckLinks());
