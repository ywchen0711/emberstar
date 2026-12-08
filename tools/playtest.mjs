// Headless playtest: node tools/playtest.mjs [query] [outdir] [seconds]
// Opens index.html?<query> in headless Chrome (files served from disk), logs errors and the chapter step,
// and saves a screenshot every few seconds.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const query = process.argv[2] || 'auto';
const out = process.argv[3] || 'shots';
const secs = +(process.argv[4] || 240);
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--window-size=1376,768', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle'] });
const page = await browser.newPage();
await page.setViewport({ width: 1376, height: 768 });
const errors = [];
page.on('console', (m) => { if (['error', 'warning', 'warn'].includes(m.type())) errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.setRequestInterception(true);
page.on('request', (req) => {
  const u = new URL(req.url());
  if (u.hostname !== 'local.test') return req.continue();
  const f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!fs.existsSync(f)) return req.respond({ status: 404, body: '' });
  req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
});
await page.goto(`http://local.test/index.html?${query}`);
const t0 = Date.now(); let n = 0, last = -1;
while ((Date.now() - t0) / 1000 < secs) {
  await new Promise((r) => setTimeout(r, 3000));
  const st = await page.evaluate(() => ({ step: (window.__scene||'') + ':' + (window.__map||''), ended: !!window.__ended }));
  if (st.step !== last) { console.log(`t=${((Date.now() - t0) / 1000).toFixed(0)}s step ${st.step}`); last = st.step; }
  await page.screenshot({ path: path.join(out, `s${String(n++).padStart(3, '0')}.png`) });
  if (st.ended) { console.log('ENDED'); break; }
}
console.log('errors:', [...new Set(errors)].slice(0, 40));
await browser.close();
