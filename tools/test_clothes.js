// node tools/test_clothes.js — every piece in the clothing chest, in a headless browser: it goes on and off, and a friend online sees it.
// Needs Node, Playwright with Chromium and the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const wait = (ms) => new Promise((q) => setTimeout(q, ms));
(async () => {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9124, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve();
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9124, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url);
    await page.waitForFunction(() => !!window.__game && document.fonts.status === 'loaded', null, { timeout: 60000 }); return { page, errors }; };
  const H = await open(), J = await open();
  const press = (p, label) => p.evaluate((l) => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes(l)).click(); }, label);
  await press(H.page, 'Open a new room'); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await J.page.keyboard.press('Escape'); await wait(1500);
  const list = await J.page.evaluate(() => Object.values(ITEMS.DB).filter((d) => d.wardrobe).map((d) => ({ id: d.id, name: d.name })));
  // the chest: pick a piece, it is on, the friend's machine has it too; pick it again, it is off
  const pick = (name) => J.page.evaluate((n) => { window.__game.openMenu('clothingchest'); [...document.querySelectorAll('.mi')].find((b) => b.querySelector('b') && b.querySelector('b').textContent === n).click(); }, name);
  const mine = () => J.page.evaluate(() => Object.values(window.GAME.inv.equip).map((u) => u && (window.GAME.inv.get(u) || {}).id).filter(Boolean));
  const theirs = () => H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return (q.put || (q.sprite && q.sprite.look.wear) || []).filter(Boolean); });
  const until = async (f) => { for (let i = 0; i < 40; i++) { if (await f()) return true; await wait(100); } return false; };
  const failed = [];
  for (const d of list) {
    await pick(d.name); const on = (await mine()).includes(d.id), seen = await until(async () => (await theirs()).includes(d.id));
    await pick(d.name); const off = !(await mine()).includes(d.id), gone = await until(async () => !(await theirs()).includes(d.id));
    if (!(on && seen && off && gone)) failed.push(`${d.id} on=${on} seen=${seen} off=${off} gone=${gone}`);
  }
  check(`${list.length} pieces go on and off, and the friend sees it`, !failed.length, failed.slice(0, 5).join(' | '));
  // the bodies that hang the hat on the back (Gear 4, Gear 5) draw every piece too
  const hung = await J.page.evaluate(() => { const g = document.createElement('canvas').getContext('2d'), out = []; for (const d of Object.values(ITEMS.DB).filter((q) => q.wardrobe && q.part === 'head')) for (const side of [0, 1]) try { WEARART.hatOnBack(g, { head: WEAR.LOOKS[d.id] }, 40, 40, { side, c: -1, near: 'o', z: 2 }); } catch (e) { out.push(d.id + ': ' + e.message); } return out; });
  check('every hat also hangs on the back of a form', !hung.length, hung.slice(0, 3).join(' | '));
  await J.page.evaluate(() => window.__game.closeMenu && window.__game.closeMenu());
  await pick('Straw Hat'); await pick('Puppet Master’s Shades'); await J.page.keyboard.press('Escape'); await wait(1500);
  if (process.env.SHOT) { await H.page.screenshot({ path: process.env.SHOT }); await pick('Straw Hat'); await pick('Straw Hat'); await J.page.screenshot({ path: process.env.SHOT.replace('.png', '-chest.png') }); }
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); process.exit(bad ? 1 : 0);
})();
