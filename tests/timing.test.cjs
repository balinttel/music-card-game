const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('separate sensor, API, player readiness and buffering delays', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  for (const phase of ['control', 'sensor', 'api', 'ready', 'buffer']) {
    const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(10000);
    await page.route('https://myster.test/**', route => {
      const file = new URL(route.request().url()).pathname;
      const type = file.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
      return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
    });
    await page.route('https://www.youtube.com/**', route => route.fulfill({ body: '' }));
    await page.goto('https://myster.test/youtube.html?video=dQw4w9WgXcQ&arm=1&prepare=0&diagnostics=1');
    await page.evaluate(phase => {
      window.installPlayer = () => {
        window.YT = {
          PlayerState: { PLAYING: 1, BUFFERING: 3 },
          Player: class {
            constructor(frame, { events }) {
              this.events = events;
              setTimeout(() => events.onReady({ target: this }), phase === 'ready' ? 3000 : 0);
            }
            playVideo() {
              this.events.onStateChange({ data: 3 });
              setTimeout(() => this.events.onStateChange({ data: 1 }), phase === 'buffer' ? 3000 : 0);
            }
            destroy() {}
          },
        };
        window.onYouTubeIframeAPIReady();
      };
      if (phase !== 'api') window.installPlayer();
    }, phase);
    await page.getByRole('heading', { name: 'Waiting for the flip' }).waitFor();
    await page.evaluate(phase => {
      window.flipTime = performance.now();
      const tilt = () => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 }));
      if (phase === 'sensor') setTimeout(tilt, 3000);
      else tilt();
      if (phase === 'api') setTimeout(window.installPlayer, 3000);
    }, phase);
    await page.waitForFunction(() => document.getElementById('timing').textContent.length);
    const timing = await page.locator('#timing').textContent();
    const elapsed = await page.evaluate(() => Math.round(performance.now() - window.flipTime));
    t.diagnostic(phase + ' · simulated flip to observed result ' + elapsed + ' ms · ' + timing.replaceAll('\n', ' / '));
    const delayed = { api: 'Iframe to API initialization', ready: 'Initialization to play request', buffer: 'Request to PLAYING' };
    if (phase !== 'control') assert.ok(elapsed >= 2990);
    if (delayed[phase]) {
      const row = timing.split('\n').find(line => line.startsWith(delayed[phase]));
      assert.ok(Number(row.match(/\d+/)[0]) >= 2990);
    }
    await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 0, gamma: 0 })));
    await page.locator('#action').click();
    await page.locator('#answer-button').click();
    await page.locator('#song-answer').waitFor();
    assert.equal(await page.locator('#song-year').textContent(), '1987');
    assert.equal(await page.locator('#cover').isVisible(), false);
    await page.close();
  }
});
