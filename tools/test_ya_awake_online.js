// PEER_DIR=/path/with/node_modules node tools/test_ya_awake_online.js — the Arrow Awakening with two players: what a guest does on the host, and what the host sees
// SHOTS=/some/dir also saves pictures of it
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((done) => { const s = http.createServer((q, r) => { const p = path.join(HERE, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
const wait = (ms) => new Promise((q) => setTimeout(q, ms));

async function main() {
  const S = await serve(), browser = await chromium.launch();
  { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9149, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9149, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const ya = (page) => page.evaluate(() => { const g = window.__game, q = g.player; q.fruit = null; g.eatFruit('ya'); q.tf.max = true; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; });
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, clip: q.move && q.move.clip }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await ya(Q); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 14, JSON.stringify(await info(Q)));
    const seen = () => P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[4]));
    check('the host sees them awake', (await seen())[0] === 1, JSON.stringify(await seen()));
    const from = await calm(Q); await wait(500); await foes([[62, 4], [-110, -40]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    const at = () => P.evaluate(() => window.__E.map((e) => [e.x, e.y]));
    await press(Q, 'KeyZ'); await wait(1200); const a = await at(), l = await lost(); check('a guest’s Arrow Network hits the host’s enemies', l[0] > 0 && l[1] > 0, JSON.stringify(l));
    await snap(P, 'host-sees-net'); await wait(800); const b = await at(); check('and carries them on the host', a.every((q, i) => Math.hypot(b[i][0] - q[0], b[i][1] - q[1]) > 20), JSON.stringify([a, b]));
    check('the host has the net to draw', await P.evaluate(() => [...window.__game.mates.values()].some((q) => q.fk && q.fk.length === 7)));
    await wait(5000); const c = await lost(), d = await at(); await wait(1200); const f = await at(); check('then it ends and lets them go', (await lost()).join() === c.join() && d.every((q, i) => Math.hypot(f[i][0] - q[0], f[i][1] - q[1]) < 8) && await P.evaluate(() => !window.__E.some((e) => e.marks && e.marks.ya_net)), JSON.stringify([c, await lost(), d, f]));
    await Q.evaluate(() => { window.__game.player.awake = 18; }); const here = await calm(Q); await wait(500); await foes([[70, 0], [160, 0]], here); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyX'); await wait(600); await snap(P, 'host-sees-limbs'); await wait(3500);
    const x = await lost(); check('a guest’s Giant Arrow Limbs hit the host’s enemies', x[0] > 0 && x[1] > 0, JSON.stringify(x));
    await Q.evaluate(() => { window.__game.player.awake = 18; }); const mid = await calm(Q); await wait(500); await foes([[90, 0], [420, -40]], mid); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyC'); await wait(2200); await snap(P, 'host-sees-sky'); check('the host has the sky of arrows to draw', await P.evaluate(() => [...window.__game.mates.values()].some((q) => q.fk && q.fk.length === 8 && q.fk[7] > 0)));
    await wait(5500); const y = await lost(); check('a guest’s Arrow Armageddon hits the host’s enemies, near and far', y[0] > 500 && y[1] > 500, JSON.stringify(y));
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    check('the host sees it end', !(await seen())[0], JSON.stringify(await seen()));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
