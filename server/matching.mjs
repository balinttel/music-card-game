const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
  .replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '');

// Optimal string alignment distance, with an adjacent swap counting as one
// typo. Both inputs are bounded by the 200-character card/answer limit.
function closeEnough(text, expected, rule) {
  const target = normalize(expected);
  if (text === target) return true;
  if (rule === 'strict') return false;
  const a = [...text], b = [...target];
  const length = b.length;
  if (length < 5) return false;
  const limit = rule === 'relaxed' && length >= 9 ? 2 : 1;
  if (Math.abs(a.length - b.length) > limit) return false;
  // Distinguish sequels and numbers in titles, even in relaxed mode.
  if (text.replace(/\P{N}/gu, '') !== target.replace(/\P{N}/gu, '')) return false;
  let older;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], older[j - 2] + 1);
      }
    }
    older = previous;
    previous = row;
  }
  return previous[b.length] <= limit;
}

export function matches(field, value, song, rule) {
  if (typeof value !== 'string' || value.length > 200 || !value.trim()) return false;
  if (field === 'year') return value.trim() === String(song.year);
  const expected = song[field];
  const text = normalize(value);
  if (!text) return value.trim() === expected.trim();
  if (closeEnough(text, expected, rule)) return true;
  if (field !== 'artist') return false;
  // Accept the main artist without a featured credit.
  const [main] = expected.split(/\s+(?:feat\.?|ft\.?|featuring)\s+/i);
  return main !== expected && closeEnough(text, main, rule);
}
