// node tools/test_awake_own.js [online] — every Awakening shows only its own effects: for the player, for a friend who watches, and after swapping fruits in the test chest
// The list of awakenings is read from the game, so a new one is checked without touching this file (PEER_DIR or NODE_PATH for the two-player part)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((done) => { const s = http.createServer((q, r) => { const p = path.join(HERE, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
const wait = (ms) => new Promise((q) => setTimeout(q, ms));

// counts what every fruit's drawing hooks paint, by fruit
const spy = (page) => page.evaluate(() => {
  const ids = window.FRUITKIT.ids, N = window.__painted = {}; let who = null;
  for (const C of [CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].filter(Boolean)) for (const op of ['fillRect', 'strokeRect', 'fill', 'stroke', 'drawImage', 'fillText', 'strokeText']) { const was = C.prototype[op]; C.prototype[op] = function (...a) { if (who) N[who] = (N[who] || 0) + 1; return was.apply(this, a); }; }
  const as = (id, fn) => (...a) => { const before = who; who = id; try { return fn(...a); } finally { who = before; } };
  for (const id of ids) { const K = window.FRUITKIT.of({ fruit: id });
    for (const h of ['under', 'over', 'fine', 'world']) if (K[h]) K[h] = as(id, K[h]);
    if (K.things) { const things = K.things; K.things = as(id, (add, ...a) => things((y, fn, ...rest) => add(y, as(id, fn), ...rest), ...a)); } }
});
const awakenings = (page) => page.evaluate(() => window.FRUITKIT.ids.filter((id) => window.COMBAT.FRUITS[id].awake));
const painted = async (page) => { await page.evaluate(() => { for (const k in window.__painted) delete window.__painted[k]; }); await wait(700); return page.evaluate(() => ({ ...window.__painted })); };
const extra = (now, base) => Object.keys(now).filter((id) => now[id] > (base[id] || 0) * 1.5 + 5);
const eat = (page, id) => page.evaluate((id) => { const g = window.__game, q = g.player; q.fruit = null; q.awake = 0; g.eatFruit(id); q.tf.max = true; }, id);
const awake = (page, t) => page.evaluate((t) => { window.__game.player.awake = t; }, t);
const quiet = (page) => page.evaluate(() => { window.GAME.DEV.clear(); });

async function main() {
  const S = await serve(), browser = await chromium.launch(), online = process.argv[2] === 'online';
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9151, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9151, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const H = await open(), P = H.page; await spy(P); await quiet(P);
  const all = await awakenings(P); console.log('awakenings: ' + all.join(' '));
  if (!online) {
    for (const id of all) {
      await eat(P, id); await quiet(P); await wait(600); const base = await painted(P);
      await awake(P, 15); await wait(500); const on = await painted(P);
      check(`${id}: awake, only its own effects show`, extra(on, base).every((k) => k === id), JSON.stringify({ base, on }));
      await awake(P, 0); await wait(1500);
    }
    // swapping fruits in the test chest while awake: the new fruit starts asleep
    for (let i = 0; i < all.length; i++) {
      const from = all[i], to = all[(i + 1) % all.length]; await eat(P, from); await awake(P, 15);
      await P.evaluate((id) => { window.GAME.openMenu('fruits'); const name = window.COMBAT.FRUITS[id].name; [...document.querySelectorAll('#mbody .mi')].find((b) => b.querySelector('b') && b.querySelector('b').textContent === name).click(); }, to); await wait(300);
      const q = await P.evaluate(() => ({ fruit: window.__game.player.fruit, awake: window.__game.player.awake || 0 }));
      check(`${from} awake, then ${to} from the test chest: starts asleep`, q.fruit === to && q.awake === 0, JSON.stringify(q));
    }
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await quiet(P);
    for (const id of all) {
      await eat(Q, id); await wait(1500); const base = await painted(P);
      await awake(Q, 15); await wait(1200); const on = await painted(P);
      check(`${id}: a friend watching sees only its own effects`, extra(on, base).every((k) => k === id), JSON.stringify({ base, on }));
      await awake(Q, 0); await wait(1500);
    }
    check('no errors for the friend', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
