// node tools/test_guest_dash.js — two browsers in one room: a guest's dash that ends on an enemy stays where it ends (it used to slide on).
// Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });

(async () => {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9141, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9141, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await require('./fixtures/test-weapons.js')(page); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  const home = await J.page.evaluate(() => { const p = window.__game.player; p.fruit = null; return [p.x - 40, p.y + 110]; });
  // the guest at home, a captain of the host's in front of them
  const set = async (dx) => {
    await H.page.evaluate(() => window.GAME.DEV.clear()); await wait(300);
    await J.page.evaluate((h) => { const p = window.__game.player; window.GAME.DEV.put(p, h[0], h[1]); p.hp = p.maxHp; p.st = p.maxSt; p.face = 0; p.lock = null; p.wcd = {}; p.state = 'move'; p.move = null; }, home); await wait(600);
    await H.page.evaluate(([d, h]) => { const e = window.GAME.DEV.spawn('brute', h[0] + d, h[1]); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }, [dx, home]); await wait(900);
  };
  const where = () => J.page.evaluate(() => [window.__game.player.x, window.__game.player.y, window.__game.player.state]);
  // weapons whose dash ends on the enemy, and how far the move itself carries
  for (const [w, key, dx, far] of [['shusui', 'KeyF', 80, 90], ['hassaikai', 'KeyF', 90, 160], ['ace', 'KeyF', 80, null], ['gryphon', 'KeyF', 80, null], ['soulsolid', 'KeyY', 80, null]]) {
    await J.page.evaluate((id) => { const u = window.GAME.inv.add(id, 1); window.GAME.equipSlot('main', typeof u === 'object' ? u.uid : u); }, w); await wait(700); await set(dx);
    await J.page.keyboard.down(key); await wait(90); await J.page.keyboard.up(key); await wait(300);
    for (let i = 0; i < 60 && (await where())[2] === 'attack'; i++) await wait(100);
    const a = await where(); await wait(2000); const b = await where(), slid = Math.hypot(b[0] - a[0], b[1] - a[1]), went = b[0] - home[0];
    check(`${w}: the guest stays where the move ends (slid ${slid.toFixed(0)}, carried ${went.toFixed(0)})`, slid < 8 && (far == null || Math.abs(went - far) < 20), JSON.stringify([a, b]));
  }
  // and a guest still cannot walk into the middle of an enemy
  await set(60);
  await J.page.evaluate(() => { window.__near = []; window.__ti = setInterval(() => { const p = window.__game.player, e = window.__game.enemies[0]; window.__near.push([Math.hypot(p.x - e.x, p.y - e.y) - (p.r + e.r - 2), p.x, p.y, e.x, e.y]); }, 50); });
  await J.page.keyboard.down('KeyD'); await wait(1500); await J.page.keyboard.up('KeyD'); await wait(500);
  const n = await J.page.evaluate(() => { clearInterval(window.__ti); return window.__near; }), deep = Math.min(...n.map((r) => r[0]));
  if (process.env.V) console.log(n.map((r) => r.map(Math.round).join(' ')).join('\n'));
  check(`walking into an enemy, the guest is held out of it (deepest ${deep.toFixed(1)})`, deep > -3);
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
