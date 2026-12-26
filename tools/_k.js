// node tools/test_fruits.js <what> — plays the game in a headless browser. Needs Node, Playwright with Chromium, and for `online` the npm package `peer`.
//   compare <folder>   plays every fruit of this copy and of the copy in <folder> (for example a worktree of main) with the same clock and dice, and says where they differ
//   hooks              loads tools/fixtures/fruit-test.js in place of fruit-hie.js and checks every hook of fruits.js, alone
//   online [folder]    two browsers in one room: what a friend's ability does on the host. With `peer` installed: PEER_DIR=/path/with/node_modules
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
const FRUITS = ['', 'gomu', 'gura', 'neko', 'seiryu', 'ope'];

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

// ---------- the same fight, twice ----------
const setup = (fruit) => {
  const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fruit = null; if (fruit) G.eatFruit(fruit);
  for (const k of ['neko', 'hybrid', 'gura', 'seiryu', 'dragon', 'azure', 'bounceman', 'snakeman', 'gear5']) p.tf[k] = true; p.mastery.gomu = 9999; p.face = 0;
  const at = (k, dx, dy) => { const e = window.GAME.DEV.spawn(k, p.x + dx, p.y + dy); if (e) e.cd = 1.5; };
  at('marine', 34, 0); at('brute', 62, 18); at('scamp', 96, -14); at('marine', 140, 4);
};
const snap = () => {
  const G = window.__game, p = G.player, n = (v) => Math.round((v || 0) * 100) / 100;
  const c = document.getElementById('game').toDataURL('image/png');
  return { p: [n(p.x), n(p.y), n(p.hp), n(p.st), p.state, p.move && p.move.clip, p.fcd.map(n), p.form, p.gear, n(p.z), Object.keys(p.buffs)], e: G.enemies.map((e) => [e.kind, n(e.x), n(e.y), n(e.hp), n(e.poise), e.state, n(e.iceT), n(e.burnT), n(e.slowT)]), panel: document.getElementById('fruits').innerHTML, c };
};
async function play(page, fruit) {
  const log = [], run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500); await page.evaluate(setup, fruit); await run(200);
  const key = async (code, hold = 60) => { if (code.startsWith('Mouse')) { const b = code === 'Mouse2' ? 'right' : 'left'; await page.mouse.move(900, 360); await page.mouse.down({ button: b }); await run(hold); await page.mouse.up({ button: b }); } else { await page.keyboard.down(code); await run(hold); await page.keyboard.up(code); } };
  const act = async (name, code, hold, after = 2400) => {
    await page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.exhausted = false; });
    await key(code, hold); for (let i = 0; i < after; i += 200) { await run(200); log.push({ at: `${name} +${i + 200}`, ...(await page.evaluate(snap)) }); }
  };
  const ALL = [['light', 'Mouse0', 60, 400], ['light2', 'Mouse0', 60, 400], ['light3', 'Mouse0', 60, 1000], ['heavy', 'Mouse2'], ['skill', 'KeyF'], ['z', 'KeyZ'], ['x', 'KeyX'], ['c', 'KeyC', 60, 4000], ['dodge', 'Space', 60, 800]];
  for (const a of ALL) await act(...a);
  if (fruit) {
    const forms = fruit === 'gomu' ? ['gear2', 'gear3', 'bounceman', 'snakeman', 'gear5'] : ['form'];
    for (const f of forms) {
      await page.evaluate((f) => { const p = window.__game.player; if (p.gear) p.gearT = 0; if (p.fruit === 'gomu') p.lastGear = f; p.gearCd = 0; p.formCd = 0; }, f);
      await run(3000); await act(f + ' on', 'KeyG', 60, 2600);
      for (const a of ALL.slice(0, 8)) await act(f + ' ' + a[0], a[1], a[2], a[3]);
      if (fruit === 'gomu') { await act(f + ' off', 'KeyG', 60, 2000); }
    }
    await act('technique key', 'Tab', 60, 400); await act('light after', 'Mouse0', 60, 800);
    if (fruit === 'seiryu') { await act('full dragon', 'KeyG', 700, 3000); for (const a of ALL.slice(0, 8)) await act('dragon ' + a[0], a[1], a[2], a[3]); }
  }
  return log;
}
async function compare(other, mine) {
  const browser = await chromium.launch(), A = await serve(other), B = await serve(mine); let bad = 0;
  for (const fruit of (process.env.ONLY ? process.env.ONLY.split(',') : FRUITS)) {
    const logs = [];
    for (const S of [A, B]) { const s = await open(browser, S.url, true); logs.push({ log: await play(s.page, fruit), errors: s.errors }); await s.ctx.close(); }
    const [a, b] = logs; let diff = null, pics = 0;
    for (let i = 0; i < Math.max(a.log.length, b.log.length) && !diff; i++) { const x = a.log[i] || {}, y = b.log[i] || {}; for (const k of ['at', 'p', 'e', 'panel', 'c']) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) { diff = `${x.at}: ${k} ${k === 'c' ? '' : JSON.stringify(x[k]).slice(0, 200) + ' / ' + JSON.stringify(y[k]).slice(0, 200)}`; break; } pics++; }
    const hurt = new Set(a.log.flatMap((q) => q.e.filter((e) => e[3] > 0).map((e) => e[0]))), clips = new Set(a.log.map((q) => q.p[5]).filter(Boolean));
    if (diff && process.env.DUMP) for (let i = 0; i < a.log.length; i++) if (a.log[i].c !== b.log[i].c) { fs.writeFileSync('/tmp/work/a.png', Buffer.from(a.log[i].c.split(',')[1], 'base64')); fs.writeFileSync('/tmp/work/b.png', Buffer.from(b.log[i].c.split(',')[1], 'base64')); break; }
    console.log(`${fruit || 'no fruit'}: ${diff ? 'DIFFERENT at ' + diff : 'identical'} (${a.log.length} moments, ${clips.size} different moves seen)${a.errors.length || b.errors.length ? ' ERRORS ' + JSON.stringify([a.errors.slice(0, 3), b.errors.slice(0, 3)]) : ''}`);
    if (process.env.CLIPS) console.log('   ', [...clips].join(' '));
    if (diff || b.errors.length) bad++;
  }
  await browser.close(); A.close(); B.close(); return bad;
}

// ---------- every hook ----------
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const fixture = () => ({ '/fruit-hie.js': path.join(__dirname, 'fixtures', 'fruit-test.js') });
async function hooks() {
  const browser = await chromium.launch(), S = await serve(HERE, fixture()), { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  const ev = (f, a) => page.evaluate(f, a), seen = () => ev(() => ({ ...window.__seen }));
  const tap = async (k, ms = 1200) => { await ev(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; }); if (k === 'm') { await page.mouse.move(900, 360); await page.mouse.down(); await run(60); await page.mouse.up(); } else { await page.keyboard.down(k); await run(60); await page.keyboard.up(k); } await run(ms); };
  const fresh = () => ev(() => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.state = 'move'; p.move = null; p.face = 0; const e = window.GAME.DEV.spawn('brute', p.x + 34, p.y); e.cd = 99; e.state = 'idle'; e.def = { ...e.def, detect: 0 }; });
  await run(1500); await ev(() => { window.__game.player.fruit = null; window.__game.eatFruit('hie'); }); await run(300);
  const foe = () => ev(() => { const e = window.__game.enemies[0]; return e && { hp: e.hp, state: e.state, marks: e.marks && Object.keys(e.marks), holdT: e.holdT, holdCd: e.holdCd }; });
  await fresh(); let was = await foe(); await tap('m', 500); let now = await foe(), s = await seen();
  check('M1: the fruit attacks in place of the weapon', s['attack:light'] === 1 && now.hp < was.hp, JSON.stringify([s, was, now]));
  await fresh(); was = await foe(); await tap('KeyZ', 500); now = await foe(); s = await seen();
  check('a move that runs by itself hits', s.run > 0 && now.hp < was.hp);
  check('a named status holds the enemy', now.marks && now.marks.includes('test_hold') && now.state === 'stagger' && s.drawStatus > 0 && s.statusTick > 0, JSON.stringify(now));
  await tap('KeyZ', 300); const again = await foe(); check('and cannot hold them again at once', again.holdCd > 0 && (again.holdT || 0) < 1, JSON.stringify(again));
  await run(5000); check('a status ends', !(await foe()).marks);
  s = await seen(); check('the keeper hears a request and everybody hears the answer', s['net:ping:keeper:me'] > 0, JSON.stringify(s));
  await fresh(); was = await foe(); await tap('KeyX'); check('a shot of the common kind', (await foe()).hp < was.hp);
  await fresh(); was = await foe(); await tap('KeyC', 2200); check('a zone of the common kind', (await foe()).hp < was.hp);
  await fresh(); await ev(() => { window.__double = 1; }); was = await foe(); await tap('m', 500); const d2 = was.hp - (await foe()).hp; await ev(() => { window.__double = 0; }); await run(1500); await fresh(); was = await foe(); await tap('m', 500); const d1 = was.hp - (await foe()).hp; check('damage can be changed by the fruit', d2 > d1 * 1.6, d1 + ' ' + d2);
  const walk = async () => { await ev(() => { window.GAME.DEV.clear(); window.__game.player.state = 'move'; }); const x = await ev(() => window.__game.player.x); await page.keyboard.down('KeyD'); await run(700); await page.keyboard.up('KeyD'); await run(200); return (await ev(() => window.__game.player.x)) - x; };
  const slow = await walk(); await ev(() => { window.__fast = 1; }); const fast = await walk(); await ev(() => { window.__fast = 0; }); check('speed can be changed by the fruit', fast > slow * 1.2, slow + ' ' + fast);
  const bite = (dodge) => ev((d) => { window.__dodge = d; const p = window.__game.player; p.hp = p.maxHp; p.invuln = 0; p.state = 'move'; const r = window.__game.hitPlayer({ x: p.x - 20, y: p.y, atk: { name: 'swing' } }, 40, 10); return [r, p.maxHp - p.hp]; }, dodge);
  const a = await bite(true), b = await bite(false); check('a blow can be avoided or softened', a[0] === 'dodged' && a[1] === 0 && b[0] === 'hit' && b[1] > 0, JSON.stringify([a, b]));
  await ev(() => { window.__fly = 1; }); await run(300); check('height', (await ev(() => window.__game.player.z)) === 30); await ev(() => { window.__fly = 0; }); await run(1500);
  await ev(() => { window.__veto = 1; }); await tap('KeyX', 100); check('a move can be refused', (await ev(() => window.__game.player.state)) === 'move'); await ev(() => { window.__veto = 0; window.__use = 1; }); await tap('KeyX', 100); s = await seen(); check('a key can do its own thing', s.use > 0 && (await ev(() => window.__game.player.state)) === 'move'); await ev(() => { window.__use = 0; window.__slide = 1; }); await tap('Space', 100); check('dodge can be replaced', (await seen()).dodge > 0); await ev(() => { window.__slide = 0; });
  await tap('KeyG', 200); await tap('Tab', 200); check('the technique key puts the weapon in your hand', (await ev(() => window.__game.player.claw)) === 0); const n = (await seen())['attack:light']; await tap('m', 500); check('and then the weapon attacks', (await seen())['attack:light'] === n); await tap('Tab', 200);
  await ev(() => { window.GAME.DEV.clear(); window.__game.player.state = 'move'; }); await page.keyboard.down('KeyA'); await run(9000); const shore = await ev(() => window.__game.player.x); await ev(() => { window.__floor = 1; }); await run(1500); await page.keyboard.up('KeyA'); await run(200); await ev(() => { window.__floor = 0; });
  check('floor where there is none', (await ev(() => window.__game.player.x)) < shore - 40, shore + ' ' + (await ev(() => window.__game.player.x)));
  await ev(() => { const p = window.__game.player; p.invuln = 0; p.state = 'move'; window.__game.hitPlayer({ x: p.x - 20, y: p.y, atk: { name: 'swing' } }, 1e6, 10); }); await run(300);
  s = await seen(); for (const k of ['tick', 'world', 'under', 'over', 'thing', 'body', 'cast', 'sound', 'floor', 'gear', 'reset']) check('hook ' + k, s[k] > 0);
  check('panel under the abilities', await ev(() => document.querySelector('#fruits .fkit')?.textContent === 'test panel'));
  await page.screenshot({ path: process.env.SHOT || path.join(require('os').tmpdir(), 'fruit-hooks.png') });
  check('no errors in the page', !errors.length, errors.join(' | '));
  await browser.close(); S.close();
}

// ---------- two pirates ----------
async function online(other) {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })), peers = PeerServer({ port: 9123, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9123, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  async function room(root, swap) {
    const S = await serve(root, swap), H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
    const press = async (page, label) => page.evaluate((l) => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes(l)).click(); }, label);
    await press(H.page, 'Open a new room'); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
    await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game && window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1);
    await wait(1500); return { H, J, close: async () => { await H.ctx.close(); await J.ctx.close(); S.close(); } };
  }

  const R = await room(HERE), fs = require('fs');
  await R.H.page.evaluate(() => { const G = __game, p = G.player; G.eatFruit('gomu'); p.mastery.gomu = 1e6; p.level = 100; G.equip('unarmed'); p.tf.gear5 = true; p.gear = 'gear5'; p.gearT = 999; p.x = 560; p.y = 560; p.face = 0; });
  await R.J.page.evaluate(() => { const p = __game.player; p.x = 640; p.y = 660; }); await new Promise((r) => setTimeout(r, 2000));
  const rec = R.J.page.evaluate(async () => { const cv = document.querySelector('#game'), L = [], D = []; let o = performance.now(); const t0 = o; while (performance.now() - t0 < 24000) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); D.push(n - o); o = n; if (D.length % 14 === 0) { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const s = GAME.screen(600, 560); c.getContext('2d').drawImage(cv, Math.max(0, Math.round((s.x - 160) / 2) * 2), Math.max(0, Math.round((s.y - 170) / 2) * 2), 400, 300, 0, 0, 400, 300); L.push(c.toDataURL('image/jpeg', .9)); } } D.sort((a, b) => a - b); return { L, med: D[D.length >> 1], p99: D[Math.floor(D.length * .99)] }; });
  const h = await R.H.page.evaluate(async () => { const G = __game, p = G.player, W = (t) => new Promise((r) => setTimeout(r, t)), O = {}; for (const [set, k, n, t] of [[0, 'KeyZ', 'rocket', 2100], [0, 'KeyX', 'gatling', 3700], [0, 'KeyC', 'bajrang', 5000], [1, 'KeyZ', 'whip', 1500], [1, 'KeyX', 'stamp', 1800], [1, 'KeyC', 'cymbal', 1900], [2, 'KeyZ', 'mole', 1900], [2, 'KeyX', 'bolt', 1900], [2, 'KeyC', 'gigant', 2200]]) { GAME.DEV.clear(); const e = GAME.DEV.spawn('brute', 650, 560); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; p.st = 999; p.hp = p.maxHp; p.gearT = 999; p.g5 = set; p.fcd = [0, 0, 0]; p.x = 560; p.y = 560; p.face = 0; await W(60); dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k })); await W(50); dispatchEvent(new KeyboardEvent('keyup', { code: k, key: k })); await W(t); O[n] = Math.round(9000 - e.hp); } return O; });
  const r = await rec; console.log('damage', JSON.stringify(h), 'median', r.med, 'p99', r.p99, 'frames', r.L.length); fs.mkdirSync('/tmp/sn/on_hair', { recursive: true }); r.L.forEach((q, i) => fs.writeFileSync(`/tmp/sn/on_hair/${String(i).padStart(3, '0')}.jpg`, Buffer.from(q.split(',')[1], 'base64')));
  console.log('errors', JSON.stringify([R.H.errors, R.J.errors])); process.exit();
}
online().catch((e) => { console.error(e); process.exit(1); });
