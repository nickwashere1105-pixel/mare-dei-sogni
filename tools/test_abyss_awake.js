// node tools/test_abyss_awake.js — the Darkness Awakening. PEER_DIR=/path/with/node_modules node tools/test_abyss_awake.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9144, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9144, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  const shots = process.env.SHOTS, snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
  const dark = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('abyss'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  if (!online) {
    await level(P, 100);
    await dark(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Darkness mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still Void Grip', a.z === 'cast:ab_z', JSON.stringify(a)); await wait(1500);
    await dark(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a)); await snap(P, 'awake');
    const from = await calm(P); await foes([[100, 0], [220, 20], [-90, 0], [150, -140]], from); await wait(400);
    await press(P, 'KeyZ'); await wait(100); a = await info(P); check('awake, Z is the Black Tide', a.z === 'cast:ab_tide', JSON.stringify(a)); await wait(700); await snap(P, 'wave'); await wait(1600); await snap(P, 'broke');
    const l = await lost(); check('the wave takes those in its way, never the one behind or far to the side', l[0] > 0 && l[1] > 0 && l[2] === 0 && l[3] === 0, JSON.stringify(l));
    check('and hurts again where it breaks', l[1] > 420, JSON.stringify(l));
    check('it carries them off', await P.evaluate((x) => window.__E[0].x - x > 160, from[0]), String(await P.evaluate((x) => window.__E[0].x - x, from[0])));
    check('it has a cooldown', (await info(P)).fcd > 5, JSON.stringify(await info(P)));
    { const at = await calm(P); await foes([[115, 0], [190, 30], [-90, 0], [330, 0]], at); await wait(400);
      await press(P, 'KeyX'); await wait(100); a = await info(P); check('awake, X is the Fang Crown', a.z === 'cast:ab_crown', JSON.stringify(a)); await wait(1200); await snap(P, 'crown'); const mid = await lost(); await wait(1500);
      const c = await lost(); check('the crown takes those inside it, never those outside', mid[0] > 0 && mid[1] > 0 && c[2] === 0 && c[3] === 0, JSON.stringify([mid, c]));
      check('most of it comes when the jaws shut', c[0] > mid[0] * 3, JSON.stringify([mid, c])); }
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[120, 0], [-260, -90], [420, 140]], at); await wait(400);
      await press(P, 'KeyC'); await wait(100); a = await info(P); check('awake, C is the Black Sun', a.z === 'cast:ab_sun', JSON.stringify(a)); await wait(2800); await snap(P, 'sun'); const mid = await lost(); await wait(5200); await snap(P, 'after');
      const c = await lost(); check('the sun takes everyone on the island, near and far', mid.every((v) => v > 0), JSON.stringify(mid));
      check('most of it comes when it bursts', c.every((v, i) => v > mid[i] * 2.5), JSON.stringify([mid, c]));
      const art = await P.evaluate(() => Promise.all(['fx/abyss-sun.png', 'fx/black-sun.png'].map((u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i.width); i.onerror = () => ok(0); i.src = u; })))); check('the sun and the lettering of its name load', art[0] === 9600 && art[1] === 792, JSON.stringify(art)); }
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is Void Grip again', (await info(P)).z === 'cast:ab_z');
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await dark(Q, true); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 15, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[1]));
    check('the host sees him awake', seen[0] === 1, JSON.stringify(seen));
    const from = await calm(Q); await wait(500); await foes([[100, 0], [220, 20]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyZ'); await wait(900); await snap(P, 'host-sees'); await wait(2000);
    const l = await lost(); check('a guest’s Black Tide hits the host’s enemies, twice over', l[0] > 0 && l[1] > 420, JSON.stringify(l));
    { const at = await calm(Q); await foes([[115, 0], [190, 30]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
      await press(Q, 'KeyX'); await wait(1000); await snap(P, 'host-sees-crown'); await wait(2000);
      const c = await lost(); check('a guest’s Fang Crown hits the host’s enemies, in and shut', c[0] > 500 && c[1] > 500, JSON.stringify(c)); }
    { await Q.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(Q); await foes([[120, 0], [-260, -90]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
      await press(Q, 'KeyC'); await wait(3200); await snap(P, 'host-sees-sun');
      check('the host sees the sun from all the island away', (await P.evaluate(() => document.getElementById('game').width)) > 1500, String(await P.evaluate(() => document.getElementById('game').width))); await wait(5200);
      const c = await lost(); check('a guest’s Black Sun hits the host’s enemies, taking and bursting', c.every((v) => v > 1000), JSON.stringify(c)); }
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[1]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
