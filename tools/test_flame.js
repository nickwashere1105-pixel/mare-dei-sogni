// node tools/test_flame.js — the Flame Dragon. PEER_DIR=/path/with/node_modules node tools/test_flame.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9141, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9141, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  // a pirate as the Full Dragon, its mastery at `m`
  const drg = (page, m) => page.evaluate((m) => { const g = window.__game, q = g.player; g.eatFruit('seiryu'); const F = window.COMBAT.FRUITS.seiryu; q.mastery.seiryu = 1e6; q.mastery.seiryuH = 1e6; q.mastery.seiryuD = F.full.mast.xp[m - 1]; q.form = 'dragon'; q.hf = 1; q.fe = 100; q.st = q.maxSt; q.face = 0; q.z = 0; }, m);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { form: q.form, fire: q.fire || 0, cd: q.fireCd || 0, state: q.state }; });
  const gearKey = 'KeyG';
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, z: 0, lock: null }); return [q.x, q.y]; });
  const foes = (from, at = 64) => P.evaluate(([from, at]) => { const g = window.__game; window.GAME.DEV.clear(); window.GAME.DEV.spawn('marine', from[0] + at, from[1]); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; window.__E = e; }, [from, at]);
  const hit = () => P.evaluate(() => ({ lost: 1e6 - window.__E.hp, burn: window.__E.burnT > 0 }));
  // one claw swipe on a marine that stands still
  const claw = async (page) => { await wait(700); const from = await calm(page); await wait(200); await foes(from); await wait(700); await page.mouse.move(1100, 450); await page.mouse.click(1100, 450); await wait(330); const h = await hit(); await wait(900); return h; };
  if (!online) {
    await level(P, 100);
    await drg(P, 9); await wait(2500); await hold(P, gearKey, 500); await wait(600);
    let a = await info(P); check('below Full Dragon mastery 10 it does not catch fire', !a.fire && a.form === 'dragon', JSON.stringify(a));
    await drg(P, 10); await wait(1500); await snap(P, 'blue'); const cold = await claw(P);
    await hold(P, gearKey, 500); await wait(500); a = await info(P); check('holding the form key sets the Full Dragon on fire', a.form === 'dragon' && a.fire > 18, JSON.stringify(a));
    await wait(800); await snap(P, 'burning'); const hot = await claw(P); await snap(P, 'after-claw');
    check('his claws hit about 15% harder', cold.lost > 0 && hot.lost > cold.lost * 1.08 && hot.lost < cold.lost * 1.25, JSON.stringify([cold, hot]));
    check('and set the enemy burning', !cold.burn && hot.burn, JSON.stringify([cold, hot]));
    await P.keyboard.down('KeyD'); await wait(700); await snap(P, 'flying'); await P.keyboard.up('KeyD'); await wait(400);
    await P.evaluate(() => { window.__game.player.fire = 1; }); await wait(1600); a = await info(P); check('the fire goes out and the wait starts', !a.fire && a.cd > 55 && a.form === 'dragon', JSON.stringify(a));
    await hold(P, gearKey, 500); await wait(500); check('it can not be lit again before the wait is over', !(await info(P)).fire);
    await wait(1500); await snap(P, 'out');
    await P.evaluate(() => { window.__game.player.fireCd = 0; }); await hold(P, gearKey, 500); await wait(500); check('after the wait it lights again', (await info(P)).fire > 18);
    await hold(P, gearKey, 80); await wait(2500); a = await info(P); check('turning back to the Hybrid puts it out', a.form === 'hybrid' && !a.fire && a.cd > 50, JSON.stringify(a));
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await drg(Q, 10); await wait(2500);
    await hold(Q, gearKey, 500); await wait(1500);
    check('a guest can become the Flame Dragon', (await info(Q)).fire > 16, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => [q.form, q.fire]));
    check('the host sees him burning', seen[0][0] === 'dragon' && seen[0][1] === 1, JSON.stringify(seen));
    await snap(P, 'host-sees');
    const from = await calm(Q); await wait(500); await foes(from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(800);
    await Q.mouse.move(1100, 450); await Q.mouse.click(1100, 450); await wait(700); const h = await hit();
    check('a guest’s claws hit the host’s enemy and set it burning', h.lost > 0 && h.burn, JSON.stringify(h));
    await Q.evaluate(() => { window.__game.player.fire = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fire));
    check('the host sees the fire go out', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
