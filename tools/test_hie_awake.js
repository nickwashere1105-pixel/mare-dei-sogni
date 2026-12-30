// node tools/test_hie_awake.js — the Ice Awakening. PEER_DIR=/path/with/node_modules node tools/test_hie_awake.js online — with two players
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
  const ice = (page, max) => page.evaluate((max) => { const g = window.__game, q = g.player; g.eatFruit('hie'); q.tf.max = max; q.st = q.maxSt; q.face = 0; q.fcd = [0, 0, 0]; }, max);
  const info = (page) => page.evaluate(() => { const q = window.__game.player; return { awake: q.awake || 0, cd: q.awakeCd || 0, z: q.move && q.move.clip, fcd: q.fcd[0] }; });
  const calm = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, combo: 0, st: q.maxSt, lock: null, fcd: [0, 0, 0] }); return [q.x, q.y]; });
  const foes = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([x, y]) => { window.GAME.DEV.spawn('marine', from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const lost = () => P.evaluate(() => window.__E.map((e) => 1e6 - e.hp));
  if (!online) {
    await level(P, 100);
    await ice(P, false); await wait(600); await press(P, 'KeyG'); let a = await info(P); check('without full Ice mastery it does not awaken', !a.awake, JSON.stringify(a));
    await press(P, 'KeyZ'); await wait(150); a = await info(P); check('not awake, Z is still the spears', a.z === 'cast:hie_partisan', JSON.stringify(a)); await wait(1500);
    await ice(P, true); await calm(P); await wait(300); await press(P, 'KeyG'); await wait(400); a = await info(P); check('the form key awakens it', a.awake > 18, JSON.stringify(a)); await snap(P, 'awake');
    const from = await calm(P); await foes([[110, 0], [225, 10], [-90, 0]], from); await wait(400);
    await press(P, 'KeyZ'); await wait(200); a = await info(P); check('awake, Z is the Pheasant Beak', a.z === 'cast:hie_pheasant', JSON.stringify(a)); await wait(400); await snap(P, 'forming'); await wait(700); await snap(P, 'flying'); await wait(900); await snap(P, 'burst');
    const l = await lost(); check('the bird hits those in its way, and the one at the end twice as hard, never the one behind', l[0] > 0 && l[1] > l[0] * 1.3 && l[2] === 0, JSON.stringify(l));
    check('and leaves them frozen', await P.evaluate(() => !!(window.__E[0].marks && window.__E[0].marks.hie_age) || window.__E[0].holdCd > 0));
    check('it has a cooldown', (await info(P)).fcd > 5, JSON.stringify(await info(P)));
    { const at = await calm(P); await foes([[120, 0], [150, 10], [-90, 0]], at); await wait(400); await press(P, 'KeyX'); await wait(100); const x = await P.evaluate(() => window.__game.player.move && window.__game.player.move.clip); check('awake, X is the Time Capsule', x === 'cast:hie_capsule', String(x));
      await wait(1300); await snap(P, 'sealed'); const first = await lost(); check('the capsule seals those where it forms, never the one behind', first[0] > 0 && first[1] > 0 && first[2] === 0, JSON.stringify(first));
      check('and holds them', await P.evaluate(() => !!(window.__E[0].marks && window.__E[0].marks.hie_seal)));
      await wait(2600); const then = await lost(); check('then it bursts and hurts them again, harder', then[0] > first[0] * 2 && then[1] > first[1] * 2 && then[2] === 0, JSON.stringify([first, then])); }
    { await P.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(P); await foes([[120, 0], [-260, -90], [420, 140]], at); await wait(400); await press(P, 'KeyC'); await wait(100); const x = await P.evaluate(() => window.__game.player.move && window.__game.player.move.clip); check('awake, C is the Frozen World', x === 'cast:hie_world', String(x)); await wait(900); const said = await P.evaluate(() => window.__said); check('it says its line', said === 1, String(said));
      await wait(1900); await snap(P, 'world'); const first = await lost(); check('the cold takes everyone on the island, near and far, on every side', first.every((d) => d > 0), JSON.stringify(first));
      check('and freezes them', await P.evaluate(() => window.__E.every((e) => e.marks && e.marks.hie_world)));
      check('the view draws back over the whole island', await P.evaluate(() => document.getElementById('game').width >= 1600));
      await wait(2600); const then = await lost(); check('then the mountain shatters and hurts them again, harder', then.every((d, i) => d > first[i] * 2), JSON.stringify([first, then]));
      await wait(2200); check('the view comes back', await P.evaluate(() => document.getElementById('game').width === 640), String(await P.evaluate(() => document.getElementById('game').width))); check('it is used once in an awakening', (await info(P)).awake > 0 && await P.evaluate(() => window.__game.player.fcd[2] > 20)); }
    await P.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1200); a = await info(P); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
    await press(P, 'KeyG'); check('it can not be awakened again before the wait is over', !(await info(P)).awake);
    await calm(P); await press(P, 'KeyZ'); await wait(150); check('afterwards Z is the spears again', (await info(P)).z === 'cast:hie_partisan');
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await ice(Q, true); await wait(1500); await calm(Q); await press(Q, 'KeyG'); await wait(1500);
    check('a guest can awaken', (await info(Q)).awake > 15, JSON.stringify(await info(Q)));
    const seen = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[0]));
    check('the host sees him awake', seen[0] === 1, JSON.stringify(seen));
    const from = await calm(Q); await wait(500); await foes([[110, 0], [225, 10]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await press(Q, 'KeyZ'); await wait(700); await snap(P, 'host-sees'); await wait(1600);
    const l = await lost(); check('a guest’s Pheasant Beak hits the host’s enemies', l[0] > 0 && l[1] > 0, JSON.stringify(l));
    { const at = await calm(Q); await wait(400); await foes([[120, 0]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600); await press(Q, 'KeyX'); await wait(1400); await snap(P, 'host-capsule'); const first = await lost(); await wait(3200); const then = await lost(); check('a guest’s Time Capsule seals the host’s enemy, then bursts', first[0] > 0 && then[0] > first[0] * 2, JSON.stringify([first, then])); }
    { await Q.evaluate(() => { window.__game.player.awake = 18; }); const at = await calm(Q); await wait(400); await foes([[120, 0], [-260, -90]], at); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600); await press(Q, 'KeyC'); await wait(2000); await snap(P, 'host-world'); const first = await lost(); const said = [await Q.evaluate(() => window.__said), await P.evaluate(() => window.__said)]; check('both hear the line once', said[0] === 1 && said[1] === 1, JSON.stringify(said)); check('a guest’s Frozen World takes the host’s enemies', first.every((d) => d > 0), JSON.stringify(first)); await P.waitForFunction(() => document.getElementById('game').width >= 1200, null, { timeout: 2000 }).catch(() => {}); check('the host’s view draws back too', await P.evaluate(() => document.getElementById('game').width >= 1200), String(await P.evaluate(() => document.getElementById('game').width))); await wait(3200); const then = await lost(); check('and the shatter hurts them again', then.every((d, i) => d > first[i] * 2), JSON.stringify([first, then])); }
    await Q.evaluate(() => { window.__game.player.awake = 0.5; }); await wait(1500);
    const back = await P.evaluate(() => [...window.__game.mates.values()].map((q) => q.fk && q.fk[0]));
    check('the host sees it end', back[0] === 0, JSON.stringify(back));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
