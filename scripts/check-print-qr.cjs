// Requires Poppler (pdfinfo and pdftoppm). Decode the rendered codes, including partial sheets.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync, readdirSync, mkdtempSync, rmSync} = require('node:fs');
const {join} = require('node:path');
const jsQR = require('../assets/vendor/jsqr.min.js');
const [base, log] = process.argv.slice(2);
if (!base || !log) throw new Error('Provide the PDF directory and the log from scripts/classical-print.mjs.');
const manifest = JSON.parse(readFileSync(log, 'utf8').trim().split('\n').at(-1));
const dir = mkdtempSync(join(require('node:os').tmpdir(), 'classical-raster-'));
const dpi = 144;
// The 48 mm QR is centered in each 60 mm card, starting at (15, 17) mm.
const px = mm => Math.round(mm * dpi / 25.4);
try {
  for (const {name, payloads} of manifest) {
    const pdf = join(base, name);
    const pages = Math.ceil(payloads.length / 12) * 2;
    const info = execFileSync('pdfinfo', [pdf], {encoding: 'utf8'});
    assert.match(info, new RegExp('Pages:\\s+' + pages + '\\n'));
    assert.match(info, /Page size:.*\(A4\)/);
    const prefix = join(dir, name);
    execFileSync('pdftoppm', ['-o', '-r', String(dpi), pdf, prefix]);
    const fronts = readdirSync(dir).filter(path => path.startsWith(name)).sort();
    assert.equal(fronts.length, pages / 2);
    for (const [sheet, front] of fronts.entries()) {
      const ppm = readFileSync(join(dir, front));
      const header = /^P6\n(\d+) (\d+)\n255\n/.exec(ppm.toString('ascii', 0, 40));
      assert.ok(header);
      const width = Number(header[1]);
      const start = header[0].length;
      for (const [i, payload] of payloads.slice(sheet * 12, sheet * 12 + 12).entries()) {
        const left = px(21 + (i % 3) * 60);
        const top = px(23 + Math.floor(i / 3) * 60);
        const crop = px(48);
        const rgba = new Uint8ClampedArray(crop * crop * 4);
        for (let y = 0; y < crop; y++) {
          for (let x = 0; x < crop; x++) {
            const source = start + 3 * ((top + y) * width + left + x);
            const target = 4 * (y * crop + x);
            rgba[target] = ppm[source]; rgba[target + 1] = ppm[source + 1];
            rgba[target + 2] = ppm[source + 2]; rgba[target + 3] = 255;
          }
        }
        const decoded = jsQR(rgba, crop, crop, {inversionAttempts: 'dontInvert'});
        if (name === 'classical-youtube-test.pdf') assert.match(payload, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
        else assert.match(payload, /^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/);
        assert.equal(decoded?.data, payload, `${name} sheet ${sheet + 1}, card ${i + 1}`);
      }
    }
    console.log(`${name}: ${payloads.length} QR payloads matched exactly across ${pages} A4 pages`);
  }
} finally {
  rmSync(dir, {recursive: true, force: true});
}
