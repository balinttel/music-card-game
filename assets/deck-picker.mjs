import { getLibrary, setupDeckPicker } from './cards.mjs';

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
  let extras = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved)) extras = saved;
  } catch {}
  const savedIds = new Set(getLibrary().decks.map(d => d.id));
  const base = catalog.filter(d => !savedIds.has(d.id));
  const allDecks = () => [...getLibrary().decks, ...base];
  const read = () => {
    const active = select.value;
    const decks = allDecks();
    const first = decks.find(deck => deck.id === active);
    return [first, ...decks.filter(deck => deck.id !== active && extras.includes(deck.id))];
  };
  const refresh = () => renderMixChoices(box, allDecks(), select.value, extras, ids => {
    extras = ids;
    try { sessionStorage.setItem(key, JSON.stringify(ids)); } catch {}
    onChange();
  });
  setupDeckPicker(select, () => {
    try { sessionStorage.removeItem(key + '.base'); } catch {}
    refresh();
    onChange();
  }, base.map(d => d.id));
  if (base.length) {
    const group = document.createElement('optgroup');
    group.label = 'Base decks';
    for (const deck of base) group.append(new Option(deck.name, deck.id));
    select.append(group);
    try {
      const selected = !new URLSearchParams(location.search).has('mode') && sessionStorage.getItem(key + '.base');
      if (base.some(deck => deck.id === selected)) select.value = selected;
    } catch {}
    select.addEventListener('change', () => {
      if (!base.some(deck => deck.id === select.value)) return;
      try { sessionStorage.setItem(key + '.base', select.value); } catch {}
      refresh();
      onChange();
    });
  }
  refresh();
  return read;
}

export function mixId(decks) {
  // Preserve single-deck progress keys and avoid ambiguity between deck IDs.
  if (decks.length === 1) return decks[0].id;
  return decks.map(deck => deck.id).join('+');
}

export async function loadBaseDecks() {
  const response = await fetch(new URL('../decks/myster-base-decks.json', import.meta.url), {
    signal: globalThis.AbortSignal?.timeout?.(10000),
  });
  if (!response.ok) throw new Error('The base decks could not be loaded. Try again.');
  const { normalizeLibrary } = await import('./cards.mjs');
  return normalizeLibrary(await response.json()).decks;
}
