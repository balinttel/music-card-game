// With Chrome installed, run from the repo root:
// npm install --no-save --package-lock=false playwright@1.62.1
// node --test tests/countdown.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

function fakeYouTube() {
  window.players = [];
  window.YT = {
    PlayerState: { PLAYING: 1, PAUSED: 2, ENDED: 0 },
    Player: class {
      constructor(frame, { events }) {
        this.seconds = Number(new URL(frame.src).searchParams.get('start'));
        this.plays = 0;
        this.destroyed = false;
        this.events = events;
        players.push(this);
        setTimeout(() => events.onReady({ target: this }), 0);
      }
      playVideo() {
        this.plays++;
        setTimeout(() => this.events.onStateChange({ target: this, data: YT.PlayerState.PLAYING }), 0);
      }
      getCurrentTime() { return this.seconds; }
      destroy() { this.destroyed = true; }
    }
  };
  window.onYouTubeIframeAPIReady();
}

for (const filename of ['countdown-test.html', 'youtube.html']) {
  const prototype = filename === 'countdown-test.html';
  test(filename + ' face-down gate, pickup, screen lock and resume', async t => {
    const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
    const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 393, height: 851 }, isMobile: true });
    page.setDefaultTimeout(6000);
    const url = 'https://myster.test/' + filename + (prototype ? '' : '?prepare=0&diagnostics=1');
    const embeds = [];
    await page.route('**/*', route => {
      const request = route.request().url();
      if (request === url) return route.fulfill({ path: path.join(__dirname, '..', filename) });
      if (request === 'https://www.youtube.com/iframe_api') {
        return route.fulfill({ contentType: 'application/javascript', body: '(' + fakeYouTube + ')()' });
      }
      if (request.startsWith('https://www.youtube.com/embed/')) {
        embeds.push(request);
        return route.fulfill({ contentType: 'text/html', body: '<body></body>' });
      }
      if (request.startsWith('https://myster.test/assets/')) {
        const file = new URL(request).pathname;
        return route.fulfill({ path: path.join(__dirname, '..', file),
          contentType: file.endsWith('.mjs') ? 'text/javascript' : 'text/css' });
      }
      return route.abort();
    });
    await page.goto(url);
    const tilt = beta => page.evaluate(beta => {
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma: 0 }));
    }, beta);
    const heading = name => page.getByRole('heading', { name, exact: true }).waitFor();
    const frames = page.locator('#screen iframe');
    const count = page.locator('#count');

    await tilt(0);
    await page.getByRole('button', { name: prototype ? 'Play in 3 seconds' : 'Start round' }).click();
    await tilt(0);
    if (prototype) {
      for (const digit of ['3', '2', '1', '0']) {
        await count.getByText(digit, { exact: true }).waitFor();
      }
      t.diagnostic('Prototype countdown ran face up from 3 to 0');
    } else {
      assert.equal(await count.count(), 0);
    }
    await heading('Waiting for the flip');
    await tilt(0);
    assert.equal(await frames.count(), 0);
    assert.equal(await page.evaluate(() => players.length), 0);
    assert.equal(embeds.length, 0);
    t.diagnostic('No video selected while face up');

    await tilt(179);
    await heading('Playing');
    assert.equal(await frames.count(), 1);
    assert.deepEqual(await page.evaluate(() => players.map(p => p.plays)), [1]);
    t.diagnostic('First flip started playback');

    const saved = 37.8;
    await page.evaluate(seconds => { players[0].seconds = seconds; }, saved);
    await tilt(75);
    await heading('Paused');
    assert.equal(await frames.count(), 0);
    assert.equal(await page.evaluate(() => players[0].destroyed), true);
    t.diagnostic('Pickup destroyed the player and removed the iframe');

    await tilt(179);
    await heading('Playing');
    assert.deepEqual(await page.evaluate(() => players.map(p => p.plays)), [1, 1]);
    const start = Number(new URL(await frames.getAttribute('src')).searchParams.get('start'));
    assert.ok(Math.abs(start - saved) < 1, 'Expected resume within one second, got ' + start);
    t.diagnostic('Second flip requested playback at ' + start + 's after pickup at ' + saved + 's');

    await page.evaluate(() => {
      players[1].seconds = 62.4;
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await heading('Paused');
    assert.equal(await frames.count(), 0);
    assert.equal(await page.evaluate(() => players[1].destroyed), true);
    await tilt(179);
    assert.equal(await frames.count(), 0, 'Hidden page must stay silent');

    await page.reload();
    await heading('Paused');
    await tilt(0);
    assert.equal(await frames.count(), 0, 'Restored page must wait for face down');
    await tilt(179);
    await heading('Playing');
    assert.equal(new URL(await frames.getAttribute('src')).searchParams.get('start'), '62');
    if (filename === 'youtube.html') {
      const log = await page.locator('#diagnostics').textContent();
      for (const event of ['Face down detected', 'Player initialization', 'Player ready and visible', 'YouTube playing event']) {
        assert.ok(log.includes(event), event);
      }
    }
    t.diagnostic('Screen-off paused playback, and a reload preserved the saved position');
  });
}
