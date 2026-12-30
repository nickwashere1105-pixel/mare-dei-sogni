// node tools/test_gear5.js — the Gear 5 moves drawn anew. PEER_DIR=/path/with/node_modules node tools/test_gear5.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9137, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9137, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);

  const H = await open(), P = H.page;
  // the pirate in Gear 5, facing right
  const wake = async (page) => { await page.evaluate(() => { const g = window.__game, q = g.player; g.eatFruit('gomu'); q.tf.gear5 = true; q.tf.max = true; q.mastery.gomu = 9999; q.gear = 'gear5'; q.gearT = 999; }); await wait(3000); await press(page, 'Tab'); await wait(1200); };
  // enemies that stand still and do not fight back, at places round the pirate (from)
  const set = (at, from) => P.evaluate(([at, from]) => { const g = window.__game; window.GAME.DEV.clear(); window.__E = at.map(([kind, x, y]) => { window.GAME.DEV.spawn(kind, from[0] + x, from[1] + y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, attacks: [], evade: null }; e.hp = e.maxHp = 1e6; return e; }); }, [at, from]);
  const read = (from) => P.evaluate((from) => window.__E.map((e) => ({ x: e.x - from[0], y: e.y - from[1], lost: 1e6 - e.hp, weak: !!e.def.weak })), from);
  const still = (page) => page.evaluate(() => { const q = window.__game.player; Object.assign(q, { face: 0, state: 'move', move: null, fcd: [0, 0, 0], st: q.maxSt, lock: null }); return [q.x, q.y]; });
  const cast = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(2200); };
  const AT = [['marine', 64, -10], ['marine', 86, 18], ['sable', 56, 34]];
  if (!online) {
    await level(P, 100); await wake(P);
    const from = await still(P); await set(AT, from); await wait(400);
    const was = await read(from); await cast(P, 'KeyZ'); const now = await read(from);
    const moved = now.map((e, i) => Math.round(Math.hypot(e.x - was[i].x, e.y - was[i].y)));
    check('Dawn Whip hits everybody the leg passes, once', now.every((e) => e.lost > 0) && Math.abs(now[0].lost - now[1].lost) < now[0].lost * .2, JSON.stringify(now));
    check('the ordinary enemies are swung behind the pirate and thrown far', [0, 1].every((i) => now[i].weak && now[i].x < -60 && moved[i] > 130), JSON.stringify([moved, now]));
    check('a captain only takes the blow', !now[2].weak && now[2].x > 0 && moved[2] < 80, JSON.stringify([moved, now]));
    check('nothing is left holding them', await P.evaluate(() => window.__E.every((e) => !e.marks)));
    // Dawn Stamp: the two small stamps do nothing, the big one hits once
    await wait(1500); const f2 = await still(P); await set([['marine', 64, -6], ['marine', 82, 6]], f2); await wait(400);
    await P.keyboard.down('KeyX'); await wait(80); await P.keyboard.up('KeyX'); await wait(550); const early = await read(f2); await wait(900); const big = await read(f2); await wait(600); const later = await read(f2);
    check('Dawn Stamp: the small stamps do no damage', early.every((e) => !e.lost), JSON.stringify(early));
    check('Dawn Stamp: the big foot hits everybody under it, once', big.every((e, i) => e.lost > 0 && later[i].lost === e.lost), JSON.stringify([big, later]));
    // Dawn Cymbal: one crash, ordinary enemies scatter, a captain stays
    await wait(1500); const f3 = await still(P); await set([['marine', 64, -6], ['marine', 82, 8], ['sable', 62, 12]], f3); await wait(400);
    const c0 = await read(f3); await cast(P, 'KeyC'); await wait(400); const c1 = await read(f3), ran = c1.map((e, i) => Math.round(Math.hypot(e.x - c0[i].x, e.y - c0[i].y)));
    check('Dawn Cymbal: hits everybody between the plates', c1.every((e) => e.lost > 0), JSON.stringify(c1));
    check('Dawn Cymbal: ordinary enemies scatter, a captain does not', ran[0] > 60 && ran[1] > 60 && ran[2] < 40, JSON.stringify(ran));
    // Mole Pistol (third set of keys): the small fists on the way do nothing, the uppercut hits once
    await press(P, 'Tab'); await wait(900);
    await wait(1500); const f4 = await still(P); await set([['marine', 138, -6]], f4); await wait(400);
    await P.keyboard.down('KeyZ'); await wait(80); await P.keyboard.up('KeyZ'); await wait(500); const mk = await P.evaluate(() => window.__game.player.move && window.__game.player.move.parts); await wait(900); const m1 = await read(f4); await wait(900); const m2 = await read(f4);
    check('Mole Pistol: the uppercut reaches a far enemy and hits once', mk === 'mole' && m1[0].lost > 0 && m2[0].lost === m1[0].lost, JSON.stringify([m1, m2]));
    await wait(1500); const f5 = await still(P); await set([['marine', 84, -4], ['marine', 150, 4]], f5); await wait(400);
    await P.keyboard.down('KeyX'); await wait(80); await P.keyboard.up('KeyX'); await wait(1150); const chain = await P.evaluate(() => (window.__game.player.move && window.__game.player.move.x || []).slice()); await wait(1200); const z = await read(f5);
    check('Lightning: hits everybody on its line, and knows where to jump', z.every((e) => e.lost > 0) && chain.length >= 6, JSON.stringify([chain, z]));
    await wait(1500); const f6 = await still(P); await set([['marine', 90, 0]], f6); await wait(400);
    await P.keyboard.down('KeyC'); await wait(80); await P.keyboard.up('KeyC'); await wait(1100); const gq = await P.evaluate(() => [window.__game.player.gig, window.__E[0].toon && window.__E[0].toon.k]);
    await P.keyboard.down('KeyA'); await wait(900); await P.keyboard.up('KeyA'); const z6 = await read(f6);
    check('Gigant: he becomes a giant, the landing shakes an enemy and nobody loses health', gq[0] > 0 && !!gq[1] && z6[0].lost === 0, JSON.stringify([gq, z6]));
  } else {
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100); await wake(Q);
    const from = await still(Q); await wait(500); await set([['marine', 64, -10], ['marine', 86, 18]], from); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    const was = await read(from); await cast(Q, 'KeyZ'); await wait(800); const now = await read(from);
    check('a guest’s Dawn Whip swings and throws the host’s enemies', now.every((e, i) => e.lost > 0 && e.x < -60 && Math.hypot(e.x - was[i].x, e.y - was[i].y) > 130), JSON.stringify([was, now]));
    const seen = await Q.evaluate((from) => window.__game.enemies.filter((e) => e.alive).map((e) => ({ x: e.x - from[0], y: e.y - from[1] })), from);
    check('the guest sees them where the host has them', seen.length === 2 && seen.every((e) => now.some((q) => Math.hypot(q.x - e.x, q.y - e.y) < 14)), JSON.stringify([seen, now]));
    await wait(1500); const f2 = await still(Q); await set([['marine', 64, -6], ['marine', 82, 6]], f2); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await cast(Q, 'KeyX'); await wait(500); const st = await read(f2);
    check('a guest’s Dawn Stamp hits the host’s enemies', st.every((e) => e.lost > 0), JSON.stringify(st));
    await wait(1500); const f3 = await still(Q); await set([['marine', 64, -6], ['marine', 82, 8]], f3); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    const c0 = await read(f3); await cast(Q, 'KeyC'); await wait(800); const c1 = await read(f3);
    check('a guest’s Dawn Cymbal scatters the host’s enemies', c1.every((e, i) => e.lost > 0 && Math.hypot(e.x - c0[i].x, e.y - c0[i].y) > 60), JSON.stringify([c0, c1]));
    await press(Q, 'Tab'); await wait(900);
    await wait(1500); const f4 = await still(Q); await set([['marine', 138, -6]], f4); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600);
    await cast(Q, 'KeyZ'); await wait(800); const mm = await read(f4);
    check('a guest’s Mole Pistol hits the host’s enemy', mm[0].lost > 0, JSON.stringify(mm));
    await wait(1500); const f5 = await still(Q); await set([['marine', 84, -4], ['marine', 150, 4]], f5); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 2, null, { timeout: 10000 }); await wait(600);
    await cast(Q, 'KeyX'); await wait(800); const z = await read(f5);
    check('a guest’s Lightning hits the host’s enemies', z.every((e) => e.lost > 0), JSON.stringify(z));
    await wait(1500); const f6 = await still(Q); await set([['marine', 90, 0]], f6); await Q.waitForFunction(() => window.__game.enemies.filter((e) => e.alive).length === 1, null, { timeout: 10000 }); await wait(600);
    await Q.keyboard.down('KeyC'); await wait(80); await Q.keyboard.up('KeyC'); await wait(1200); const hq = await P.evaluate(() => window.__E[0].toon && window.__E[0].toon.k); const z6 = await read(f6);
    check('a guest’s Gigant shakes the host’s enemy without hurting it', !!hq && z6[0].lost === 0, JSON.stringify([hq, z6]));
    check('no errors on the guest', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
