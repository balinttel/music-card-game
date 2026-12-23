// Run after npm install --no-save --package-lock=false lighthouse@13.9.1
// Use an idle machine. Avoid running in parallel with the regression suite.
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer } from '../server/local.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const server = startServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const cli = process.env.LIGHTHOUSE_CLI || resolve('node_modules/lighthouse/cli/index.js');
const report = resolve('lighthouse-reports');
mkdirSync(report, { recursive: true });
const routes = process.argv.length > 2 ? process.argv.slice(2) :
  ['index', 'manage', 'youtube', 'deck', 'print', 'scan', 'scan-image', 'room', 'join', 'soundcheck'];
try {
  for (const device of ['mobile', 'desktop']) {
    for (const page of routes) {
      if (!/^[a-z-]+$/.test(page)) throw new Error('Use an app page name without .html');
      const file = resolve(report, device + '-' + page + '.json');
      const child = spawn(process.execPath, [
        cli, origin + '/' + page + '.html', '--quiet', '--output=json', '--output-path=' + file,
        '--chrome-flags=' + (process.env.LIGHTHOUSE_CHROME_FLAGS || '--headless'),
        ...(device === 'desktop' ? ['--preset=desktop'] : []),
      ], { stdio: 'inherit' });
      const [code] = await once(child, 'exit');
      if (code) throw new Error('Lighthouse failed for ' + page);
      const scores = Object.values(JSON.parse(readFileSync(file, 'utf8')).categories);
      console.log(device, page, ...scores.map(category => category.id + '=' + category.score * 100));
      if (scores.some(category => category.score !== 1)) process.exitCode = 1;
    }
  }
} finally {
  server.close();
}
