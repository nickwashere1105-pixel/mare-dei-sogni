// node tools/test_doku_awake.js — the Venom Awakening. PEER_DIR=/path/with/node_modules node tools/test_doku_awake.js online — with two players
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
  const online = process.argv[2] === 'online', S = await serve(), browser = await chromium.launch();
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9147, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9147, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; window.__said = 0; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 2) window.__said++; return start.apply(this, a); }; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const eat = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('doku'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  const state = () => P.evaluate(() => window.__E.map((e) => ({ lost: 1e6 - e.hp, x: e.x, y: e.y, poisoned: !!(e.marks && e.marks.doku_venom) })));
  const clip = (page) => page.evaluate(() => window.__game.player.move && window.__game.player.move.clip);
  const wide = (page) => page.evaluate(() => document.getElementById('game').width);
  const n = (count) => (page) => page.waitForFunction((c) => window.__game.enemies.filter((e) => e.alive).length === c, count, { timeout: 10000 });
  if (!online) {
    await level(P, 100);
    await eat(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Venom mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still Hydra', a.z === 'cast:doku_hydra', JSON.stringify(a)); await wait(2000);
    await eat(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a));
    { const at = await calm(P); await foes([[140, 0], [210, -45], [-230, 0]], at); await wait(400);
      await press(P, 'KeyZ'); await wait(100); check('awake, Z is the venom meteor', (await clip(P)) === 'cast:doku_meteor', String(await clip(P)));
      a = await info(P); check('it has a cooldown', a.fcd > 8, JSON.stringify(a));
      await wait(1600); await snap(P, 'splash'); const first = await state(); check('it lands on those ahead and poisons them, never the one far behind', first[0].lost > 0 && first[1].lost > 0 && first[0].poisoned && !first[2].lost, JSON.stringify(first));
      await wait(2600); await snap(P, 'lake'); const then = await lost(); check('the lake keeps eating them', then[0] > first[0].lost && then[2] === 0, JSON.stringify([first, then])); await wait(1800); }
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[100, 0], [300, 40], [-120, 0], [120, 230]], at); await wait(400);
      await press(P, 'KeyX'); await wait(100); check('awake, X is the venom tidal wave', (await clip(P)) === 'cast:doku_wave', String(await clip(P)));
      await wait(1900); await snap(P, 'wave'); const end = await state(); check('the wave runs over everyone ahead, not behind or far to the side', end[0].lost > 0 && end[1].lost > 0 && end[0].poisoned && !end[2].lost && !end[3].lost, JSON.stringify(end)); await wait(3500); }
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[140, 0], [520, 60], [-90, 0]], at); await wait(400);
      await press(P, 'KeyC'); await wait(100); check('awake, C is the giant', (await clip(P)) === 'cast:doku_toge', String(await clip(P)));
      await wait(2200); await snap(P, 'giant'); const first = await lost(); check('the camera draws back over the whole island', (await wide(P)) > 1400);
      check('its flood bites everyone on the island, near and far, behind too', first.every((v) => v > 0), JSON.stringify(first));
      await wait(3300); await snap(P, 'slams'); const end = await lost(); check('its blows hurt them much more', end.every((v, i) => v > first[i] * 2), JSON.stringify([first, end]));
      await wait(3000); check('and the camera comes back', (await wide(P)) === 640); }
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is Hydra again', (await info(P)).z === 'cast:doku_hydra');
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await eat(Q, true); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 15, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[0]));
    check('the host sees them awake', seen[0] === 1, JSON.stringify(seen));
    const turn = async (key, at, spot) => { await Q.evaluate(() => { window.__game.player.awake = 18; }); const from = await calm(Q); await wait(400); await foes(at, from); await n(at.length)(Q); await wait(600); await press(Q, key); };
    await turn('KeyZ', [[140, 0]]); await wait(1700); await snap(P, 'host-splash'); let first = await state(); check('a guest’s venom meteor hurts and poisons the host’s enemy', first[0].lost > 0 && first[0].poisoned, JSON.stringify(first)); await wait(2400); let then = await lost(); check('and the guest’s lake keeps eating it', then[0] > first[0].lost, JSON.stringify([first, then])); await wait(2000);
    await turn('KeyX', [[220, 0]]); await wait(1900); await snap(P, 'host-wave'); first = await state(); check('a guest’s wave runs over the host’s enemy', first[0].lost > 0 && first[0].poisoned, JSON.stringify(first)); await wait(3500);
    await turn('KeyC', [[400, 40]]); await wait(2000); await snap(P, 'host-giant'); first = await lost(); const w = await P.evaluate(() => document.getElementById('game').width); await wait(3500); await snap(P, 'host-slams'); then = await lost(); check('a guest’s giant hurts the host’s far enemy, flood then blows, and the host’s view draws back', first[0] > 0 && then[0] > first[0] * 2 && w > 1400, JSON.stringify([first, then, w])); await wait(3500);
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[0]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
