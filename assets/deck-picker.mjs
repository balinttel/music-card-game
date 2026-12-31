import { getLibrary, saveLibrary } from './cards.mjs';

export function renderMixChoices(box, decks, primary, selected, onChange) {
  const checked = new Set(selected);
  box.replaceChildren(...decks.filter(deck => deck.id !== primary).map(deck => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = deck.id;
    input.checked = checked.has(deck.id);
    const label = document.createElement('label');
    label.append(input, document.createTextNode(deck.name));
    return label;
  }));
  box.onchange = () => onChange([...box.querySelectorAll('input:checked')].map(input => input.value));
}

export function setupGameDeckPicker(select, box, onChange = () => location.reload(), catalog = []) {
  const key = 'myster.mix.' + location.pathname;
  const requested = new URLSearchParams(location.search).get('deck');
  const library = getLibrary();
  const saved = library.decks.filter(deck => !library.hiddenBasics?.includes(deck.id));
  const savedIds = new Set(saved.map(deck => deck.id));
  const base = catalog.filter(deck => !savedIds.has(deck.id));
  const decks = [...saved, ...base];
  let extras = [];
  let prior;
  try {
    const stored = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(stored)) extras = stored;
    if (!new URLSearchParams(location.search).has('mode')) prior = sessionStorage.getItem(key + '.base');
  } catch { /* Use the current library selection. */ }
  const exists = id => decks.some(deck => deck.id === id);
  select.replaceChildren(...saved.map(deck => new Option(deck.name, deck.id)));
  if (base.length) {
    const group = document.createElement('optgroup');
    group.label = 'Basic decks';
    for (const deck of base) group.append(new Option(deck.name, deck.id));
    select.append(group);
  }
  select.value = [requested, prior, library.active].find(exists) ?? decks[0]?.id ?? '';
  const read = () => {
    const first = decks.find(deck => deck.id === select.value);
    return first ? [first, ...decks.filter(deck => deck !== first && extras.includes(deck.id))] : [];
  };
  function setDecks(ids) {
    const selected = new Set(ids.filter(exists));
    if (!selected.size) return;
    const primary = selected.has(select.value) ? select.value : selected.values().next().value;
    select.value = primary;
    extras = [...selected].filter(id => id !== primary);
    try {
      sessionStorage.setItem(key, JSON.stringify(extras));
      if (savedIds.has(primary)) {
        sessionStorage.removeItem(key + '.base');
        const latest = getLibrary();
        if (latest.active !== primary) saveLibrary({ ...latest, active: primary });
      } else sessionStorage.setItem(key + '.base', primary);
    } catch { /* In-memory selection remains available. */ }
    const url = new URL(location.href);
    url.searchParams.set('deck', primary);
    history.replaceState(history.state, '', url);
    refresh();
    onChange();
  }
  const refresh = () => renderMixChoices(box, decks, select.value, extras, ids => setDecks([select.value, ...ids]));
  select.addEventListener('change', () => setDecks([select.value, ...extras]));
  refresh();
  return { read, setDecks };
}

export function mixId(decks) {
  // Preserve single-deck progress keys and avoid ambiguity between deck IDs.
  if (decks.length === 1) return decks[0].id;
  return decks.map(deck => deck.id).sort().join('+');
}

export async function loadBaseDecks({ originals = false } = {}) {
  const response = await fetch(new URL('../decks/myster-base-decks.json', import.meta.url), {
    signal: globalThis.AbortSignal?.timeout?.(10000),
  });
  if (!response.ok) throw new Error('The base decks could not be loaded. Try again.');
  const { normalizeLibrary } = await import('./cards.mjs');
  const source = await response.json();
  if (!Array.isArray(source?.decks) || !source.decks.length) throw new Error('The deck catalogue is invalid.');
  const decks = [];
  const seen = new Set();
  for (const [index, raw] of source.decks.entries()) {
    const [deck] = normalizeLibrary({ active: raw?.id, decks: [raw] }).decks;
    if (seen.has(deck.id)) throw new Error('A basic deck ID is repeated.');
    seen.add(deck.id);
    decks.push(deck);
    // Keep the catalogue responsive while checking every song on slower phones.
    if (index % 4 === 3 && globalThis.scheduler?.yield) await scheduler.yield();
  }
  if (!seen.has(source.active)) throw new Error('The default basic deck is missing.');
  if (originals) return decks;
  return orderBasicDecks(decks, getLibrary());
}


export function orderBasicDecks(originals, library) {
  const preferred = library.basicOrder ?? [];
  const ids = [...new Set([...preferred, ...originals.map(deck => deck.id)])];
  const byId = new Map(originals.map(deck => [deck.id, deck]));
  const customized = new Map(library.decks.map(deck => [deck.id, deck]));
  return ids.filter(id => byId.has(id) && !library.hiddenBasics?.includes(id))
    .map(id => customized.get(id) ?? byId.get(id));
}

export function onlyPersonalDecks(library) {
  return [...library.decks.filter(deck => !deck.id.startsWith('base-') && deck.id !== 'default'),
    ...library.decks.filter(deck => deck.id === 'default')];
}
