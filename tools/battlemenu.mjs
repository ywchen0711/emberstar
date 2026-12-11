// screenshots the battle menus in a late-game fight: everyone burning two metals,
// so alloy, links and the family combo all show. usage: node tools/battlemenu.mjs <outdir>
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const ROOT = 'C:/pixellab/emberstar';
const out = process.argv[2];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-gl=angle', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 1376, height: 768 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.setRequestInterception(true);
page.on('request', (req) => { const u = new URL(req.url()); if (u.hostname !== 'local.test') return req.continue();
  const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return req.respond({ status: 404, body: '' });
  req.respond({ status: 200, body: fs.readFileSync(f), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' }[path.extname(f)] }); });
await page.goto('http://local.test/index.html?map=crater');
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60 && !(await page.evaluate(() => window.__scene === 'Field')); i++) await sl(500);
await sl(1500);
await page.evaluate(() => {
  const E = window.EMBER, P = E.party();
  E.ch = 5; E.flags.emberchild = true; E.tipShown = true;
  E.inv = { herb: 3, bigherb: 2, tea: 2, candy: 1 };
  const all = ['emberiron', 'thundercobalt', 'mossgold', 'moonbismuth', 'starsilver', 'frostnickel', 'rustcopper', 'nighttin'];
  for (const k of Object.keys(P)) { const f = P[k]; f.lv = 30; for (const m of all) if (!f.metals.includes(m)) f.metals.push(m); for (const m of f.metals) f.pouch[m] = 3; }
  const G = E.Game.prototype, orig = G.heroTurn;
  const two = { jeff: ['emberiron', 'thundercobalt'], erin: ['mossgold', 'moonbismuth'], josh: ['starsilver', 'frostnickel'], jasper: ['rustcopper', 'nighttin'] };
  G.heroTurn = function (u) { for (const h of this.heroes) if (!h.burns.length) h.burns = two[h.key].map((m) => ({ metal: m, turns: 3 })); this.refreshHud(); return orig.call(this, u); };
  const g = window.__game || Phaser.GAMES?.[0] || document.querySelector('canvas') && window.game;
});
const ok = await page.evaluate(() => {
  const game = window.__game;
  if (!game) return 'nogame';
  game.scene.sleep('Field');
  game.scene.run('Game', { battle: { enemies: ['vahl'], bg: 'tower', music: 'vahl' }, from: 'Field' });
  return 'ok';
});
console.log('start', ok);
const menu = () => page.evaluate(() => window.__menu);
for (let i = 0; i < 80 && !(await menu()); i++) { await page.keyboard.press('Enter'); await sl(400); }
await sl(500); await page.screenshot({ path: out + '/b1.png' });
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await sl(250); } };
await key('ArrowDown'); await key('Enter'); await sl(300); await page.screenshot({ path: out + '/b2.png' });   // skills
await key('KeyX'); await key('ArrowDown', 2); await key('Enter'); await sl(300); await page.screenshot({ path: out + '/b3.png' }); // swallow
await key('KeyX');
await key('ArrowUp', 2); await key('Enter'); await sl(300); await page.screenshot({ path: out + '/b4.png' }); // items (from bottom)
console.log('errors', errs);
await browser.close();
