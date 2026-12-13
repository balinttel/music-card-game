const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

function fakeAPI() {
  window.requests = [];
  window.players = [];
  window.YT = {
    PlayerState: { PLAYING: 1, BUFFERING: 3 },
    Player: class {
      constructor(frame, { events }) {
        this.events = events;
        this.url = frame.src;
        players.push(this);
        this.ready = () => events.onReady({ target: this });
        if (!window.delay || new URL(this.url).pathname !== '/embed/') setTimeout(this.ready, 150);
      }
      getCurrentTime() { return 18.6; }
      loadVideoById(id) {
        requests.push(id);
        this.events.onStateChange({ data: 1 });
      }
      playVideo() { this.loadVideoById(new URL(this.url).pathname.split('/').pop()); }
      destroy() { this.destroyed = true; }
    }
  };
  window.onYouTubeIframeAPIReady();
}

test('early player prepares without selecting a video, then resumes through normal playback', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(7000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'myster.test') {
      const type = url.pathname.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
      return route.fulfill({ path: path.join(__dirname, '..', url.pathname), ...type });
    }
    if (url.pathname === '/iframe_api') {
      return route.fulfill({ contentType: 'text/javascript', body: '(' + fakeAPI + ')()' });
    }
    return route.fulfill({ body: '' });
  });
  const tilt = beta => page.evaluate(beta => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma: 0 }));
  }, beta);
  const calls = () => page.evaluate(() => requests);
  const action = page.locator('#action');
  const frame = page.locator('#screen iframe');
  const id = 'dQw4w9WgXcQ';
  await page.goto('https://myster.test/youtube.html?prepare=1&video=' + id + '&countdown=1');
  await page.waitForFunction(() => document.querySelector('#diagnostics').textContent.includes('Empty player ready'));
  assert.equal(new URL(await frame.getAttribute('src')).pathname, '/embed/');
  await tilt(179);
  await tilt(0);
  assert.deepEqual(await calls(), []);
  await page.getByText('Waiting for the flip', { exact: true }).waitFor();
  assert.deepEqual(await calls(), []);
  await tilt(179);
  await tilt(179);
  assert.deepEqual(await calls(), [id]);
  assert.match(await page.locator('#timing').textContent(), /Early player ready before gate/);
  t.diagnostic(await page.locator('#timing').textContent());
  await tilt(0);
  assert.equal(await frame.count(), 0);
  await tilt(179);
  await page.waitForFunction(() => requests.length === 2);
  assert.equal(new URL(await frame.getAttribute('src')).searchParams.get('start'), '18');
  await action.click();

  await page.evaluate(() => { window.delay = true; });
  await action.click();
  await action.click();
  await page.evaluate(() => players.at(-1).ready());
  assert.equal(await frame.count(), 0);
  assert.equal((await calls()).length, 2);

  await action.click();
  await tilt(179);
  assert.equal((await calls()).length, 2);
  await page.waitForFunction(() => requests.length === 3);
  await page.evaluate(() => players.at(-2).ready());
  assert.equal((await calls()).length, 3);
  assert.match(await page.locator('#diagnostics').textContent(), /Preparation incomplete/);
  await action.click();

  await action.click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    players.at(-1).ready();
  });
  assert.equal(await frame.count(), 0);
  assert.equal((await calls()).length, 3);
});
