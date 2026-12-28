// node tools/test_haki.js — the Haki tree (haki.js, haki-ui.js): the rules on their own, then in a headless browser: learning, what each Haki does in play, saving.
// PEER_DIR=/path/with/node_modules node tools/test_haki.js online — two browsers in one room: a guest's burst reaches the host's enemies. Needs the npm package `peer`
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((done) => { const s = http.createServer((q, r) => { const p = path.join(HERE, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
const wait = (ms) => new Promise((q) => setTimeout(q, ms));

function rules() {
  global.window = global; require('../haki.js'); const H = global.HAKITREE, N = Object.values(H.NODES), total = N.reduce((a, n) => a + n.ranks * n.cost, 0);
  check('the whole tree costs far more than a pirate ever gets', total > H.MAX_POINTS * 1.5, total);
  check('one point a level, 99 at level 100', H.pointsAt(1) === 0 && H.pointsAt(2) === 1 && H.pointsAt(100) === 99);
  check('every skill can be reached by some build', N.every((n) => { const r = {}, chain = []; for (let q = n; q; q = q.need && H.NODES[q.need]) chain.unshift(q); for (const q of chain) { if (q.spent) for (let i = 0; i < 40 && H.spentIn(r, q.branch) < q.spent; i++) for (const o of N) if (o.branch === q.branch && o.id !== n.id && !H.learn(r, 100, o.id)) break; if (H.learn(r, 100, q.id)) return false; } return true; }));
  const rec = {}; check('a skill needs the one below it', H.learn(rec, 100, 'step') !== '' && H.learn(rec, 100, 'sense') === '' && H.learn(rec, 100, 'step') === '');
  check('no points, no skill', H.learn({}, 1, 'sense') === 'Not enough points');
  for (let i = 0; i < 2000; i++) H.learn(rec, 100, N[i % N.length].id);
  check('a level 100 pirate can never have everything', H.spentIn(rec) <= 99 && N.some((n) => (rec[n.id] || 0) < n.ranks), H.spentIn(rec));
  check('a save with more than the level allows is cut down', H.spentIn(H.sanitize(Object.fromEntries(N.map((n) => [n.id, 99])), 10)) <= 9);
  check('a broken save gives an empty tree', !Object.keys(H.sanitize('x', 50)).length && !Object.keys(H.sanitize({ nothing: 3, step: 2 }, 50)).length);
}

async function main() {
  const online = process.argv[2] === 'online', S = await serve(), browser = await chromium.launch();
  if (!online) rules();
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9134, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9134, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);
  const H = await open(), P = H.page;
  if (!online) {
    await P.evaluate(() => { window.GAME.DEV.clear(); });
    await press(P, 'KeyV'); check('a new pirate has no Haki', await P.evaluate(() => !(window.__game.player.haki > 0)));
    check('a level 1 pirate has no points', (await learn(P, ['sense']))[0] === 'Not enough points');
    check('levels can be bought', await level(P, 100));
    await press(P, 'KeyN'); check('N opens the tree', await P.evaluate(() => window.HAKIUI.isOpen));
    await P.mouse.click(...(await P.evaluate(() => { const r = document.querySelector('#hk [data-id="hard"] circle:not([fill="none"])').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })));
    await wait(200); check('a click learns the skill', await P.evaluate(() => window.GAME.haki().hard === 1));
    await press(P, 'ArrowUp'); await press(P, 'Enter'); check('arrows and Enter learn the next one', await P.evaluate(() => Object.keys(window.GAME.haki()).length === 2), await P.evaluate(() => JSON.stringify(window.GAME.haki()) + window.HAKIUI.state.sel));
    await press(P, 'Escape'); check('Esc closes it, without opening the pause menu', await P.evaluate(() => !window.HAKIUI.isOpen && !window.__game.menu.open));
    await P.evaluate(() => window.GAME.hakiReset()); check('points can be taken back', await P.evaluate(() => !Object.keys(window.GAME.haki()).length));
    // Armament only
    check('an Armament build can be learned', !(await learn(P, ['hard', 'iron', 'crush', 'skin', 'long', 'long', 'wall', 'again'])).length);
    await press(P, 'KeyV'); let st = await P.evaluate(() => { const p = window.__game.player; return [p.haki, p.hakiCd]; });
    check('V hardens, longer and ready sooner with the skills', st[0] > 11.5 && st[0] <= 12.4 && st[1] > 26 && st[1] <= 27, JSON.stringify(st));
    await press(P, 'KeyV'); check('without Supreme King, V again does nothing', await P.evaluate(() => window.__game.player.haki > 0));
    // Conqueror only: the burst needs no Armament
    await P.evaluate(() => { window.GAME.hakiReset(); window.__game.player.hakiCd = 0; });
    check('a Conqueror build can be learned', !(await learn(P, ['king', 'wide', 'wide', 'dread', 'over'])).length);
    await foe(P, 'marine'); await wait(200); await press(P, 'KeyV'); await wait(300);
    st = await P.evaluate(() => ({ alive: window.__game.enemies.filter((e) => e.alive).length, cd: window.__game.player.kingCd, haki: window.__game.player.haki }));
    check('the burst alone knocks a weak foe out', st.alive === 0 && st.cd > 28 && !(st.haki > 0), JSON.stringify(st));
    await foe(P, 'marine'); await press(P, 'KeyV'); check('it has to recharge', await P.evaluate(() => window.__game.enemies.filter((e) => e.alive).length === 1));
    // a boss is shaken only once, and the slow of Dread stays on whoever survives
    await P.evaluate(() => { window.__game.player.kingCd = 0; }); await foe(P, 'sable'); await wait(200); await press(P, 'KeyV');
    st = await P.evaluate(() => { const e = window.__game.enemies.at(-1); return { k: e.kinged, slow: e.slowT, s: e.state }; });
    check('the strong are shaken and slowed', st.slow > 0 && st.s === 'stagger', JSON.stringify(st));
    // Observation: a hit that would land misses
    await P.evaluate(() => window.GAME.hakiReset()); check('an Observation build can be learned', !(await learn(P, ['sense', 'step', 'step', 'breath', 'breath', 'breath', 'breath', 'breath', 'step', 'step', 'step', 'flurry', 'counter', 'counter', 'counter', 'future'])).length);
    st = await P.evaluate(() => { window.GAME.DEV.clear(); const g = window.__game, p = g.player; p.invuln = 0; p.state = 'move'; const h = p.hp; g.hitPlayer({ x: p.x + 20, y: p.y, def: {}, atk: {}, id: 0 }, 50, 10); const a = p.hp; p.invuln = 0; g.hitPlayer({ x: p.x + 20, y: p.y, def: {}, atk: {}, id: 0 }, 50, 10); return [h, a, p.hp]; });
    check('Future Sight: the first hit misses, the next one lands', st[0] === st[1] && st[2] < st[1], JSON.stringify(st));
    // saved with the pirate
    const before = await P.evaluate(() => JSON.stringify(window.GAME.haki())); await wait(500); await P.reload(); await P.waitForFunction(() => window.__game); await wait(1200);
    check('the tree is saved with the pirate', (await P.evaluate(() => JSON.stringify(window.GAME.haki()))) === before);
    await press(P, 'KeyK'); await P.click('#lv [data-haki]'); await wait(200); check('the Character screen has a Haki tab', await P.evaluate(() => window.HAKIUI.isOpen && !window.LVUI.isOpen));
    await press(P, 'KeyN'); check('N closes it', await P.evaluate(() => !window.HAKIUI.isOpen));
  } else {
    await level(P, 100);
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); check('the guest learns a Conqueror build', !(await learn(Q, ['king', 'wide', 'wide', 'dread', 'force', 'presence', 'shake'])).length);
    const spot = await Q.evaluate(() => { const p = window.__game.player; return [p.x, p.y]; });
    await P.evaluate(([x, y]) => { const g = window.GAME; g.DEV.clear(); g.DEV.spawn('sable', x + 40, y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; }, spot);
    await Q.waitForFunction(() => window.__game.enemies.some((e) => e.alive), null, { timeout: 10000 }); await wait(500);
    const hp = await P.evaluate(() => window.__game.enemies.at(-1).hp);
    await press(Q, 'KeyV'); await wait(800);
    const got = await P.evaluate(() => { const e = window.__game.enemies.at(-1); return { hp: e.hp, slow: e.slowT, k: e.kinged, s: e.state, stun: e.stunFor }; });
    check('the guest’s burst hurts, slows and shakes the host’s enemy', got.hp < hp && got.slow > 0 && got.k && got.stun > 1.5, JSON.stringify(got) + ' from ' + hp);
    check('each pirate keeps their own tree', await P.evaluate(() => !Object.keys(window.GAME.haki()).length));
    check('no errors on the guest', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
