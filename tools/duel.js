// node tools/duel.js — played fights: a pirate who attacks, rolls, guards or parries through the real keys, against every kind of enemy. One line of numbers per fight.
// ROOT=<folder> plays another copy of the game (to compare). BUILDS, LEVELS, FOES, MODES pick a part (comma separated).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(process.env.ROOT || path.join(__dirname, '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = (root) => new Promise((ok) => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() }));
});
// time and dice of the test's own, so that a fight is the same every time
const INIT = (style) => {
  let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let now = 1000, id = 0, raf = [], timers = [];
  performance.now = () => now; Date.now = () => 1.8e12 + now;
  window.requestAnimationFrame = (f) => { raf.push(f); return ++id; }; window.cancelAnimationFrame = () => {};
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a }); return id; }; window.setInterval = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a, every: Math.max(1, ms) }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.__run = (ms) => { for (let k = Math.round(ms / (1000 / 60)); k > 0; k--) { now += 1000 / 60; for (const t of timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at || a.id - b.id)) { if (!timers.includes(t)) continue; if (t.every) t.at += t.every; else timers.splice(timers.indexOf(t), 1); if (typeof t.f === 'function') t.f(...t.a); } const q = raf; raf = []; for (const f of q) f(now); } };
  if (style) localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style, attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }));
};
let browser;
async function open(url, style) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  await page.addInitScript(INIT, style);
  await page.goto(url);
  for (let i = 0; !(await page.evaluate(() => !!window.__game && document.fonts.status === 'loaded')); i++) { if (i > 300) throw new Error('the game did not start: ' + errors.join(' | ')); await page.evaluate(() => window.__run(100)); await new Promise((q) => setTimeout(q, 100)); }
  return { page, ctx, errors };
}
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const levelTo = (page, L) => page.evaluate((to) => { const g = window.GAME; g.inv.earn(1e9, 'test'); let n = to - g.level(); if (n <= 0) return; const a = {}; for (const id of ['str', 'dex', 'tec', 'vit', 'end', 'wil']) { const want = ['str', 'dex', 'tec'].includes(id) ? Math.ceil((to - 1) / 3) : 60, k = Math.max(0, Math.min(n, want, 60 - g.A[id])); a[id] = k; n -= k; } g.levelUp(a); }, L);
const equip = (page, [, main, off, third]) => page.evaluate(([main, off, third]) => { const g = window.GAME; for (const [slot, id] of [['main', main], ['off', off], ['third', third]]) { if (!id || id === 'unarmed') { g.equipSlot(slot, null); continue; } const e = g.inv.items.find((x) => x.id === id) || g.inv.add(id); if (!e) throw new Error('no item ' + id); g.equipSlot(slot, e.uid); } const p = window.__game.player; return `${p.wb.kind} ${p.wb.atk}`; }, [main, off, third]);
// one fight: the pirate stays in reach and presses one button again and again. the pirate cannot die, so every attack the enemy starts is counted

const BUILDS = { katana: ['oneblade', 'wado'], great: ['heavy', 'ragnir'], santoryu: ['santoryu', 'wado', 'kitetsu', 'shusui'], staff: ['thrust', 'jitte'], spear: ['thrust', 'mogura'], fists: ['bare', 'unarmed'] };
// how the pirate fights. all of them press attack (with a charged heavy into an opening, and the F move when it is ready); they differ in what they do when a blow is coming
//   wait = only attacks into an opening and rolls from everything: whether every attack can be avoided · mash = nothing · roll = rolls aside at the last moment · guard = holds the guard (rolls from the crushing blow) · parry = taps the guard at the last moment (rolls from the crushing blow)
const duel = (page, kind, mode) => page.evaluate(([kind, mode]) => {
  const g = window.__game, G = window.GAME, p = g.player, cv = document.querySelector('canvas');
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const mouse = (down, button = 0) => cv.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { bubbles: true, button, clientX: 900, clientY: 360 }));
  for (const c of ['KeyQ', 'Space', 'KeyW', 'KeyS', 'KeyF']) key(c, false); mouse(false, 0); mouse(false, 2);
  G.DEV.clear(); G.DEV.refill(); window.__run(1500); G.DEV.clear(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, combo: 0, counterT: 0, exhausted: false, broken: false, vx: 0, vy: 0, reload: 0, wcd: {} }); p.hp = p.maxHp; p.st = p.maxSt;
  G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); G.DEV.spawn(kind, p.x + 26, p.y); const e = g.enemies.at(-1), home = { x: e.x, y: e.y }; e.cd = .3; p.face = 0; p.lock = e;
  const r = { secs: null, attacks: 0, slams: 0, crushes: 0, hit: 0, lost: 0, broke: 0, winded: 0, parries: 0, staggers: 0, worst: 0, idle: 0 };
  let t = 0, n = -1, es = '', ex = false, held = 0, step = 0, heavy = 0, since = 0, ehp = e.maxHp;
  for (; t < 90000 && e.alive; t += 50, step++) {
    const a = e.atk, soon = a && e.state === 'windup' ? a.wu - e.t : a && e.state === 'attack' ? 0 : 9, near = Math.hypot(e.x - p.x, e.y - p.y);
    const threat = soon < (mode === 'guard' ? .3 : .12) && near < a.reach + (a.lunge || 0) + 16;
    const rolls = mode === 'roll' || mode === 'wait' || ((mode === 'guard' || mode === 'parry') && a && a.name === 'crush');
    if (mode !== 'mash' && threat) {
      mouse(false, 0); mouse(false, 2); heavy = 0;
      if (rolls) { const side = step % 2 ? 'KeyW' : 'KeyS'; key(side, true); key('Space', true); window.__run(17); key('Space', false); window.__run(16); key(side, false); window.__run(17); }
      else { if (!held) { key('KeyQ', true); held = 1; } window.__run(50); }
    } else {
      if (held && !(e.state === 'attack')) { key('KeyQ', false); held = 0; }
      const open = e.state === 'recover' || e.state === 'stagger' || e.state === 'parried';
      const careful = mode !== 'mash' && soon < .45; // it is coming: keep your breath
      if (heavy) { if (--heavy === 0) mouse(false, 2); }
      else if (held || careful || p.st < p.maxSt * .35 || (mode === 'wait' && !open && !(e.state === 'chase' && e.cd > .5))) mouse(false, 0);
      else if (open && mode !== 'wait' && p.state === 'move' && p.st > p.maxSt * .55 && e.state !== 'parried' && step % 3 === 0) { mouse(false, 0); mouse(true, 2); heavy = 12; }
      else if (p.state === 'move' && !(p.wcd && Object.values(p.wcd).some((v) => v > 0)) && p.st > p.maxSt * .6 && step % 20 === 7) { key('KeyF', true); window.__run(17); key('KeyF', false); }
      else mouse(step % 2 === 0, 0);
      window.__run(50);
    }
    if (e.n !== n) { if (n >= 0 || e.atk) { r.attacks++; if (e.atk && e.atk.name === 'slam') r.slams++; if (e.atk && e.atk.name === 'crush') r.crushes++; } n = e.n; }
    if (e.state !== es) { if (e.state === 'stagger') r.staggers++; if (e.state === 'parried') r.parries++; es = e.state; }
    if (p.hp < p.maxHp) { if (window.__dbg) (r.why = r.why || []).length < 12 && r.why.push([e.atk && e.atk.name, p.state, Math.round(p.st), p.exhausted, p.move && p.move.type, Math.round(near), +p.poison.toFixed(1), +p.stUsedT.toFixed(2), +(t / 1000).toFixed(1)].join()); r.hit++; r.lost += p.maxHp - p.hp; p.hp = p.maxHp; }
    if (p.exhausted && !ex) r.winded++; ex = p.exhausted; if (p.state === 'stagger' && p.st < 1 && !r.was) r.broke++; r.was = p.state === 'stagger';
    if (e.hp < ehp) { r.worst = Math.max(r.worst, (ehp - e.hp) / e.maxHp); ehp = e.hp; }
    if (Math.abs(e.x - home.x) > 60 || Math.abs(e.y - home.y) > 40) { e.x = home.x; e.y = home.y; e.vx = e.vy = 0; } // stay on the beach: a pirate put down in the sea is drowning, not fighting
    if (p.swim) r.swam = 1;
    if (e.alive && near > 34 && p.state === 'move' && !(a && e.state === 'windup')) G.DEV.put(p, e.x - 22, e.y);
    p.lock = e.alive ? e : null;
  }
  r.secs = e.alive ? null : t / 1000; r.lost = Math.round(100 * r.lost / p.maxHp) / 100; r.worst = Math.round(r.worst * 100); delete r.was;
  return r;
}, [kind, mode]);

(async () => {
  browser = await chromium.launch();
  const S = await serve(HERE), list = (k, d) => (process.env[k] || d).split(',');
  const dbg = !!process.env.DBG;
  for (const b of list('BUILDS', Object.keys(BUILDS).join())) {
    const build = BUILDS[b], { page, ctx, errors } = await open(S.url, build[0]); if (dbg) await page.evaluate(() => { window.__dbg = 1; });
    for (const L of list('LEVELS', '1,10,25,30').map(Number)) {
      await levelTo(page, L); await equip(page, build);
      for (const kind of list('FOES', 'marine,brute,thug,hunter,sable,gorm,varga,quadra')) for (const mode of list('MODES', 'wait,mash,roll,guard,parry')) console.log(JSON.stringify({ b, L, kind, mode, ...(await duel(page, kind, mode)) }));
    }
    if (errors.length) console.log('ERRORS ' + errors.slice(0, 5).join(' | '));
    await ctx.close();
  }
  await browser.close(); S.close();
})();
