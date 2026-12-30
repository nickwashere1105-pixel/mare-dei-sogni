// node tools/test_zushi_awake.js — the Gravity Awakening. PEER_DIR=/path/with/node_modules node tools/test_zushi_awake.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9143, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9143, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; window.__said = 0; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 2) window.__said++; return start.apply(this, a); }; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const eat = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('zushi'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  const state = () => P.evaluate(() => window.__E.map((e) => ({ lost: 1e6 - e.hp, x: e.x, y: e.y, sunk: !!(e.marks && e.marks.zs_sink) })));
  // how far each one is from the heart of the pit, 140 px ahead of the pirate
  const far = (s, from) => s.map((e) => Math.round(Math.hypot(e.x - from[0] - 140, e.y - from[1])));
  if (!online) {
    await level(P, 100);
    await eat(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Gravity mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still the Gravity Blade', a.z === 'cast:zs_z', JSON.stringify(a)); await wait(1500);
    await eat(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a));
    const from = await calm(P); await foes([[250, 0], [140, 80], [60, -30], [-90, 0]], from); await wait(400); const before = far(await state(), from);
    await press(P, 'KeyZ'); await wait(200); a = await info(P); check('awake, Z is Naraku, the caving ground', a.z === 'cast:zs_w', JSON.stringify(a));
    await wait(700); await snap(P, 'open'); await wait(600); await snap(P, 'pulling'); const mid = await state(); const after = far(mid, from);
    check('everyone near the pit is dragged toward its heart, from every side', after.slice(0, 3).every((d, i) => d < before[i] - 25), JSON.stringify([before, after]));
    check('and held while it has them', mid.slice(0, 3).every((e) => e.sunk), JSON.stringify(mid));
    await wait(1400); await snap(P, 'slam'); const end = await state();
    check('the weight hurts those at the bottom, never the one behind', end.slice(0, 3).every((e) => e.lost > 0) && end[3].lost === 0, JSON.stringify(end));
    check('it has a cooldown', (await info(P)).fcd > 8, JSON.stringify(await info(P)));
    await wait(1500); await snap(P, 'gone');
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[140, 0], [210, -45], [-90, 0]], at); await wait(400);
      await press(P, 'KeyX'); await wait(100); const x = await P.evaluate(() => window.__game.player.move && window.__game.player.move.clip); check('awake, X is Tenchi Gyakuten, the falling sky', x === 'cast:zs_s', String(x));
      await wait(1000); await snap(P, 'sky'); const up = await P.evaluate(() => window.__E.map((e) => ({ lift: (window.FRUITKIT.shapeOf(e, performance.now()) || {}).lift || 0, lost: 1e6 - e.hp })));
      check('those it catches are high in the air and already hurt, never the one behind', up[0].lift > 40 && up[1].lift > 40 && up[0].lost > 0 && up[1].lost > 0 && !up[2].lift && !up[2].lost, JSON.stringify(up));
      await wait(1600); await snap(P, 'crash'); const down = await lost(); check('then they crash back down and are hurt again, harder', down[0] > up[0].lost * 2 && down[1] > up[1].lost * 2 && down[2] === 0, JSON.stringify([up, down]));
      await wait(1200); }
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[140, 0], [520, 60], [-420, -40]], at); await wait(400);
      await press(P, 'KeyC'); await wait(100); const c = await P.evaluate(() => window.__game.player.move && window.__game.player.move.clip); check('awake, C is Hoshi Otoshi, the falling star', c === 'cast:zs_v', String(c));
      await wait(1600); await snap(P, 'star'); const held = await P.evaluate(() => ({ w: document.getElementById('game').width, lost: window.__E.map((e) => 1e6 - e.hp), held: window.__E.map((e) => !!(e.marks && e.marks.zs_star)) }));
      check('the camera draws back over the whole island', held.w > 1400, JSON.stringify(held));
      check('everyone on the island is pressed down and already hurt, near and far', held.held.every(Boolean) && held.lost.every((n) => n > 0), JSON.stringify(held));
      await wait(1800); await snap(P, 'landed'); const end = await lost(); check('the star lands and hurts them all again, harder', end.every((n, i) => n > held.lost[i] * 2), JSON.stringify([held.lost, end]));
      await wait(4200); check('and the camera comes back', (await P.evaluate(() => document.getElementById('game').width)) === 640); }
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is the Gravity Blade again', (await info(P)).z === 'cast:zs_z');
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
    const from = await calm(Q); await wait(500); await foes([[250, 0], [140, 80]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600); const before = far(await state(), from);
    await press(Q, 'KeyZ'); await wait(1100); await snap(P, 'host-sees'); const after = far(await state(), from);
    check('a guest’s pit drags the host’s enemies to it', after.every((d, i) => d < before[i] - 20), JSON.stringify([before, after]));
    await wait(1700); const end = await state(); check('and hurts them', end.every((e) => e.lost > 0), JSON.stringify(end));
    { await Q.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(Q); await wait(400); await foes([[140, 0]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600); await press(Q, 'KeyX'); await wait(1100); await snap(P, 'host-sky'); const first = await lost(); await wait(1500); const then = await lost(); check('a guest’s falling sky takes the host’s enemy up, then drops it', first[0] > 0 && then[0] > first[0] * 2, JSON.stringify([first, then])); }
    { await Q.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(Q); await wait(400); await foes([[400, 40]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600); await press(Q, 'KeyC'); await wait(1700); await snap(P, 'host-star'); const first = await lost(); const w = await P.evaluate(() => document.getElementById('game').width); await wait(2000); const then = await lost(); check('a guest’s star hurts the host’s far enemy, twice, and the host’s view draws back', first[0] > 0 && then[0] > first[0] * 2 && w > 1400, JSON.stringify([first, then, w])); await wait(4000); }
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[0]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
