// node tools/test_leopard.js — the Full Leopard. PEER_DIR=/path/with/node_modules node tools/test_leopard.js online — with two players
// SHOTS=/some/dir also saves pictures of him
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9139, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9139, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  // a pirate with the Leopard and its hybrid mastery at `m`, in the Hybrid Form
  const cat = (page, m) => page.evaluate((m) => { const g = window.__game, q = g.player; g.eatFruit('neko'); const F = window.COMBAT.FRUITS.neko; q.mastery.neko = 1e6; q.mastery.nekoH = F.hybrid.mast.xp[m - 1]; q.form = 'hybrid'; q.hf = 1; q.st = q.maxSt; q.face = 0; }, m);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { form: q.form, st: q.st, max: q.maxSt, x: q.x, y: q.y, clip: q.move && q.move.clip, state: q.state }; });
  const gearKey = 'KeyG';
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([kind, x, y]) => { window.GAME.DEV.spawn(kind, from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null }); return [q.x, q.y]; });
  if (!online) {
    await level(P, 100);
    await cat(P, 9); await wait(600); await hold(P, gearKey, 700); await wait(1800);
    check('below hybrid mastery 10 the Full Leopard does not open', (await info(P)).form === 'hybrid', JSON.stringify(await info(P)));
    await cat(P, 10); await wait(600); await P.evaluate(() => { const q = window.__game.player; q.st = q.maxSt; });
    await P.keyboard.down(gearKey); await wait(400); await P.keyboard.up(gearKey); await wait(300); await snap(P, 'turning'); await wait(1500);
    let a = await info(P); check('holding the form key in Hybrid gives the Full Leopard', a.form === 'leopard' && a.state === 'move', JSON.stringify(a));
    await wait(400); await snap(P, 'standing');
    // running: he is faster than the hybrid
    const dash = async () => { const s = await info(P); await P.keyboard.down('KeyD'); await wait(500); await snap(P, 'running'); await wait(400); await P.keyboard.up('KeyD'); await wait(500); return Math.abs((await info(P)).x - s.x); };
    const leoRun = await dash(); await hold(P, gearKey, 80); await wait(1500);
    a = await info(P); check('a tap takes him back to the Hybrid Form', a.form === 'hybrid', JSON.stringify(a));
    await calm(P); await P.keyboard.down('KeyA'); await wait(900); await P.keyboard.up('KeyA'); await wait(500);
    const hybRun = await dash(); check('on four legs he runs faster than the hybrid', leoRun > hybRun * 1.08, JSON.stringify([leoRun, hybRun]));
    // claws: the same combo, about a tenth harder
    const bite = async () => { await wait(600); const from = await calm(P); await foes([['marine', 26, 0]], from); await wait(300); await P.mouse.click(1100, 450); await wait(140); await snap(P, 'claw'); await wait(900); return (await lost())[0]; };
    await P.mouse.move(1100, 450); const hy = await bite();
    await wait(11000); await P.evaluate(() => { window.GAME.DEV.clear(); const q = window.__game.player; q.st = q.maxSt; q.leoCd = 0; }); await hold(P, gearKey, 400); await wait(1800);
    a = await info(P); check('he can take the form again', a.form === 'leopard', JSON.stringify(a));
    const le = await bite(); check('his claws hit, about a tenth harder than the hybrid', hy > 0 && le > hy * 1.05 && le < hy * 1.16, JSON.stringify([le, hy]));
    for (const [k, x, y] of [['left', 300, 450], ['down', 800, 800], ['up', 800, 100]]) { await P.mouse.move(x, y); await wait(300); await P.mouse.click(x, y); await wait(150); await snap(P, k); await wait(700); }
    // Z, the comet pounce: a high leap, and everybody where he lands is hit once
    await wait(1500); const f4 = await calm(P); await foes([['marine', 130, -8], ['marine', 140, 16], ['marine', 40, 70]], f4); await wait(300);
    await P.keyboard.down('KeyZ'); await wait(80); await P.keyboard.up('KeyZ'); await wait(500); const high = await P.evaluate(() => [window.__game.player.z, window.__game.player.move && window.__game.player.move.parts]); await snap(P, 'comet'); await wait(1100);
    const z1 = await lost(), a4 = await info(P);
    check('Comet Pounce: he leaps high', high[1] === 'lcomet' && high[0] > 25, JSON.stringify(high));
    check('Comet Pounce: hits those where he lands, not the one off to the side', z1[0] > 0 && z1[1] > 0 && z1[2] === 0 && a4.x - f4[0] > 90, JSON.stringify([z1, a4.x - f4[0]]));
    // X, the whirlwind: everything round him is cut, four times
    await wait(1500); const f6 = await calm(P); await foes([['marine', 56, 0], ['marine', -56, 6], ['marine', 0, 60], ['marine', 190, 0]], f6); await wait(300);
    await P.keyboard.down('KeyX'); await wait(80); await P.keyboard.up('KeyX'); await wait(700); await snap(P, 'whirl'); const mid = await lost(); await wait(1500); const sp = await lost();
    check('Black Whirlwind: cuts in front, behind and beside him, not far away', sp[0] > 0 && sp[1] > 0 && sp[2] > 0 && sp[3] === 0, JSON.stringify(sp));
    check('Black Whirlwind: cuts again and again', mid[1] > 0 && sp[1] > mid[1] * 1.3, JSON.stringify([mid, sp]));
    // C, the pin: one enemy, three blows; a weak one is held, a captain is not
    await wait(1500); const f7 = await calm(P); await foes([['marine', 60, 0], ['marine', 30, 70]], f7); await wait(300);
    await P.keyboard.down('KeyC'); await wait(80); await P.keyboard.up('KeyC'); await wait(550); const b1 = await lost(); await snap(P, 'pin'); await wait(500); await snap(P, 'pillar'); await wait(900); const b2 = await lost();
    check('Black Pillar: hits the one in front only, and again and again', b1[0] > 0 && b2[0] > b1[0] * 2 && b2[1] === 0, JSON.stringify([b1, b2]));
    await P.reload(); await wait(3500); a = await info(P); check('the form is kept when the game is opened again', a.form === 'leopard', JSON.stringify(a));
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await cat(Q, 10); await wait(800); await Q.evaluate(() => { const q = window.__game.player; q.st = q.maxSt; });
    await hold(Q, gearKey, 400); await wait(2000);
    check('a guest can become the Full Leopard', (await info(Q)).form === 'leopard', JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.form));
    check('the host sees him as the Full Leopard', seen[0] === 'leopard', JSON.stringify(seen));
    const from = await calm(Q); await wait(500); await foes([['marine', 26, 0]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600);
    await Q.mouse.move(1100, 450); await Q.mouse.click(1100, 450); await wait(150); await snap(P, 'host-sees'); await wait(1200);
    const l = await lost(); check('a guest’s claws hit the host’s enemies', l[0] > 0, JSON.stringify(l));
    await wait(1500); const f4 = await calm(Q); await wait(400); await foes([['marine', 130, -8], ['marine', 140, 16]], f4); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await Q.keyboard.down('KeyZ'); await wait(80); await Q.keyboard.up('KeyZ'); await wait(550); const up = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.z)); await snap(P, 'host-comet'); await wait(1200);
    const lz = await lost(); check('a guest’s Comet Pounce hits the host’s enemies', lz.every((v) => v > 0), JSON.stringify(lz));
    check('the host sees him in the air', up[0] > 20, JSON.stringify(up));
    await wait(1500); const f6 = await calm(Q); await wait(400); await foes([['marine', 56, 0], ['marine', -56, 6]], f6); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await Q.keyboard.down('KeyX'); await wait(80); await Q.keyboard.up('KeyX'); await wait(700); await snap(P, 'host-whirl'); await wait(1500);
    const lx = await lost(); check('a guest’s Black Whirlwind hits the host’s enemies all round', lx.every((v) => v > 0), JSON.stringify(lx));
    await wait(1500); const f7 = await calm(Q); await wait(400); await foes([['marine', 60, 0]], f7); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600);
    await Q.keyboard.down('KeyC'); await wait(80); await Q.keyboard.up('KeyC'); await wait(1100); await snap(P, 'host-pillar'); await wait(1200);
    const lc = await lost(); check('a guest’s Black Pillar hits the host’s enemy', lc[0] > 500, JSON.stringify(lc));
    await hold(Q, gearKey, 80); await wait(1800);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.form));
    check('the host sees him turn back', back[0] === 'hybrid', JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
