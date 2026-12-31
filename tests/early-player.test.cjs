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
        if (!window.deferReady && (!window.delay || new URL(this.url).pathname !== '/embed/')) setTimeout(this.ready, 150);
      }
      getCurrentTime() { return 18.6; }
      loadVideoById(id, position) {
        this.position = position;
        requests.push(id);
        this.events.onStateChange({ data: 1 });
      }
      playVideo() { this.loadVideoById(new URL(this.url).pathname.split('/').pop()); }
      destroy() { this.destroyed = true; }
    }
  };
  window.onYouTubeIframeAPIReady();
}

async function playerPage(t) {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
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
  return page;
}

test('regular YouTube rounds have no diagnostics and reveal a square answer card', async t => {
  const page = await playerPage(t);
  await page.goto('https://myster.test/youtube.html');
  await page.getByText('Song 1 of 3').waitFor();
  assert.equal(await page.locator('#debug-panel, #diagnostics, #timing').count(), 0);
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.waitForFunction(() => window.players?.length === 1);
  const tilt = beta => page.evaluate(beta => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma: 0 }));
  }, beta);
  await tilt(179);
  await page.getByText('Playing', { exact: true }).waitFor();
  await tilt(0);
  await page.getByRole('button', { name: 'End round' }).click();
  await page.getByRole('button', { name: 'Reveal song' }).click();
  const card = page.locator('#song-answer');
  const { sampleCards } = await import('../assets/cards.mjs');
  const id = await page.evaluate(() => requests[0]);
  assert.equal(await card.locator('#song-title').textContent(), sampleCards.find(track => track.youtubeId === id).title);
  const box = await card.boundingBox();
  assert.equal(box.width, box.height);
  assert.equal(await page.locator('.stage').isVisible(), false);
  await page.getByRole('button', { name: 'Next song' }).click();
  await page.getByText('Song 2 of 3').waitFor();
  assert.equal(await card.isVisible(), false);
  await page.evaluate(() => localStorage.setItem('myster.shared.deck', JSON.stringify([
    { title: 'Example', artist: 'Artist', year: 1987, spotifyUrl: 'https://open.spotify.com/track/4PTG3Z6ehGkBFwjybzWkR8' }
  ])));
  await page.reload();
  await page.getByText('No YouTube songs').waitFor();
  assert.equal(await page.getByRole('link', { name: 'Open deck library' }).getAttribute('href'), 'manage.html');
  assert.equal(await page.locator('#action').isVisible(), false);
});

test('early player prepares without selecting a video, then prepares a fresh player for bookmark resume', async t => {
  const page = await playerPage(t);
  const tilt = beta => page.evaluate(beta => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma: 0 }));
  }, beta);
  const calls = () => page.evaluate(() => requests);
  const action = page.locator('#action');
  const frame = page.locator('#screen iframe');
  const id = 'dQw4w9WgXcQ';
  await page.goto('https://myster.test/youtube.html?video=' + id + '&arm=1&diagnostics=1');
  await page.waitForFunction(() => document.querySelector('#diagnostics').textContent.includes('Empty player ready'));
  assert.equal(new URL(await frame.getAttribute('src')).pathname, '/embed/');
  assert.equal(await page.locator('#cover').isVisible(), false);
  assert.ok(await page.getByText('Playback diagnostics').isVisible());
  const stage = await page.locator('.stage').boundingBox();
  assert.equal(stage.width, stage.height);
  const box = await frame.boundingBox();
  assert.ok((await page.locator('#title').boundingBox()).y >= box.y + box.height);
  await tilt(0);
  await page.getByText('Waiting for the flip', { exact: true }).waitFor();
  assert.equal(await page.locator('#count').count(), 0);
  assert.deepEqual(await calls(), []);
  await tilt(179);
  await tilt(179);
  assert.deepEqual(await calls(), [id]);
  assert.match(await page.locator('#timing').textContent(), /Early player ready before gate/);
  t.diagnostic(await page.locator('#timing').textContent());
  await tilt(0);
  assert.ok(await page.evaluate(() => players[0].destroyed));
  const empty = new URL(await frame.getAttribute('src'));
  assert.equal(empty.pathname, '/embed/');
  assert.equal(empty.searchParams.has('start'), false);
  await page.waitForFunction(() => document.querySelector('#diagnostics').textContent.split('Empty player ready').length === 3);
  assert.deepEqual(await calls(), [id]);
  await tilt(179);
  await tilt(179);
  assert.deepEqual(await calls(), [id, id]);
  assert.equal(await page.evaluate(() => players.at(-1).position), 18);
  assert.match(await page.locator('#timing').textContent(), /Resume.*Early player/s);
  await page.evaluate(() => { window.delay = true; });
  await tilt(0);
  await tilt(179);
  await page.waitForFunction(() => requests.length === 3);
  assert.equal(new URL(await frame.getAttribute('src')).searchParams.get('start'), '18');
  await tilt(0);
  await action.click();
  assert.equal(await frame.count(), 0);

  await action.click();
  await action.click();
  await page.evaluate(() => players.at(-1).ready());
  assert.equal(await frame.count(), 0);
  assert.equal((await calls()).length, 3);

  await page.evaluate(() => { window.deferReady = true; });
  await action.click();
  await tilt(179);
  assert.equal((await calls()).length, 3);
  await frame.scrollIntoViewIfNeeded();
  await page.waitForFunction(id => new URL(players.at(-1).url).pathname === '/embed/' + id, id);
  await page.evaluate(() => players.at(-1).ready());
  await page.waitForFunction(() => requests.length === 4);
  await page.evaluate(() => players.at(-2).ready());
  assert.equal((await calls()).length, 4);
  assert.match(await page.locator('#diagnostics').textContent(), /Preparation incomplete/);
  await action.click();

  await action.click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    players.at(-1).ready();
  });
  assert.equal(await frame.count(), 0);
  assert.equal((await calls()).length, 4);
});
