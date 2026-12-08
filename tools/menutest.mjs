import { createRequire } from 'module';
import fs from 'fs'; import path from 'path';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const ROOT = 'C:/pixellab/emberstar';
const out = process.argv[2];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-gl=angle'] });
const page = await browser.newPage(); await page.setViewport({ width: 1376, height: 768 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.setRequestInterception(true);
page.on('request', (req) => { const u = new URL(req.url()); if (u.hostname !== 'local.test') return req.continue();
  const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return req.respond({ status: 404, body: '' });
  req.respond({ status: 200, body: fs.readFileSync(f), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' }[path.extname(f)] }); });
await page.goto('http://local.test/index.html?step=1');
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
await sl(3000);
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await sl(300); } };
const menu = () => page.evaluate(() => window.__menu);
for (let i = 0; i < 80 && !(await menu()); i++) { await page.keyboard.press('Enter'); await sl(400); }
await sl(400); await page.screenshot({ path: out + '/m1.png' });
await key('ArrowDown', 2); await key('Enter'); await sl(300); await page.screenshot({ path: out + '/m2.png' });  // swallow menu
await key('Enter'); await sl(3500); await page.screenshot({ path: out + '/m3.png' });                            // burned
await key('ArrowDown'); await key('Enter'); await sl(300); await page.screenshot({ path: out + '/m4.png' });      // skill menu
console.log('errors', errs);
await browser.close();
