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

test('image and camera scans route to the selected video while unmapped codes get a message', async t => {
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
  await page.route('https://www.youtube.com/**', route => route.fulfill({ body: '' }));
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

  await page.goto(base + '/scan.html');
  await upload('https://api.qrsong.io/qr2/19005/1771');
  await page.getByRole('status').getByText(/No YouTube video is linked/).waitFor();
  assert.equal(new URL(page.url()).pathname, '/scan.html');
  await upload('https://youtu.be/QH2-TGUlwu4');
  await page.waitForURL('**/youtube.html?video=QH2-TGUlwu4');
  await page.getByRole('button', { name: 'Play in 3 seconds' }).waitFor();
  assert.equal(await page.locator('#screen iframe').count(), 0);
  await page.getByRole('button', { name: 'Play in 3 seconds' }).click();
  await page.getByRole('heading', { name: 'Waiting for the flip' }).waitFor();
  assert.equal(await page.locator('#screen iframe').count(), 0);
  await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 })));
  await page.locator('iframe[src*="/embed/QH2-TGUlwu4"]').waitFor();

  await page.goto(base + '/scan.html');
  await page.evaluate(imageData => {
    navigator.mediaDevices.getUserMedia = async () => {
      const image = new Image();
      image.src = imageData;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const draw = () => canvas.getContext('2d').drawImage(image, 0, 0);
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
  await page.getByRole('button', { name: 'Start camera' }).click();
  await page.waitForURL('**/youtube.html?video=dQw4w9WgXcQ');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('test.camera.stopped')), 'yes');
});
