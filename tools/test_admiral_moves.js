// node tools/test_admiral_moves.js — Kizaru's three kicks and short step, in a headless browser with a clock and dice of its own. SHOTS=dir saves pictures of the kicks
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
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


async function main() {
  const browser = await chromium.launch(), S = await serve(HERE), H = await open(browser, S.url, true), P = H.page, run = (ms) => P.evaluate((ms) => window.__run(ms), ms);
  await P.evaluate(() => window.__game.travel(window.GROVE13.ID)); await run(3000);
  await P.evaluate(() => { window.ADMIRAL.start(true); window.ADMIRAL.dev.phase(1); }); await run(500);
  check('the fight is on', await P.evaluate(() => window.ADMIRAL.running && !!window.ADMIRAL.boss()));
  // the pirate cannot die; he stands `d` to the east of the boss, both in the middle of the square
  const place = (d) => P.evaluate((d) => { const p = window.__game.player, e = window.ADMIRAL.boss(), X = window.GROVE13.DATA; p.maxHp = p.hp = 1e7; e.x = X.x - d / 2; e.y = X.y; p.x = e.x + d; p.y = X.y; p.vx = p.vy = 0; e.safe = p.safe = null; }, d);
  for (const phase of [1, 2, 3]) {
    const last = new Set();
    for (let n = 0; n < (phase === 1 ? 3 : 10); n++) {
      await P.evaluate((k) => { window.ADMIRAL.dev.phase(k); }, phase); await run(300); await place(50);
      const got = await P.evaluate(() => { const A = window.ADMIRAL, seen = new Map(); A.dev.move('chain'); let t = 0; while (t < 3.2) { for (const s of A.S.strikes) if (!seen.has(s.i)) seen.set(s.i, { born: t, wu: s.wu, parry: !!s.parry }); window.__run(1000 / 60); t += 1 / 60; } return [...seen.values()]; });
      const hits = got.map((q) => q.born + q.wu), gaps = hits.slice(1).map((v, i) => +(v - hits[i]).toFixed(2));
      if (got.length !== 3 || got.map((q) => q.parry).join() !== 'false,false,true' || !gaps.every((v) => v > .42)) { check(`phase ${phase}: three kicks, only the last can be parried, more than the grace time apart`, false, JSON.stringify([got, gaps])); break; }
      last.add(got[2].wu.toFixed(2));
    }
    // phase 3 shortens every warning as time goes, so only its two lengths are counted
    check(`phase ${phase}: the last kick is ${phase === 1 ? 'never late' : 'sometimes late'}`, phase === 1 ? [...last].join() === '0.55' : phase === 2 ? [...last].sort().join() === '0.55,0.85' : last.size >= 2, [...last].join());
  }
  // far away in phase 2: he closes in with a step, sliding, not jumping
  await P.evaluate(() => window.ADMIRAL.dev.phase(2)); await run(300); await place(200);
  const slid = await P.evaluate(() => { const e = window.ADMIRAL.boss(), p = window.__game.player; e.b.cast = null; e.b.evT = 0; e.b.gapT = 2; e.b.blinkT = 9; const from = Math.hypot(p.x - e.x, p.y - e.y); let x = e.x, y = e.y, jump = 0, slides = 0; for (let i = 0; i < 20; i++) { window.__run(1000 / 60); if (e.b.slide) slides++; jump = Math.max(jump, Math.hypot(e.x - x, e.y - y)); x = e.x; y = e.y; } return { gain: from - Math.hypot(p.x - e.x, p.y - e.y), jump, slides }; });
  check('a short step brings him closer, without a jump', slid.gain > 45 && slid.jump < 12 && slid.slides > 5, JSON.stringify(slid));
  // every phase left to itself for a while
  const used = new Set();
  for (const phase of [1, 2, 3]) {
    await P.evaluate((n) => window.ADMIRAL.dev.phase(n), phase); await place(70);
    for (let i = 0; i < 120; i++) { const k = await P.evaluate(() => { window.__game.player.hp = 1e7; window.__run(250); const e = window.ADMIRAL.boss(); return e && e.b.hist[0]; }); used.add(k); }
  }
  check('he uses the kicks on his own', used.has('chain'), [...used].join());
  if (process.env.SHOTS) { await P.evaluate(() => window.ADMIRAL.dev.phase(1)); await run(3000); await place(60); await P.evaluate(() => window.ADMIRAL.dev.move('chain')); let t = 0; for (const [n, at] of [['kick1', 420], ['kick2', 640], ['kick3', 1200], ['high', 1800]]) { await run(at - t); t = at; await P.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); } }
  check('no errors on the page', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
