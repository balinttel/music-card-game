const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('only recognized videos and unambiguous deck mappings resolve', async () => {
  const { resolveScan } = await import('../assets/scan-target.mjs');
  const track = '4cOdK2wGLETKBW3PvgPWqT';
  const card = { spotifyUrl: 'https://open.spotify.com/track/' + track, youtubeId: 'dQw4w9WgXcQ' };
  assert.equal(resolveScan('https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=abc', []).videoId, card.youtubeId);
  assert.equal(resolveScan('spotify:track:' + track, [card]).videoId, card.youtubeId);
  assert.match(resolveScan(card.spotifyUrl, []).message, /No YouTube video/);
  assert.match(resolveScan(card.spotifyUrl, [card, { ...card, youtubeId: 'abcdefghijk' }]).message, /more than one/);
  assert.equal(resolveScan('https://youtube.com.example.com/watch?v=dQw4w9WgXcQ', []).videoId, undefined);
});

test('image and camera scans stay in the scanner for successive cards', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 393, height: 851 } });
  page.setDefaultTimeout(8000);
  const base = 'https://myster.test';
  await page.route(base + '/**', route => {
    const file = new URL(route.request().url()).pathname;
    const type = /\.m?js$/.test(file) ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
  });
  await page.route('https://www.youtube.com/**', route => {
    if (new URL(route.request().url()).pathname !== '/iframe_api') return route.fulfill({ body: '' });
    return route.fulfill({ contentType: 'text/javascript', body: `
      window.YT = {
        PlayerState: { PLAYING: 1, ENDED: 0 },
        Player: class {
          constructor(frame, { events }) {
            window.testMedia = this;
            this.events = events;
            setTimeout(() => {
              events.onReady({ target: this });
              this.ready = true;
            }, 0);
          }
          loadVideoById(id) { window.testVideo = id; this.events.onStateChange({ data: 1 }); }
          end() { this.events.onStateChange({ data: 0 }); }
          destroy() {}
        }
      };
      window.onYouTubeIframeAPIReady();
    ` });
  });
  const { default: qrcode } = await import('../assets/vendor/qrcode.mjs');
  async function qrImage(payload) {
    const qr = qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    return qr.createDataURL(8);
  }
  async function upload(payload) {
    const data = await qrImage(payload);
    await page.locator('#scan-file').setInputFiles({
      name: 'card.gif', mimeType: 'image/gif', buffer: Buffer.from(data.split(',')[1], 'base64'),
    });
  }

  await page.goto(base + '/scan-image.html');
  await upload('https://api.qrsong.io/qr2/19005/1771');
  await page.getByRole('status').getByText(/No YouTube video is linked/).waitFor();
  assert.equal(new URL(page.url()).pathname, '/scan-image.html');
  await page.getByRole('link', { name: 'Link this code to a song' }).click();
  await page.waitForURL('**/manage.html?qr=*');
  await page.getByLabel('YouTube video ID').fill('QH2-TGUlwu4');
  assert.equal(await page.getByLabel('Title', { exact: true }).inputValue(), 'Let It Be');
  await page.getByRole('button', { name: 'Save card' }).click();
  await page.getByText('Card saved.').waitFor();
  await page.goto(base + '/scan-image.html');
  await upload('https://api.qrsong.io/qr2/19005/1771');
  const player = page.frameLocator('#scan-playback iframe');
  await player.getByRole('button', { name: 'Cancel' }).waitFor();
  await player.getByRole('heading', { name: 'Waiting for the flip' }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/scan-image.html');
  const empty = new URL(await player.locator('#screen iframe').getAttribute('src'));
  assert.equal(empty.pathname, '/embed/');
  await page.waitForFunction(() => document.querySelector('#scan-playback iframe')?.contentWindow.testMedia?.ready);
  await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 })));
  await player.getByRole('heading', { name: 'Playing', exact: true }).waitFor();
  assert.equal(await player.locator('body').evaluate(body => body.ownerDocument.defaultView.testVideo), 'QH2-TGUlwu4');
  await player.locator('body').evaluate(body => body.ownerDocument.defaultView.testMedia.end());
  await page.locator('#scan-file').waitFor();
  await upload('https://youtu.be/dQw4w9WgXcQ');
  await player.getByRole('heading', { name: 'Waiting for the flip' }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/scan-image.html');

  await page.addInitScript(imageData => {
    if (!location.pathname.endsWith('/scan.html')) return;
    let hidden = false;
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    navigator.mediaDevices.getUserMedia = async () => {
      hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise(resolve => setTimeout(resolve, 50));
      hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      const image = new Image();
      image.src = imageData;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const unknown = new Image();
      unknown.src = window.unknownCode;
      await unknown.decode();
      window.secondImage = new Image();
      window.secondImage.src = window.secondCode;
      await window.secondImage.decode();
      const draw = () => {
        const source = window.showSecondCode ? window.secondImage : window.showValidCode ? image : unknown;
        canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
      };
      const stream = canvas.captureStream(15);
      const timer = setInterval(draw, 70);
      const [track] = stream.getTracks();
      const stop = track.stop.bind(track);
      track.stop = () => {
        clearInterval(timer);
        stop();
        sessionStorage.setItem('test.camera.stopped', 'yes');
      };
      draw();
      return stream;
    };
  }, await qrImage('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=test'));
  await page.addInitScript(data => { window.unknownCode = data; }, await qrImage('https://example.com/unknown'));
  await page.addInitScript(data => { window.secondCode = data; }, await qrImage('https://youtu.be/djV11Xbc914'));
  await page.goto(base + '/scan.html');
  await page.getByText(/Code read/).waitFor();
  assert.equal(await page.locator('.scanner button').count(), 0);
  await page.evaluate(() => { window.showValidCode = true; });
  await player.getByRole('button', { name: 'Cancel' }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/scan.html');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('test.camera.stopped')), 'yes');
  await player.getByRole('button', { name: 'Cancel' }).click();
  await page.getByText('Move the previous card away', { exact: false }).waitFor();
  await page.evaluate(() => { window.showSecondCode = true; });
  await player.getByRole('button', { name: 'Cancel' }).waitFor();
  const secondFrame = new URL(await page.locator('#scan-playback iframe').getAttribute('src'));
  assert.equal(secondFrame.searchParams.get('video'), 'djV11Xbc914');
  assert.equal(new URL(page.url()).pathname, '/scan.html');
});

test('opening image upload stops the camera and leaves a picker', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const base = 'https://myster.test';
  await page.route(base + '/**', route => {
    const file = new URL(route.request().url()).pathname;
    const type = /\.m?js$/.test(file) ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const count = Number(sessionStorage.getItem('camera.requests') || 0);
      sessionStorage.setItem('camera.requests', String(count + 1));
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const stream = canvas.captureStream();
      const [track] = stream.getTracks();
      const stop = track.stop.bind(track);
      track.stop = () => {
        stop();
        sessionStorage.setItem('camera.stopped', 'yes');
      };
      return stream;
    };
  });
  await page.goto(base + '/scan.html');
  await page.getByText('Point the camera at the QR code.').waitFor();
  assert.equal(await page.locator('#scan-file').count(), 0);
  await page.getByRole('link', { name: 'Scan an image' }).click();
  await page.waitForURL('**/scan-image.html');
  await page.getByLabel('QR image').waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('camera.stopped')), 'yes');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('camera.requests')), '1');
});
