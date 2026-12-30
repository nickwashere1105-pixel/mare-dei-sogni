// node tools/test_jiki_awake.js — the Magnet (Jiki) Awakening. PEER_DIR=/path/with/node_modules node tools/test_jiki_awake.js online — with two players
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
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9147, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const mochi = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('jiki'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  const held = () => P.evaluate(() => window.__E.map((e) => !!(e.marks && e.marks.jikiball)));
  if (!online) {
    await level(P, 100);
    await mochi(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Magnet mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still Repel', a.z === 'cast:jikiz', JSON.stringify(a)); await wait(1500);
    await mochi(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a)); await snap(P, 'awake');
    const from = await calm(P); await foes([[130, 0], [150, 22], [-90, 0], [130, -150]], from); await wait(400);
    await press(P, 'KeyZ'); await wait(100); a = await info(P); check('awake, Z is Assign', a.z === 'cast:jikiassign', JSON.stringify(a)); await wait(1700); await snap(P, 'ball');
    let h = await held(), l = await lost(); check('the ball shuts on those close together only', h[0] && h[1] && !h[2] && !h[3], JSON.stringify(h));
    check('shutting it hurts them', l[0] > 0 && l[1] > 0 && !l[2] && !l[3], JSON.stringify(l));
    await wait(1600); await snap(P, 'crushed'); const l2 = await lost(); check('then it crushes', l2[0] > l[0] * 2 && l2[1] > l[1] * 2, JSON.stringify([l, l2]));
    await wait(1000); check('nobody stays caught', (await held()).every((v) => !v)); check('it has a cooldown', (await info(P)).fcd > 5);
    const f3 = await calm(P); await foes([[110, 0], [200, 24], [260, -10], [-90, 0], [150, -150]], f3); await wait(400);
    await press(P, 'KeyX'); await wait(100); a = await info(P); check('awake, X is Punk Corna Dio', a.z === 'cast:jikibull', JSON.stringify(a)); await wait(600); await snap(P, 'bull-built'); check('the bull hurts nobody while it builds', (await lost()).every((v) => !v)); await wait(1700); await snap(P, 'bull-charge');
    await wait(900); l = await lost(); check('the charge and burst hurt those in its way', l[0] > 0 && l[1] > 0 && l[2] > 0, JSON.stringify(l)); check('not those behind or to the side', !l[3] && !l[4], JSON.stringify(l)); check('X has a cooldown', (await P.evaluate(() => window.__game.player.fcd[1])) > 5);
    const f4 = await calm(P); await foes([[110, 0], [-500, 120], [520, -100], [1400, 0]], f4); await wait(400);
    await press(P, 'KeyC'); await wait(1300); a = await info(P); await wait(1200); h = await P.evaluate(() => window.__E.map((e) => !!(e.marks && e.marks.jikirotten))); check('Punk Rotten pins the whole island, not beyond it', h[0] && h[1] && h[2] && !h[3], JSON.stringify(h)); await snap(P, 'rotten-up');
    await wait(1700); l = await lost(); check('the fists hurt as they hammer', l[0] > 0 && l[1] > 0 && l[2] > 0 && !l[3], JSON.stringify(l)); await snap(P, 'rotten-fists');
    await wait(3500); const l4 = await lost(); check('the two together hit hardest', l4[0] > l[0] * 1.3 && l4[1] > l[1] * 1.3, JSON.stringify([l, l4])); await wait(1500); check('nobody stays pinned', !(await P.evaluate(() => window.__E.some((e) => e.marks && e.marks.jikirotten)))); check('it has a long cooldown', (await P.evaluate(() => window.__game.player.fcd[2])) > 40);
    await P.evaluate(() => { window.__game.player.awake = 18; });
    const f2 = await calm(P); await P.evaluate(([x, y]) => { window.GAME.DEV.clear(); window.GAME.DEV.spawn('admiral', x + 120, y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; window.__E = [e]; }, f2); await wait(400);
    await press(P, 'KeyZ'); await wait(1700); check('a boss is never held', !(await held())[0]); await wait(2500);
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is Repel again', (await info(P)).z === 'cast:jikiz');
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await mochi(Q, true); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 15, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[1]));
    check('the host sees him awake', seen[0] === 1, JSON.stringify(seen));
    const from = await calm(Q); await wait(500); await foes([[130, 0], [150, 22]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyZ'); await wait(1800); await snap(P, 'host-sees'); await snap(Q, 'guest-sees');
    check('the host holds those a guest has caught', (await held()).every((v) => v), JSON.stringify(await held()));
    await wait(2000); const l = await lost(); check('shutting and crushing both hurt', l[0] > 200 && l[1] > 200, JSON.stringify(l));
    await calm(Q); await wait(300); await press(Q, 'KeyX'); await wait(3000); const l3 = await lost(); check('a guest\'s bull hurts on the host', l3[0] > l[0] && l3[1] > l[1], JSON.stringify([l, l3]));
    await calm(Q); await wait(300); await press(Q, 'KeyC'); await wait(3000); await snap(P, 'host-rotten'); await wait(5000); const l5 = await lost(); check('a guest\'s finisher hurts on the host', l5[0] > l3[0] && l5[1] > l3[1], JSON.stringify([l3, l5]));
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[1]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
