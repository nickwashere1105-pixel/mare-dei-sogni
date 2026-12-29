// node tools/test_foes.js — the enemy roles (foe-ai.js) one by one, in a headless browser with a clock and dice of its own.
//   PEER_DIR=/path/with/node_modules node tools/test_foes.js online   two and four browsers in one room: targets, blows, guards and treatment as friends see them (needs the npm package `peer`)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = (root, swap = {}) => new Promise((ok) => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = swap[u] || path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() }));
});
const DICE = () => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; };
// time that only moves when this script says so: frames, timers and the clock are all counted here, so both copies live exactly the same moments
const CLOCK = () => {
  let now = 1000, id = 0, raf = [], timers = [];
  performance.now = () => now; Date.now = () => 1.8e12 + now;
  window.requestAnimationFrame = (f) => { raf.push(f); return ++id; }; window.cancelAnimationFrame = () => {};
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a }); return id; }; window.setInterval = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a, every: Math.max(1, ms) }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.__run = (ms) => { for (let k = Math.round(ms / (1000 / 60)); k > 0; k--) { now += 1000 / 60; for (const t of timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at || a.id - b.id)) { if (!timers.includes(t)) continue; if (t.every) t.at += t.every; else timers.splice(timers.indexOf(t), 1); if (typeof t.f === 'function') t.f(...t.a); } const q = raf; raf = []; for (const f of q) f(now); } };
};
async function open(browser, url, clock, init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  if (clock) { await page.addInitScript(CLOCK); await page.addInitScript(DICE); }
  if (init) await page.addInitScript(init);
  await page.goto(url);
  for (let i = 0; !(await page.evaluate(() => !!window.__game && document.fonts.status === 'loaded'));  i++) { if (i > 300) throw new Error('the game did not start: ' + errors.join(' | ')); if (clock) await page.evaluate(() => window.__run(100)); await new Promise((q) => setTimeout(q, 100)); }
  return { page, ctx, errors };
}

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };


// two, then four browsers in one room, in real time: the host runs the enemies
async function online(browser) {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9138, host: '127.0.0.1', path: '/' });
  const S = await serve(HERE), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9138, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const H = await open(browser, S.url, false, init), P = H.page, guests = [];
  await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim());
  const shut = async (q) => { for (let i = 0; i < 4 && (await q.evaluate(() => !!document.querySelector('.mi') && !!document.querySelector('.mi').offsetParent)); i++) { await q.keyboard.press('Escape'); await wait(300); } };
  const join = async () => { const J = await open(browser, S.url, false, init), Q = J.page; await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size >= 1, null, { timeout: 45000 }); await wait(1200); await shut(Q); guests.push(J); return Q; };
  const all = () => [P, ...guests.map((j) => j.page)];
  const stand = async () => { const spots = [[0, 0], [150, 0], [0, 110], [150, 110]]; for (const [i, q] of all().entries()) await q.evaluate(([x, y]) => { const g = window.__game, G = window.GAME, p = g.player; window.COMBAT.FOE_AI.tier.dawn = 3; G.DEV.refill(); p.maxHp = p.hp = 1e7; Object.assign(p, { state: 'move', move: null, buffer: null, exhausted: false }); G.DEV.put(p, g.spawnPoint.x - 140 + x, g.spawnPoint.y + 40 + y); }, spots[i]); await wait(800); };
  const spawn = (list) => P.evaluate((list) => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.clear(); for (const [k, dx, dy] of list) { G.DEV.spawn(k, p.x + dx, p.y + dy); const e = g.enemies.at(-1); e.x = e.homeX = p.x + dx; e.y = e.homeY = p.y + dy; e.hp = e.maxHp = 1e7; e.state = 'chase'; e.sore = 1e9; e.cd = .6; } }, list);
  // what one screen shows of the enemies, sampled for a while
  const see = (q, ms) => q.evaluate(async (ms) => { const g = window.__game, out = { tags: {}, states: {}, tg: {}, stuck: 0 }, t0 = performance.now(), was = new Map(); while (performance.now() - t0 < ms) { g.player.hp = g.player.maxHp; for (const e of g.enemies) { if (!e.alive) continue; out.states[e.state] = 1; if (e.atk) out.tags[e.atk.tag || e.atk.name] = 1; if (e.state !== 'idle') out.tg[e.tg] = 1; } await new Promise((r) => setTimeout(r, 30)); } return out; }, ms);
  const hurt = () => Promise.all(all().map((q) => q.evaluate(() => { const p = window.__game.player, v = p.maxHp - p.hp; return v; })));

  for (const n of [2, 4]) {
    while (guests.length < n - 1) await join();
    await shut(P); await stand();
    await spawn([['marine', 70, 30], ['rogue', 80, 60], ['gunner', 60, 90], ['hunter', 90, 50], ['thug', 70, 70], ['medic', 110, 40], ['brute', 100, 80], ['scamp', 50, 60]]);
    await P.evaluate(() => { const e = window.__game.enemies.find((v) => v.kind === 'marine'); e.hp = e.maxHp * .3; });
    const views = await Promise.all(all().map((q) => see(q, 14000)));
    const host = views[0], g1 = views[1];
    check(`${n} pirates: enemies share themselves out among the crew`, Object.keys(host.tg).length >= n, JSON.stringify(host.tg));
    check(`${n} pirates: every screen sees the blows (shot, charge, treatment)`, views.every((v) => v.tags.shot && v.tags.swing && v.tags.heal), JSON.stringify(views.map((v) => Object.keys(v.tags))));
    check(`${n} pirates: every screen sees wind-ups and recoveries`, views.every((v) => v.states.windup && v.states.recover), JSON.stringify(views.map((v) => Object.keys(v.states))));
    const same = await Promise.all(all().map((q) => q.evaluate(() => window.__game.enemies.map((e) => e.kind).sort().join()))); check(`${n} pirates: the same enemies everywhere`, same.every((v) => v === same[0]), same);
  }
  // a guest stands alone before a rifle
  const Q = guests[0].page; await stand(); await spawn([['gunner', 40, 0]]);
  await P.evaluate(() => { const g = window.__game; const [p] = [g.player]; window.GAME.DEV.put(p, p.x - 320, p.y - 200); });
  await Q.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies[0]; window.GAME.DEV.put(p, e.x + 130, e.y); p.hp = p.maxHp; }); await wait(6000);
  check('a guest is shot by the rifleman the host runs', await Q.evaluate(() => window.__game.player.hp < window.__game.player.maxHp));
  // a guest strikes a raised guard
  await stand(); await spawn([['hunter', 60, 0]]); await wait(500);
  const guard = () => P.evaluate(() => { const e = window.__game.enemies[0], g = window.__game, q = [...g.mates.values()][0]; e.def = { ...e.def, speed: .01 }; e.state = 'guard'; e.t = 0; e.atk = null; e.cd = 30; e.face = Math.atan2(q.y - e.y, q.x - e.x); e.mind = null; window.FOEAI.hurt(e, 0, 0); e.mind.gmax = 8; e.mind.hits = []; e.mind.counter = false; return e.hp; });
  await Q.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies[0]; g.equip('wado'); window.GAME.DEV.put(p, e.x - 24, e.y); p.face = 0; p.lock = e; }); await wait(600);
  let hp = await guard(); await wait(400); await Q.mouse.move(900, 360); await Q.mouse.down(); await wait(60); await Q.mouse.up(); await wait(700);
  const lost = hp - (await P.evaluate(() => window.__game.enemies[0].hp)); check('the host’s guard takes a guest’s light blow', lost > 0 && lost < 60, lost);
  await guard(); await wait(400); await Q.mouse.down({ button: 'right' }); await wait(60); await Q.mouse.up({ button: 'right' }); await wait(900);
  check('a guest’s heavy blow breaks it', await P.evaluate(() => window.__game.enemies[0].state === 'stagger' || window.__game.enemies[0].poise <= 0 || window.__game.enemies[0].steady > 0));
  // the one who runs the enemies goes away: a friend takes them over and they fight on
  await stand(); await spawn([['rogue', 70, 30], ['gunner', 60, 90], ['hunter', 90, 50]]); await wait(2000);
  await P.evaluate(() => window.GAME.travel('sab-shore')); await wait(5000);
  const after = await see(Q, 8000), kept = await Q.evaluate(() => [window.__game.ZONE.keep, window.__game.enemies.length]);
  check('when the host sails away a friend runs the same enemies, and they fight on', kept[0] === 0 && kept[1] === 3 && after.states.windup, JSON.stringify([kept, after.states]));
  const errors = [H, ...guests].flatMap((j) => j.errors); check('no errors on any screen', !errors.length, errors.join(' | ')); S.close();
}

async function roles(browser) {
  const S = await serve(HERE), { page: P, errors } = await open(browser, S.url, true);
  const run = (ms) => P.evaluate((m) => window.__run(m), ms), ev = (f, a) => P.evaluate(f, a);
  // a sturdy pirate who stands still, and the enemies around. tier = how much of the brain the island uses for this test
  const scene = (list, o = {}) => ev(([list, o]) => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.clear(); G.DEV.refill(); window.COMBAT.FOE_AI.tier.dawn = o.tier ?? 3; Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, parryT: 0, counterT: 0, exhausted: false, vx: 0, vy: 0, blocking: false, face: 0, combo: 0, lock: null }); g.equip(o.weapon || 'unarmed'); p.maxHp = p.hp = 1e7; G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60);
    for (const [kind, dx, dy, x] of list) { G.DEV.spawn(kind, p.x + dx, p.y + dy); const e = g.enemies.at(-1); e.x = e.homeX = p.x + dx; e.y = e.homeY = p.y + dy; e.hp = e.maxHp = 1e7; e.face = Math.atan2(-dy, -dx); e.state = 'chase'; e.sore = 1e9; e.cd = 0.3; if (x) Object.assign(e, x); } }, [list, o]);
  // play on and write down every blow that begins, and what the others do meanwhile. keep = put the pirate back and hold them there
  const watch = (ms, o = {}) => ev(([ms, o]) => { const g = window.__game, p = g.player, X = p.x, Y = p.y, out = { blows: [], most: 0, states: {}, mind: 1e9, far: 0, behind: [], guards: 0 }, last = new Map(), st = new Map();
    for (let t = 0; t < ms; t += 1000 / 60) { window.__run(1000 / 60); if (o.still) { p.x = X; p.y = Y; p.vx = p.vy = 0; if (p.state !== 'dead' && p.state !== 'useItem') p.state = 'move'; p.invuln = 0; } p.hp = p.maxHp; p.poison = 0; let n = 0; if (o.away && g.enemies[0]) p.face = Math.atan2(p.y - g.enemies[0].y, p.x - g.enemies[0].x);
      for (const e of g.enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if ((e.state === 'windup' || e.state === 'attack') && e.atk && e.atk.tag !== 'heal') n++; if (e.atk && last.get(e.id) !== e.n && e.state === 'windup') { last.set(e.id, e.n); out.blows.push({ id: e.id, k: e.kind, name: e.atk.name, tag: e.atk.tag || '', wu: e.atk.wu, d: Math.round(d), t: Math.round(t), behind: Math.abs(Math.atan2(Math.sin(Math.atan2(e.y - p.y, e.x - p.x) - p.face), Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face))) > 1.7 }); }
        if (e.state === 'guard' && st.get(e.id) !== 'guard') out.guards++; st.set(e.id, e.state); out.states[e.state] = 1; out.far = Math.max(out.far, d); }
      out.most = Math.max(out.most, n); }
    return out; }, [ms, o]);
  const tags = (r, tag) => r.blows.filter((b) => b.tag === tag).length;
  // a chain: the same enemy starts again before it could have recovered and cooled down
  const chains = (r) => r.blows.filter((b, i) => { const q = r.blows.slice(0, i).filter((v) => v.id === b.id).pop(); return q && b.t - q.t < 1100; }).length;
  let all = [];
  const fight = async (list, o, ms = 30000) => { await run(1200); await scene(list, o); const r = await watch(ms, { still: 1, ...o }); all = all.concat(r.blows); return r; };

  await P.mouse.move(1200, 360); // the pirate looks east
  // grunts
  let r = await fight([['marine', 40, 0], ['marine', -40, 10], ['marine', 0, 45]], { tier: 0 });
  check('grunts, teaching island: only one strikes at a time', r.most === 1 && r.blows.length > 8, JSON.stringify([r.most, r.blows.length]));
  check('grunts, teaching island: plain single swings, no chains', chains(r) === 0 && r.blows.every((b) => b.name === 'swing' && !b.tag), chains(r));
  r = await fight([['marine', 40, 0], ['marine', -40, 10], ['marine', 0, 45], ['marine', 0, -45]], { tier: 3 });
  check('grunts, lawless groves: at most three strike at once, with a one-two now and then', r.most >= 2 && r.most <= 3 && chains(r) > 0, JSON.stringify([r.most, chains(r)]));
  r = await fight([['marine', 40, 0], ['marine', -40, 10], ['marine', 0, 45], ['marine', 0, -45]], { tier: 1 });
  check('grunts, tourist groves: at most two strike at once', r.most === 2, r.most);
  // aggressive
  r = await fight([['rogue', 80, 0]], {});
  check('rogue: charges from a distance', tags(r, 'rush') > 0, JSON.stringify(r.blows.slice(0, 4)));
  check('rogue: chains blows', chains(r) >= 3, chains(r));
  // assassin
  r = await fight([['scamp', 50, 0]], {});
  check('agent: goes around to strike from the side or the back', r.blows.filter((b) => b.behind).length >= r.blows.length * .5 && r.blows.length > 4, JSON.stringify([r.blows.filter((b) => b.behind).length, r.blows.length]));
  // heavy
  r = await fight([['thug', -28, 0]], { away: 1 });
  check('bruiser: strikes all around when your back is turned to him', r.blows.some((b) => b.tag === 'sweep'), JSON.stringify(r.blows.map((b) => b.k + ':' + (b.tag || b.name)).slice(0, 12)));
  // defensive: the guard
  const duel = async (button, dx = 24) => { await run(1500); await scene([['hunter', dx, 0]], { weapon: 'wado' }); await ev(() => { const e = window.__game.enemies.at(-1); e.state = 'guard'; e.t = 0; e.mind = null; window.FOEAI.hurt(e, 0, 0); e.mind.gmax = 5; e.mind.counter = false; e.mind.hits = []; e.cd = 9; window.__game.player.lock = e; }); await P.mouse.down({ button }); await run(60); await P.mouse.up({ button }); let s; for (let t = 0; t < 900; t += 50) { await run(50); s = await ev(() => { const e = window.__game.enemies.at(-1); return { lost: 1e7 - e.hp, s: e.state }; }); if (s.lost) break; } return s; };
  const light = await duel('left'), heavy = await duel('right');
  check('hunter: a guard takes a light blow from the front', light.lost > 0 && light.lost < heavy.lost * .25, JSON.stringify([light, heavy]));
  check('hunter: a heavy blow breaks the guard', heavy.s === 'stagger', JSON.stringify(heavy));
  await run(1500); await scene([['hunter', 24, 0]], { weapon: 'wado' });
  const flank = await ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); e.face = 0; const q = window.FOEAI.guarded(e, { type: 'light' }, 100, 10, false); e.face = Math.PI; return [q, window.FOEAI.guarded(e, { type: 'light' }, 100, 10, false)]; });
  check('hunter: from behind the guard is worth nothing', flank[0][0] === 100 && flank[1][0] === 15, JSON.stringify(flank));
  await run(1500); await scene([['hunter', 30, 0]], { weapon: 'wado' });
  let guards = 0, countered = 0; for (let t = 0; t < 30000; t += 100) { if (t % 600 === 0) await P.mouse.down(); else if (t % 600 === 100) await P.mouse.up(); await run(100); const s = await ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); p.hp = p.maxHp; if (p.state === 'move') { window.GAME.DEV.put(p, e.x - 24, e.y); p.face = 0; } p.lock = e; return [e.state, !!(e.mind && e.mind.counter)]; }); if (s[0] === 'guard') guards++; if (s[1]) countered++; }
  await P.mouse.up(); check('hunter: raises the guard against somebody who keeps swinging, and answers', guards > 3 && countered > 0, JSON.stringify([guards, countered]));
  // ranged
  r = await fight([['gunner', 40, 0]], {}, 20000);
  const shots = r.blows.filter((b) => b.tag === 'shot');
  check('rifleman: backs off to a distance and shoots from there', shots.length > 3 && shots.every((b) => b.d > 40) && shots.every((b) => b.wu >= .9), JSON.stringify(shots.slice(0, 3)));
  const shot = async (how) => { await run(1500); await scene([['gunner', 130, 0]], { tier: 1 }); await ev(() => { const e = window.__game.enemies.at(-1); e.cd = 0; e.def = { ...e.def, speed: .01 }; });
    for (let t = 0; t < 3000; t += 20) { await run(20); if (await ev(() => window.__game.enemies.at(-1).state === 'windup')) break; }
    const hp = await ev(() => window.__game.player.hp); if (how === 'step') await P.keyboard.down('KeyW'); if (how === 'parry') { await run(860); await P.keyboard.down('KeyQ'); } await run(1400); await P.keyboard.up('KeyW'); await P.keyboard.up('KeyQ');
    return ev((hp) => ({ lost: hp - window.__game.player.hp, s: window.__game.enemies.at(-1).state }), hp); };
  const hit = await shot('stand'), step = await shot('step'), par = await shot('parry');
  check('rifleman: the shot hits whoever stands in the line', hit.lost > 0, JSON.stringify(hit));
  check('rifleman: walking out of the line is enough', step.lost === 0, JSON.stringify(step));
  check('rifleman: a bullet can be blocked but not parried', par.s !== 'parried' && par.lost > 0 && par.lost < hit.lost, JSON.stringify([par, hit]));
  // support
  await run(1500); await scene([['medic', 90, 0], ['marine', 120, 40]], {}); await ev(() => { const [m, q] = window.__game.enemies.slice(-2); q.hp = q.maxHp * .3; q.def = { ...q.def, speed: 0, detect: 0 }; q.state = 'idle'; q.wm = false; q.wander = 1e9; window.__game.player.lock = null; });
  let heals = 0, was = 3e6; for (let t = 0; t < 40000; t += 100) { await run(100); const h = await ev(() => { const g = window.__game; g.player.hp = g.player.maxHp; return g.enemies.at(-1).hp; }); if (h > was + 1) heals++; was = h; if (h > 4e6) await ev(() => { const q = window.__game.enemies.at(-1); q.hp = q.maxHp * .3; }); }
  check('medic: treats a hurt comrade, twice and no more', heals === 2, heals);
  await run(1500); await scene([['medic', 22, 0], ['marine', 120, 60]], {}); await ev(() => { const [m, q] = window.__game.enemies.slice(-2); q.hp = q.maxHp * .3; q.def = { ...q.def, speed: 0, detect: 0 }; q.state = 'idle'; m.cd = 9; window.__game.player.lock = m; });
  for (let t = 0; t < 3000; t += 50) { await run(50); if (await ev(() => { const m = window.__game.enemies.at(-2); return m.atk && m.atk.tag === 'heal' && m.state === 'windup'; })) break; }
  for (let i = 0; i < 3; i++) { await P.mouse.down(); await run(60); await P.mouse.up(); await run(300); }
  check('medic: a few light blows stop the treatment', await ev(() => window.__game.enemies.at(-1).hp < 4e6));
  // healing and mashing
  const drink = async (tier) => { await run(1500); await scene([['rogue', 100, 0]], { tier }); await ev(() => { const e = window.__game.enemies.at(-1); e.cd = 30; }); await ev(() => { const p = window.__game.player; p.state = 'useItem'; p.t = 0; p.use = { id: 'medkit', applied: true }; });
    return ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); for (let t = 0; t < 3000; t += 1000 / 60) { window.__run(1000 / 60); p.state = 'useItem'; p.t = 0; p.use = { id: 'medkit', applied: true }; p.hp = p.maxHp; if (e.state === 'windup') return t; } return null; }); };
  const d3 = await drink(3), d0 = await drink(0);
  check('drinking in front of them brings them at you (not on the teaching island)', d3 != null && d3 < 1800 && d0 == null, JSON.stringify([d3, d0]));
  const mash = async (kind) => { await run(1500); await scene([[kind, 24, 0]], {}); return ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); e.cd = 9; window.__run(50); for (let i = 0; i < 3; i++) window.FOEAI.hurt(e, 0, 0); window.__run(200); return { s: e.state, d: Math.hypot(e.x - p.x, e.y - p.y) }; }); };
  const a = await mash('marine'), b = await mash('hunter');
  check('three quick blows: a grunt steps back, a hunter covers up', a.d > 40 && b.s === 'guard', JSON.stringify([a, b]));
  // elites
  for (const [kind, want] of [['brute', ['rush', 'sweep']], ['veteran', ['rush']], ['enforcer', ['rush', 'sweep']]]) {
    let got = [], g = 0; for (const [dx, extra] of [[30, []], [-80, []], [-28, []]]) { r = await fight([[kind, dx, 0], ...extra], { away: dx === -28 ? 1 : 0 }, dx === -28 ? 45000 : 20000); got = got.concat(r.blows.filter((b) => b.k === kind)); g += r.guards; }
    const kinds = new Set(got.map((b) => b.tag || b.name));
    check(`${kind}: several different blows (${[...kinds]})`, want.every((w) => kinds.has(w)) && kinds.size >= 3, JSON.stringify([...kinds]));
  }
  await run(1500); await scene([['brute', 40, 0]], {}); await ev(() => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.spawn('marine', p.x + 190, p.y); const q = g.enemies.at(-1); q.x = q.homeX = p.x + 200; q.y = q.homeY = p.y; q.state = 'idle'; q.def = { ...q.def, detect: 1 }; const e = g.enemies.at(-2); e.hp = e.maxHp * .4; }); await run(2000);
  check('captain: calls help under half health', await ev(() => window.__game.enemies.at(-1).state !== 'idle'));
  check('quest fighters and Kizaru have no role: unchanged', await ev(() => ['swift', 'sable', 'quadra', 'varga', 'gorm', 'tumbler', 'drum'].every((k) => !window.COMBAT.FOE_AI.kinds[k])));
  check('every blow of every fight had a wind-up you can see (0.33 s or more)', all.length > 100 && all.every((b) => b.wu >= .33), JSON.stringify([all.length, Math.min(...all.map((b) => b.wu))]));
  // nobody gets stuck: a crowd far off must all arrive
  await run(1500); await scene(['marine', 'rogue', 'scamp', 'hunter', 'thug', 'medic', 'gunner'].map((k, i) => [k, 110 + i * 4, -60 + i * 20]), {}); r = await watch(12000, { still: 1 });
  check('a mixed group reaches the pirate and all take their part', new Set(r.blows.map((b) => b.k)).size >= 5 && r.most <= 3, JSON.stringify([[...new Set(r.blows.map((b) => b.k))], r.most]));
  check('no errors on the page', !errors.length, errors.join(' | ')); S.close();
}

// what the brain costs: every place with enemies, all of them awake at once, timed in real time
async function speed(browser) {
  const S = await serve(HERE), { page: P, errors } = await open(browser, S.url, false);
  const r = await P.evaluate(() => { const F = window.FOEAI, T = { t: 0, n: 0 }; const chase = F.chase; let out = null; const G = window.GAME, g = window.__game; G.DEV.clear(); g.player.maxHp = g.player.hp = 1e9; const kinds = ['marine', 'rogue', 'scamp', 'hunter', 'thug', 'medic', 'gunner', 'brute']; for (let i = 0; i < 30; i++) { G.DEV.spawn(kinds[i % 8], g.player.x + 60 + (i % 6) * 14, g.player.y - 60 + (i / 6 | 0) * 22); const e = g.enemies.at(-1); e.state = 'chase'; e.sore = 1e9; }
    // the brain alone, called for thirty awake enemies as the game calls it
    const t0 = performance.now(); let n = 0; for (let k = 0; k < 600; k++) for (const e of g.enemies) { const p = g.player; e.cd = 1; F.chase(e, p, Math.hypot(e.x - p.x, e.y - p.y), 1 / 60); n++; } return { perFrame: (performance.now() - t0) / 600, per: (performance.now() - t0) / n }; });
  console.log(`     the brain of 30 awake enemies: ${r.perFrame.toFixed(3)} ms a frame`);
  check('thirty awake enemies cost well under 1 ms a frame', r.perFrame < 1, r.perFrame); check('no errors on the page', !errors.length, errors.join(' | ')); S.close();
}

(async () => {
  const browser = await chromium.launch();
  if (process.argv[2] === 'online') await online(browser); else { await roles(browser); await speed(browser); }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
})();
