// node tools/test_stage_d.js — Stage D fixes (attributes, Haki, fruits). PEER_DIR=/path/with/node_modules node tools/test_stage_d.js online — with two players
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
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9134, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9134, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const level = (page, to) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); const a = {}; for (const q of g.PROG.ATTRS) { const k = Math.max(0, Math.min(n, 60 - g.A[q.id])); a[q.id] = k; n -= k; } return g.levelUp(a).ok; }, to);
  const learn = (page, ids) => page.evaluate((ids) => ids.map((i) => window.GAME.hakiLearn(i).why).filter(Boolean), ids);
  const press = async (page, key) => { await page.keyboard.down(key); await wait(80); await page.keyboard.up(key); await wait(250); };
  // an enemy next to the pirate that does not fight back
  const foe = (page, kind) => page.evaluate((k) => { const g = window.GAME, p = window.__game.player; g.DEV.clear(); g.DEV.spawn(k, p.x + 40, p.y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, aggro: 0, speed: 0, attacks: [] }; return e.id; }, kind);
  const H = await open(), P = H.page;
  // is the red warning of Observation drawn on the ground before an enemy this far away?
  const warned = () => P.evaluate(async () => { const g = window.__game, p = g.player; window.GAME.DEV.clear(); window.GAME.DEV.spawn('marine', p.x + 240, p.y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0 };
    let seen = 0; const old = CanvasRenderingContext2D.prototype.fill; CanvasRenderingContext2D.prototype.fill = function (...a) { if (/^rgba\(255, ?60, ?60/.test(this.fillStyle)) seen++; return old.apply(this, a); };
    e.state = 'windup'; e.t = 0; e.atk = { name: 'swing', wu: 5, act: .1, rec: .5, reach: 30 }; await new Promise((r) => setTimeout(r, 300)); CanvasRenderingContext2D.prototype.fill = old; return seen > 0; });
  if (!online) {
    await P.evaluate(() => window.GAME.inv.earn(1000, 'test')); await press(P, 'KeyK'); await P.click('#lv [data-mode="level"]'); await press(P, 'ArrowRight'); await press(P, 'Enter'); await press(P, 'Enter');
    check('Level Up still buys a level', await P.evaluate(() => window.GAME.level() === 2)); await press(P, 'Escape');
    await level(P, 100); await learn(P, ['sense']);
    check('Sense alone does not warn of a blow 240 steps away', !(await warned()));
    check('Far Sense can be learned', !(await learn(P, ['far', 'far', 'far'])).length);
    check('Far Sense: the same blow is seen', await warned());
    // respec: bought points are handed out again
    await P.evaluate(() => window.GAME.DEV.clear()); await wait(300);
    const read = () => P.evaluate(() => ({ lv: window.GAME.level(), A: { ...window.GAME.A }, coins: window.GAME.inv.coins, hp: window.__game.player.hp, max: window.__game.player.maxHp, haki: JSON.stringify(window.GAME.haki()), bought: { ...window.GAME.prog.bought } }));
    await P.evaluate(() => { window.GAME.hakiReset(); window.GAME.hakiLearn('sense'); const p = window.__game.player; p.hp = Math.round(p.maxHp / 2); });
    const was = await read(); await press(P, 'KeyK'); await P.click('#lv [data-mode="respec"]'); await wait(200);
    check('the screen has a Respec tab', await P.evaluate(() => window.LVUI.state.mode === 'respec'));
    await press(P, 'ArrowLeft'); await press(P, 'ArrowLeft'); await press(P, 'Enter');
    check('a point left over cannot be confirmed away', await P.evaluate(() => !document.querySelector('#lv .dlg.on') && /Place 2 more/.test(window.LVUI.state.msg)));
    await press(P, 'ArrowDown'); await press(P, 'ArrowDown'); await press(P, 'KeyC');
    check('a build can be pinned', await P.evaluate(() => !!window.LVUI.state.pin && !!document.querySelector('#lv .cmp td.pin')));
    for (let i = 0; i < 5; i++) await press(P, 'ArrowDown'); // round to Vitality again
    // take from the first attribute that has bought points, give to one with room
    const moved = await P.evaluate(() => { const S = window.LVUI.state; S.alloc = { ...window.GAME.prog.bought }; const from = 'vit', to = window.GAME.PROG.ATTRS.map((a) => a.id).find((id) => id !== 'vit' && window.GAME.A[id] <= 55); S.alloc[from] -= 3; S.alloc[to] += 3; window.LVUI.render(); return { from, to }; });
    await press(P, 'Enter'); await press(P, 'Enter'); await wait(300);
    const now = await read();
    check('the points move', now.A[moved.from] === was.A[moved.from] - 3 && now.A[moved.to] === was.A[moved.to] + 3, JSON.stringify([moved, was.A, now.A]));
    check('level, Berry and Haki stay as they were', now.lv === was.lv && now.coins === was.coins && now.haki === was.haki, JSON.stringify([was, now]));
    check('health keeps its share: no free healing', Math.abs(now.hp / now.max - was.hp / was.max) < .02, `${now.hp}/${now.max}`);
    check('a wrong total is refused', await P.evaluate(() => !window.GAME.respec({ vit: 0 }).ok));
    await P.screenshot({ path: process.env.SHOT || '/tmp/respec.png' });
    await press(P, 'Escape'); await wait(500); await P.reload(); await P.waitForFunction(() => window.__game); await wait(1200);
    const after = await read(); check('the new hand is saved', JSON.stringify(after.bought) === JSON.stringify(now.bought) && after.lv === now.lv, JSON.stringify([now.bought, after.bought]));
    check('not while something is hunting you', await P.evaluate(() => { const g = window.GAME, p = window.__game.player; g.DEV.spawn('marine', p.x + 60, p.y); const e = window.__game.enemies.at(-1); e.state = 'chase'; const r = g.respec({ ...g.prog.bought }); g.DEV.clear(); return !r.ok; }));

    // the second jobs: the same level 100 pirate with the points put into one attribute or away from it
    const build = (id) => P.evaluate((id) => { const g = window.GAME, ids = g.PROG.ATTRS.map((a) => a.id), made = {}, out = {}; for (const k of ids) { made[k] = g.A[k] - (g.prog.bought[k] || 0); out[k] = 0; } let n = g.level() - 1; for (const k of [id, 'vit', 'end', 'str', 'dex', 'tec', 'wil']) { if (!k) continue; const m = Math.max(0, Math.min(n, 60 - made[k] - out[k])); out[k] += m; n -= m; } const r = g.respec(out), q = g.stats; return { ok: r.ok, A: { ...g.A }, stag: q.stagMul, rec: q.recMul, cd: q.fruitCdMul, king: q.kingMul, hard: q.hardAdd }; }, id);
    const fresh = () => P.evaluate(() => { const g = window.__game, p = g.player; window.GAME.DEV.clear(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, combo: 0, haki: 0, hakiCd: 0, kingCd: 0, reload: 0, fcd: [0, 0, 0], lock: null, exhausted: false }); p.st = p.maxSt; });
    // one light attack, one fruit move, one Hardening, one burst: what each of them came out as
    const act = async (boss) => { let out0; await fresh(); await wait(300);
      if (boss) { await P.evaluate(() => { window.GAME.DEV.clear(); window.GAME.travel(window.GROVE13.ID); }); await wait(4000); await P.evaluate(() => { const p = window.__game.player; p.maxHp = p.hp = 1e6; window.ADMIRAL.start(true); }); await wait(300); await P.evaluate(() => window.ADMIRAL.skip()); for (let i = 0; i < 90 && await P.evaluate(() => window.ADMIRAL.frozen); i++) await wait(500); await wait(800); await P.evaluate(() => { const p = window.__game.player; Object.assign(p, { state: 'move', t: 0, move: null, haki: 0, hakiCd: 0, fcd: [0, 0, 0], exhausted: false, hp: p.maxHp, invuln: 30 }); p.st = p.maxSt; }); out0 = await P.evaluate(() => ({ frozen: window.ADMIRAL.frozen, state: window.__game.player.state, menu: window.__game.menu.open })); }
      const out = { ...out0 };
      if (boss) out.running = await P.evaluate(() => window.ADMIRAL.running);
      await P.evaluate(() => { window.__game.player.fruit = null; }); await P.mouse.move(1000, 450); await P.mouse.down(); await wait(40); await P.mouse.up(); await wait(30); Object.assign(out, await P.evaluate(() => { const m = window.__game.player.move || {}; return { rec: m.rec, clip: m.clip }; })); await wait(900);
      await P.evaluate(() => { const p = window.__game.player; p.fruit = 'zushi'; p.state = 'move'; p.st = p.maxSt; }); await press(P, 'KeyZ'); out.cd = await P.evaluate(() => window.__game.player.fcd[0]); await wait(900);
      await fresh(); await P.evaluate(() => { window.__game.player.fruit = null; }); await press(P, 'KeyV'); out.hard = await P.evaluate(() => window.__game.player.haki);
      return out; };
    await learn(P, ['hard']);
    const low = await build(null), lo = await act();
    const s = await build('str'), d = await build('dex'), t = await build('tec'), w = await build('wil');
    check('Strength adds stagger', s.ok && s.stag > low.stag && s.stag <= 1.25, JSON.stringify([low, s]));
    await build('dex'); const dx = await act(); check('Dexterity: a light attack recovers sooner', dx.rec < lo.rec * (d.rec / low.rec) + 1e-6 && dx.rec < lo.rec, JSON.stringify([lo, dx, low.rec, d.rec]));
    await build('tec'); const tc = await act(); check('Technique: a fruit move is ready sooner', tc.cd < lo.cd, JSON.stringify([lo, tc, t.cd]));
    await build('wil'); const wl = await act(); check('Willpower: Hardening lasts longer', wl.hard > lo.hard + 1, JSON.stringify([lo, wl, w.hard]));
    // a blow with Armament on lands, on the pirate's own game
    await fresh(); await wait(300); await P.evaluate(() => { window.__game.player.fruit = null; }); await foe(P, 'sable'); await P.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); e.def = { ...e.def, evade: null }; e.hp = e.maxHp = 1e6; e.x = p.x + 22; e.y = p.y; p.face = 0; p.lock = e; p.haki = 5; }); await wait(300);
    await P.mouse.move(1000, 450); await P.mouse.down(); await wait(40); await P.mouse.up(); await wait(700);
    check('a hardened blow does damage', await P.evaluate(() => window.__game.enemies.at(-1).hp < 1e6));
    // Conqueror's burst, on an enemy that stands still
    check('Conqueror can be learned', !(await learn(P, ['king'])).length);
    const burst = async () => { await fresh(); await P.evaluate(() => { const p = window.__game.player; p.fruit = null; p.hakiCd = 99; }); const id = await foe(P, 'sable'); await P.evaluate(() => { const e = window.__game.enemies.at(-1); e.def = { ...e.def, evade: null }; e.hp = e.maxHp = 1e6; }); await wait(300); await press(P, 'KeyV'); await wait(300); return P.evaluate(() => 1e6 - window.__game.enemies.at(-1).hp); };
    await fresh(); await wait(300); await build(null); const b0 = await burst(); await fresh(); await wait(600); const bw = await build('wil'); const b1 = await burst();
    check('Willpower: a stronger burst', b0 > 0 && b1 > b0 * 1.5 && b1 < b0 * 1.85, `${b0} -> ${b1} ${JSON.stringify(bw)}`);
    // the burst grows with level: the same blow with the growth switched off, at level 100 about half as strong
    await fresh(); await wait(600); await build(null); await P.evaluate(() => { COMBAT.HAKI.kingLv = 0; }); const flat = await burst(); await P.evaluate(() => { COMBAT.HAKI.kingLv = .01; });
    check('the burst grows with level', b0 > flat * 1.85 && b0 < flat * 2.1, `${flat} -> ${b0}`);
    // Opening: a counter hits harder
    const counter = async () => { await fresh(); await P.evaluate(() => { window.__game.player.fruit = null; }); await foe(P, 'sable'); await P.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); e.def = { ...e.def, evade: null }; e.hp = e.maxHp = 1e6; e.x = p.x + 22; e.y = p.y; p.face = 0; p.lock = e; p.counterT = 5; }); await wait(300); await P.mouse.move(1000, 450); await P.mouse.down(); await wait(40); await P.mouse.up(); await wait(900); return P.evaluate(() => 1e6 - window.__game.enemies.at(-1).hp); };
    const c0 = await counter(); await fresh(); await wait(600); check('Opening can be learned', !(await learn(P, ['step', 'breath', 'flurry', 'counter', 'counter', 'counter'])).length); const c3 = await counter();
    check('Opening: a counter hits harder', c0 > 0 && c3 > c0 * 1.35 && c3 < c0 * 1.55, `${c0} -> ${c3}`);
    // Leopard: Z, X and C do 15% less than the numbers in the table give. Each move cast with the cut and without it
    const cast = async (key, on) => { await fresh(); await wait(300); await P.evaluate((on) => { const p = window.__game.player; p.fruit = 'neko'; p.tf.max = true; p.form = null; p.mom = 0; COMBAT.FRUITS.neko.special = on ? .85 : 1; }, on); await press(P, key); const atk = await P.evaluate(() => { const m = window.__game.player.move; return m && m.fruit === 'neko' ? m.atk : 0; }); await wait(2500); return atk; };
    await build('wil'); const cut = []; for (const key of ['KeyZ', 'KeyX', 'KeyC']) cut.push([await cast(key, false), await cast(key, true)]);
    check('Leopard: Z, X and C do 15% less', cut.every(([was, now]) => was > 0 && Math.abs(now / was - .85) < .03), JSON.stringify(cut));
    // Ice: Z, X and C do 15% more. The number each cast carries, with the raise and without it
    const ice = async (key, on) => { await fresh(); await wait(300); await P.evaluate((on) => { const p = window.__game.player; p.fruit = 'hie'; p.tf.max = true; p.form = null; COMBAT.FRUITS.hie.special = on ? 1.15 : 1; }, on); await press(P, key); const atk = await P.evaluate(() => { const m = window.__game.player.move; return m && m.fruit === 'hie' ? m.atk : 0; }); await wait(2500); return atk; };
    const up = []; for (const key of ['KeyZ', 'KeyX', 'KeyC']) up.push([await ice(key, false), await ice(key, true)]);
    check('Ice: Z, X and C do 15% more', up.every(([was, now]) => was > 0 && Math.abs(now / was - 1.15) < .03), JSON.stringify(up));
    // Arrow: 10% more, checked the same way
    const arrow = async (key, on) => { await fresh(); await wait(300); await P.evaluate((on) => { const p = window.__game.player; p.fruit = 'ya'; p.tf.max = true; p.form = null; COMBAT.FRUITS.ya.special = on ? 1.1 : 1; }, on); await press(P, key); const atk = await P.evaluate(() => { const m = window.__game.player.move; return m && m.fruit === 'ya' ? m.atk : 0; }); await wait(2500); return atk; };
    const ya = []; for (const key of ['KeyZ', 'KeyX', 'KeyC']) ya.push([await arrow(key, false), await arrow(key, true)]);
    check('Arrow: Z, X and C do 10% more', ya.every(([was, now]) => was > 0 && Math.abs(now / was - 1.1) < .03), JSON.stringify(ya));
    await P.evaluate(() => { const p = window.__game.player; p.fruit = null; p.tf.max = false; COMBAT.FRUITS.neko.special = .85; COMBAT.FRUITS.hie.special = 1.15; COMBAT.FRUITS.ya.special = 1.1; });
    // the Admiral's fight: none of the second jobs counts there
    const inFight = {}; for (const id of [null, 'dex', 'tec', 'wil']) { await fresh(); await P.evaluate(() => window.GAME.DEV.clear()); await wait(300); const b = await build(id); if (!b.ok) console.log('respec refused', id); inFight[id] = await act(true); await P.reload(); await P.waitForFunction(() => window.__game); await wait(1200); }
    check('Admiral fight: recovery is unchanged', Math.abs(inFight.dex.rec - inFight.null.rec) < 1e-6, JSON.stringify(inFight));
    check('Admiral fight: fruit cooldown is unchanged', Math.abs(inFight.tec.cd - inFight.null.cd) < .3, JSON.stringify(inFight));
    check('Admiral fight: Hardening time is unchanged', Math.abs(inFight.wil.hard - inFight.null.hard) < .3, JSON.stringify(inFight));
  } else {
    await level(P, 100);
    await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(), Q = J.page;
    await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await P.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    await P.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await Q.evaluate(() => { window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); });
    await P.keyboard.press('Escape'); await Q.keyboard.press('Escape'); await wait(300);
    for (const p of [P, Q]) await p.evaluate(() => { if (window.__game.menu.open) window.__game.openMenu(null); });
    await level(Q, 100);
    const spot = await Q.evaluate(() => { const p = window.__game.player; return [p.x, p.y]; });
    await P.evaluate(([x, y]) => { const g = window.GAME; g.DEV.clear(); g.DEV.spawn('sable', x + 30, y); const e = window.__game.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0, evade: null, hp: 50000 }; e.hp = e.maxHp = 50000; }, spot);
    await Q.waitForFunction(() => window.__game.enemies.some((e) => e.alive), null, { timeout: 10000 }); await wait(500);
    // one very heavy blow from the guest: the cut of the Zushi fruit, made far stronger for this check
    await Q.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies.find((q) => q.alive); COMBAT.FRUITS.zushi.moves[0].dmg = 5000; p.fruit = 'zushi'; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.face = Math.atan2(e.y - p.y, e.x - p.x); p.lock = e; });
    const before = await P.evaluate(() => window.__game.enemies.at(-1).hp);
    await press(Q, 'KeyZ'); await wait(2500);
    const lost = before - await P.evaluate(() => window.__game.enemies.at(-1).hp);
    check('a guest’s blow above 5000 reaches the host whole', lost > 5500, 'lost ' + lost);
    check('no errors on the guest', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
