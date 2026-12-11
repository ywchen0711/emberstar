// walks every map with a flood fill using the game's own blocked() and reports what can't be reached
// from the start: exits, event zones, people and spots. usage: node tools/reach.mjs [map ...]
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const ROOT = 'C:/pixellab/emberstar';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-gl=angle'] });
const page = await browser.newPage(); await page.setViewport({ width: 1376, height: 768 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', (req) => { const u = new URL(req.url()); if (u.hostname !== 'local.test') return req.continue();
  const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return req.respond({ status: 404, body: '' });
  req.respond({ status: 200, body: fs.readFileSync(f), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' }[path.extname(f)] }); });
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto('http://local.test/index.html?map=town');
for (let i = 0; i < 60 && !(await page.evaluate(() => window.__scene === 'Field')); i++) await sl(500);
await sl(1000);
const maps = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => Object.keys(window.EMBER.MAPS));
for (const m of maps) {
  await page.evaluate((m) => { const g = window.__game; g.scene.stop('Field'); g.scene.start('Field', { map: m }); }, m);
  await sl(1500);
  const r = await page.evaluate(() => {
    const s = window.__game.scene.getScene('Field');
    const S = 6, W = 1536;
    const start = s.lead.spr; const sx = Math.round(start.x / S), sy = Math.round(start.y / S);
    const seen = new Uint8Array((W / S + 1) ** 2), N = W / S + 1;
    const ok = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !s.blocked(i * S, j * S);
    const q = [[sx, sy]]; let startBlocked = !ok(sx, sy); seen[sy * N + sx] = 1;
    // the game moves x and y separately, so axis steps are what a player can do
    while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N || seen[b * N + a]) continue; if (ok(a, b)) { seen[b * N + a] = 1; q.push([a, b]); } } }
    const pts = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (seen[j * N + i]) pts.push([i * S, j * S]);
    const touches = (rc) => pts.some(([x, y]) => rc.contains(x, y) || Phaser.Geom.Intersects.RectangleToRectangle(new Phaser.Geom.Rectangle(x - 16, y - 10, 32, 14), rc));
    const near = (t, d) => pts.some(([x, y]) => Math.hypot(x - t.x, y - t.y) < d);
    const bad = [];
    for (const e of s.exits) if (!touches(e.r)) bad.push(`exit→${e.to}`);
    for (const z of s.zones) if (!touches(z.r)) bad.push(`zone ${z.id || z.key || JSON.stringify(z.rect)}`);
    for (const t of s.things()) if (!near(t, 120)) bad.push(`${t.key} @${Math.round(t.x)},${Math.round(t.y)}`);
    return { startBlocked, area: pts.length, bad, start: [Math.round(start.x), Math.round(start.y)] };
  });
  console.log(m, JSON.stringify(r));
}
console.log('errors', errs);
await browser.close();
