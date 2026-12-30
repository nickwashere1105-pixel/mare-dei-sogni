// node tools/test_mochi_awake.js — the Mochi Awakening. PEER_DIR=/path/with/node_modules node tools/test_mochi_awake.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9145, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9145, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const mochi = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('mochi'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  const held = () => P.evaluate(() => window.__E.map((e) => !!(e.marks && e.marks.mochiwrap)));
  if (!online) {
    await level(P, 100);
    await mochi(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Mochi mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still Yaki Mochi', a.z === 'cast:mochiyaki', JSON.stringify(a)); await wait(1500);
    await mochi(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a)); await snap(P, 'awake');
    const from = await calm(P); await foes([[90, 0], [190, 30], [-90, 0], [130, -150]], from); await wait(400);
    await press(P, 'KeyZ'); await wait(100); a = await info(P); check('awake, Z is Nagare Mochi', a.z === 'cast:mochinagare', JSON.stringify(a)); await wait(1200); await snap(P, 'wound');
    let h = await held(), l = await lost(); check('it winds up and holds those it reaches, never the one behind or far to the side', h[0] && h[1] && !h[2] && !h[3], JSON.stringify(h));
    check('winding them up hurts', l[0] > 0 && l[1] > 0 && !l[2] && !l[3], JSON.stringify(l));
    await wait(2200); await snap(P, 'squeezed'); const l2 = await lost(); check('then it squeezes', l2[0] > l[0] * 2 && l2[1] > l[1] * 2, JSON.stringify([l, l2]));
    await wait(900); check('nobody stays wound', (await held()).every((v) => !v), JSON.stringify(await held()));
    check('it has a cooldown', (await info(P)).fcd > 5, JSON.stringify(await info(P)));
    const f2 = await calm(P); await P.evaluate(([x, y]) => { window.GAME.DEV.clear(); window.GAME.DEV.spawn('admiral', x + 100, y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; window.__E = [e]; }, f2); await wait(400);
    await press(P, 'KeyZ'); await wait(1200); check('a boss is never held', !(await held())[0]); await wait(2500);
    const f3 = await calm(P); await foes([[130, 0], [160, 30], [-90, 0], [130, -220]], f3); await wait(400);
    await press(P, 'KeyX'); await wait(100); a = await info(P); check('awake, X is Mochi Ginchaku', a.z === 'cast:mochiginchaku', JSON.stringify(a)); await wait(1300); await snap(P, 'ring');
    const r1 = await lost(); check('the rain of fists hurts those in the ring only', r1[0] > 0 && r1[1] > 0 && !r1[2] && !r1[3], JSON.stringify(r1));
    await wait(1600); const r2 = await lost(); check('then all five hit at once', r2[0] > r1[0] * 1.5, JSON.stringify([r1, r2]));
    check('and throw them down', await P.evaluate(() => !!(window.__E[0].marks && window.__E[0].marks.mochidown))); await wait(1200);
    const f5 = await calm(P); await foes([[130, 0], [380, -150], [-320, 120]], f5); await P.evaluate(() => { window.__game.player.awake = 19; }); await wait(400);
    const wide = () => P.evaluate(() => (document.querySelector('#game') || document.querySelector('canvas')).width), near = await wide();
    await press(P, 'KeyC'); await wait(100); a = await info(P); check('awake, C is Island Burial', a.z === 'cast:mochiburial', JSON.stringify(a)); await wait(2200); await snap(P, 'burial');
    check('the camera pulls back over the island', (await wide()) > near * 2, JSON.stringify([near, await wide()]));
    const buried = () => P.evaluate(() => window.__E.map((e) => !!(e.marks && e.marks.mochiburied))), b1 = await buried(), c1 = await lost();
    check('it buries and hurts enemies all over the island', b1.every((v) => v) && c1.every((v) => v > 0), JSON.stringify([b1, c1]));
    await wait(5200); await snap(P, 'crushed'); const c2 = await lost(); check('then everything is crushed', c2.every((v, i) => v > c1[i] * 2), JSON.stringify([c1, c2]));
    await wait(2500); check('nobody stays buried and the camera comes back', (await buried()).every((v) => !v) && (await wide()) === near, JSON.stringify([await buried(), await wide()]));
    check('it has the long cooldown', (await P.evaluate(() => window.__game.player.fcd[2])) > 40);
    const f6 = await calm(P); await P.evaluate(([x, y]) => { window.GAME.DEV.clear(); window.GAME.DEV.spawn('admiral', x + 100, y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; window.__E = [e]; window.__game.player.awake = 19; }, f6); await wait(400);
    await press(P, 'KeyC'); await wait(2200); check('the burial never holds a boss', !(await buried())[0]); await wait(8000);
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is Yaki Mochi again', (await info(P)).z === 'cast:mochiyaki');
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await mochi(Q, true); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 15, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[2]));
    check('the host sees him awake', seen[0] === 1, JSON.stringify(seen));
    const from = await calm(Q); await wait(500); await foes([[100, 0], [220, 20]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyZ'); await wait(1300); await snap(P, 'host-sees'); await snap(Q, 'guest-sees');
    check('the host holds those a guest has wound up', (await held()).every((v) => v), JSON.stringify(await held()));
    check('the guest sees them wound', (await Q.evaluate(() => window.__game.enemies.filter((e) => e.marks && e.marks.mochiwrap).length)) === 2);
    await wait(2500); const l = await lost(); check('winding and squeezing both hurt', l[0] > 200 && l[1] > 200, JSON.stringify(l));
    const f4 = await calm(Q); await foes([[130, 0], [160, 30]], f4); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await calm(Q); await Q.evaluate(() => { window.__game.player.awake = 18; }); await wait(1500); const was = await lost(); await press(Q, 'KeyX'); await wait(1100); await snap(P, 'host-ring'); await wait(2000);
    const l3 = await lost(); check('a guest’s ring of fists hits the host’s enemies', l3[0] - was[0] > 200 && l3[1] - was[1] > 200, JSON.stringify([was, l3]));
    const f7 = await calm(Q); await foes([[130, 0], [340, -130]], f7); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await calm(Q); await Q.evaluate(() => { window.__game.player.awake = 19; }); await wait(1500); const was2 = await lost(); await press(Q, 'KeyC'); await wait(2200); await snap(P, 'host-burial'); await snap(Q, 'guest-burial');
    check('the host holds those a guest has buried', await P.evaluate(() => window.__E.every((e) => e.marks && e.marks.mochiburied)));
    await wait(6000); const l4 = await lost(); check('a guest’s island burial hits the host’s enemies', l4[0] - was2[0] > 400 && l4[1] - was2[1] > 400, JSON.stringify([was2, l4])); await wait(2500);
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[2]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
