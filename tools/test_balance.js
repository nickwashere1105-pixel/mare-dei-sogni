// node tools/test_balance.js — the weapon damage system: the order of the weapons, what Devil Fruits build on, the limit on plain blows, and timed fights
// with every fighting style at several levels. Needs Node and Playwright with Chromium. LEVELS=1,30 picks levels, STYLES=twin,santoryu picks styles.
//   node tools/test_balance.js <folder>   also compares with the copy in <folder> (a worktree of the version before): fruit damage and saves must match
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), OTHER = process.argv[2];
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
const weapons = (page) => page.evaluate(() => Object.values(ITEMS.DB).filter((d) => d.cat === 'weapon').map((d) => { const b = window.GAME.weaponBuild(d); return { id: d.id, kind: d.kind, rarity: d.rarity, dmg: d.dmg, scale: JSON.stringify(d.scale), atk: b.atk, old: b.old === undefined ? b.atk : b.old }; }));

// [style, main, off, third]
const BUILDS = [
  ['oneblade', 'wado'], ['oneblade', 'yubashiri'], ['oneblade', 'durandal'], ['katana', 'enma'], ['twin', 'wado', 'kitetsu'], ['santoryu', 'wado', 'kitetsu', 'shusui'], ['santoryu', 'enma', 'habakiri', 'shodaikitetsu'], ['twin', 'enma', 'habakiri'], ['heavy', 'ragnir'], ['heavy', 'yoru'], ['heavy', 'hassaikai'], ['heavy', 'dosunhammer'],
  ['thrust', 'jitte'], ['thrust', 'onitake'], ['thrust', 'nonosama'], ['thrust', 'sabopipe'], ['thrust', 'kumadoristaff'], ['thrust', 'climatact'], ['thrust', 'murakumogiri'], ['thrust', 'mogura'], ['thrust', 'daisenso'],
  ['bare', 'unarmed'], ['boxer', 'ironfist'], ['bruiser', 'unarmed'], ['flow', 'unarmed'], ['counter', 'unarmed'], ['guardd', 'jitte'], ['tidefist', 'unarmed'],
];
const equip = (page, [, main, off, third]) => page.evaluate(([main, off, third]) => { const g = window.GAME; for (const [slot, id] of [['main', main], ['off', off], ['third', third]]) { if (!id || id === 'unarmed') { g.equipSlot(slot, null); continue; } const e = g.inv.items.find((x) => x.id === id) || g.inv.add(id); if (!e) throw new Error('no item ' + id); g.equipSlot(slot, e.uid); } const p = window.__game.player; return `${p.wb.kind} ${p.wb.atk}`; }, [main, off, third]);
// one fight: the pirate stays in reach and presses one button again and again. the pirate cannot die, so every attack the enemy starts is counted
const fight = (page, kind, button) => page.evaluate(([kind, button]) => {
  const g = window.__game, G = window.GAME, p = g.player, cv = document.querySelector('canvas');
  G.DEV.clear(); G.DEV.refill(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, combo: 0, exhausted: false, vx: 0, vy: 0, reload: 0 }); p.maxHp = p.hp = 1e7;
  G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); G.DEV.spawn(kind, p.x + 24, p.y); const e = g.enemies.at(-1); e.cd = 0; p.face = 0; p.lock = e;
  let t = 0, blows = 0, attacks = 0, last = '', hp = e.maxHp, worst = 0;
  for (; t < 60000 && e.alive; t += 50) {
    cv.dispatchEvent(new MouseEvent(t % 100 ? 'mouseup' : 'mousedown', { bubbles: true, button, clientX: 900, clientY: 360 }));
    window.__run(50);
    if (e.hp < hp) { blows++; worst = Math.max(worst, (hp - e.hp) / e.maxHp); hp = e.hp; }
    if (e.state !== last) { if (e.state === 'attack') attacks++; last = e.state; }
    if (e.alive && Math.hypot(e.x - p.x, e.y - p.y) > 30 && !p.wb.prof.ranged) G.DEV.put(p, e.x - 22, e.y);
    p.lock = e; p.hp = p.maxHp;
  }
  cv.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button })); window.__run(800);
  return { secs: e.alive ? null : t / 1000, blows, attacks, worst: Math.round(worst * 100) };
}, [kind, button]);

async function order() {
  const S = await serve(HERE), { page, ctx, errors } = await open(S.url);
  const W = await weapons(page), rank = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythical: 5 };
  const inverted = [], lower = [];
  for (const a of W) for (const b of W) if (a.kind === b.kind && a.scale === b.scale && a.dmg > b.dmg && a.atk < b.atk) inverted.push(a.id + '<' + b.id);
  for (const a of W) for (const b of W) if (a.kind === b.kind && rank[a.rarity] >= 4 && rank[b.rarity] <= 2 && a.atk < b.atk) lower.push(a.id + '<' + b.id);
  check('within a family, the stronger weapon on paper stays stronger (same attributes)', !inverted.length, inverted.join(' '));
  check('every legendary and mythical weapon is at least as strong as every rare one of its family', !lower.length, lower.join(' '));
  check('no errors on the page', !errors.length, errors.join(' | ')); await ctx.close(); S.close();
}

async function against() {
  // fruit attacks: the clip and the attack number every move starts with, in every form, bare-handed and with a sword
  const read = async (root) => {
    const S = await serve(root), { page, ctx, errors } = await open(S.url); const out = {};
    for (const L of [1, 30]) {
      await levelTo(page, L);
      const r = await page.evaluate(() => {
        const g = window.__game, G = window.GAME, p = g.player, got = {}, cv = document.querySelector('canvas');
        const ev = (type, code) => (code.startsWith('Mouse') ? cv.dispatchEvent(new MouseEvent(type === 'keydown' ? 'mousedown' : 'mouseup', { bubbles: true, button: +code[5], clientX: 900, clientY: 360 })) : window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })));
        for (const fruit of Object.keys(COMBAT.FRUITS)) for (const weapon of ['unarmed', 'wado']) for (const form of ['', 'hybrid', 'dragon', 'gear2']) {
          if ((form === 'gear2' && fruit !== 'gomu') || (form === 'hybrid' && !COMBAT.FRUITS[fruit].hybrid) || (form === 'dragon' && !COMBAT.FRUITS[fruit].full)) continue;
          for (const code of ['Mouse0', 'Mouse2', 'KeyZ', 'KeyX', 'KeyC']) {
            G.DEV.clear(); G.DEV.refill(); p.fruit = null; g.eatFruit(fruit); g.equip(weapon);
            Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, combo: 0, exhausted: false, gear: form === 'gear2' ? 'gear2' : null, gearT: 999, form: form === 'hybrid' || form === 'dragon' ? form : null, fcd: [0, 0, 0], z: 0, reload: 0, face: 0 });
            G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); window.__run(50);
            ev('keydown', code); window.__run(34); const m = p.move, plainWeapon = m && m.atk === undefined && !m.fruit && !m.kit && !p.gear;
            if (m && !plainWeapon) got[`${fruit} ${form || 'human'} ${weapon} ${code}`] = [m.clip, m.atk ?? (p.wb.old ?? p.wb.atk)];
            ev('keyup', code); window.__run(200);
          }
        }
        return got;
      });
      for (const k in r) out[`L${L} ${k}`] = r[k];
    }
    const w = await weapons(page);
    await ctx.close(); S.close(); return { out, w, errors };
  };
  const a = await read(OTHER), b = await read(HERE), keys = [...new Set([...Object.keys(a.out), ...Object.keys(b.out)])];
  const diff = keys.filter((k) => JSON.stringify(a.out[k]) !== JSON.stringify(b.out[k]));
  check(`fruit attacks start with the same numbers as before (${keys.length} moves)`, keys.length > 100 && !diff.length, diff.slice(0, 8).map((k) => `${k}: ${JSON.stringify(a.out[k])} → ${JSON.stringify(b.out[k])}`).join('; '));
  check('the old attack number is the one from before, weapon by weapon', a.w.every((q) => b.w.find((x) => x.id === q.id).old === q.atk));
  check('no errors in either copy', !a.errors.length && !b.errors.length, a.errors.concat(b.errors).join(' | '));
  // a save made by the version before opens with the same level, things and money
  const A = await serve(OTHER), B = await serve(HERE), one = await open(A.url);
  await levelTo(one.page, 20);
  const state = (page) => page.evaluate(() => { const G = window.GAME; return JSON.stringify([G.level(), G.inv.items.map((i) => [i.id, i.up || 0]), G.inv.equip, G.A]); });
  await one.page.evaluate(() => { const g = window.__game, G = window.GAME; g.equip('enma'); G.save(); window.__run(2000); });
  const before = await state(one.page), store = await one.page.evaluate(() => Object.entries(localStorage)); await one.ctx.close(); A.close();
  const ctx = await browser.newContext(), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(INIT); await page.addInitScript((s) => { for (const [k, v] of s) localStorage.setItem(k, v); }, store); await page.goto(B.url);
  for (let i = 0; i < 200 && !(await page.evaluate(() => !!window.__game)); i++) { await page.evaluate(() => window.__run && window.__run(100)); await new Promise((q) => setTimeout(q, 100)); }
  const after = await state(page);
  check('a save from before loads unchanged', before === after && !errors.length, before + ' ≠ ' + after + errors.join(' | '));
  await ctx.close(); B.close();
}

// every weapon's special moves (F, and Y where it has one), each used once on a healthy Marine
async function specials() {
  const S = await serve(HERE), over = [], rows = [], errs = [];
  for (const style of ['oneblade', 'heavy', 'thrust', 'boxer', 'flint', 'rifle', 'sling', 'twin', 'santoryu', 'katana', 'bruiser', 'flow', 'counter', 'guardd', 'tidefist', 'bare']) {
    const { page, ctx, errors } = await open(S.url, style);
    const list = await page.evaluate((style) => { const two = { twin: 2, santoryu: 3 }[style], W = Object.values(ITEMS.DB).filter((d) => d.cat === 'weapon'); const kinds = { oneblade: ['katana', 'cutlass'], heavy: ['greatsword'], thrust: ['staff', 'spear'], boxer: ['knuckles', 'daggers'], flint: ['pistol'], rifle: ['rifle'], sling: ['slingshot'] }[style]; if (two) return [['wado', 'kitetsu', two > 2 ? 'shusui' : null]]; if (!kinds) return [[style === 'katana' ? 'enma' : 'unarmed']]; return W.filter((d) => kinds.includes(d.kind)).map((d) => [d.id]); }, style);
    for (const L of [1, 10, 20, 25, 30, 40, 50]) {
      await levelTo(page, L);
      for (const [main, off, third] of list) {
        await equip(page, [style, main, off, third]);
        for (const code of ['KeyF', 'KeyY']) {
          const r = await page.evaluate((code) => {
            const g = window.__game, G = window.GAME, p = g.player;
            G.DEV.clear(); G.DEV.refill(); window.__run(1500); G.DEV.clear(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, combo: 0, exhausted: false, vx: 0, vy: 0, reload: 0, wcd: {} }); p.maxHp = p.hp = 1e7;
            G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); G.DEV.spawn('marine', p.x + 30, p.y); const e = g.enemies.at(-1); e.def = { ...e.def, detect: 0, speed: 0 }; e.wander = 1e9; e.wm = false; p.face = 0; p.lock = e; window.__run(50);
            window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); window.__run(50); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
            const m = p.move; if (!m || (m.type !== 'skill' && m.type !== 'skill2')) return null;
            let burnt = false; for (let t = 0; t < 5000; t += 50) { p.hp = p.maxHp; window.__run(50); if (e.burnT > 0) burnt = true; }
            return { share: Math.round(100 * (e.maxHp - Math.max(0, e.hp)) / e.maxHp), dead: !e.alive, burnt }; // a burn that finishes the last tenth is not a blow
          }, code);
          if (r) { rows.push({ style, main, L, key: code.slice(3), ...r }); if (r.dead && L <= 10 && r.share > 95 && !r.burnt) over.push(`${main} ${code.slice(3)} L${L}`); }
        }
      }
    }
    errs.push(...errors); await ctx.close();
  }
  S.close();
  for (const L of [1, 10, 20, 25, 30, 40, 50]) { const R = rows.filter((r) => r.L === L); console.log(`specials at level ${L}: ${R.length} used, ${R.filter((r) => r.share > 0).length} landed, ${R.filter((r) => r.dead).length} felled a healthy Marine${L > 10 ? ': ' + R.filter((r) => r.dead).map((r) => r.main + ' ' + r.key).join(', ') : ''}`); }
  const n = [1, 10, 20, 25, 30, 40, 50].map((L) => rows.filter((r) => r.L === L && r.dead && !r.burnt).length);
  check('the number of special moves that fell a healthy Marine grows step by step, never more than half of all within five levels', n.every((v, i) => !i || v >= n[i - 1] - 2) && n.every((v, i) => !i || (v - n[i - 1]) / ([1, 10, 20, 25, 30, 40, 50][i] - [1, 10, 20, 25, 30, 40, 50][i - 1]) * 5 <= (n.at(-1) - n[0]) / 2), JSON.stringify(n));
  check('up to level 10 no special move fells a healthy ordinary enemy at once', rows.length > 100 && !over.length, over.join(', '));
  check('no errors using the special moves', !errs.length, errs.slice(0, 5).join(' | '));
}

async function fights() {
  const S = await serve(HERE), levels = (process.env.LEVELS || '1,10,25,30').split(',').map(Number), only = process.env.STYLES && process.env.STYLES.split(',');
  const rows = [], errs = [];
  for (const b of BUILDS) {
    if (only && !only.includes(b[0])) continue;
    const { page, ctx, errors } = await open(S.url, b[0]);
    for (const L of levels) {
      await levelTo(page, L); const held = await equip(page, b);
      for (const [kind, button] of [['marine', 0], ['marine', 2], ['rogue', 0], ['brute', 0], ['varga', 0]]) rows.push({ build: b.join(' '), held, L, kind, how: button ? 'heavy' : 'light', ...(await fight(page, kind, button)) });
      console.error(b.join(' '), 'level', L, held);
    }
    errs.push(...errors); await ctx.close();
  }
  S.close();
  console.log('\nbuild | level | enemy | button | seconds | blows | enemy attacks | biggest blow %');
  for (const r of rows) console.log(`${r.build} (${r.held}) | ${r.L} | ${r.kind} | ${r.how} | ${r.secs === null ? '>60' : r.secs} | ${r.blows} | ${r.attacks} | ${r.worst}`);
  const early = rows.filter((r) => r.L <= 10 && (r.kind === 'marine' || r.kind === 'rogue'));
  check('up to level 10 no plain blow takes more than 65% of an ordinary enemy', early.every((r) => r.worst <= 66), JSON.stringify(early.filter((r) => r.worst > 66)));
  const ordinary = rows.filter((r) => r.kind === 'marine' || r.kind === 'rogue');
  check('at no level does one plain blow fell a healthy ordinary enemy', ordinary.every((r) => r.blows > 1 && r.worst <= 86), JSON.stringify(ordinary.filter((r) => r.blows < 2 || r.worst > 86)));
  check('an ordinary enemy in reach starts at least one attack before it falls, under light attacks', ordinary.filter((r) => r.how === 'light').every((r) => r.attacks >= 1), ordinary.filter((r) => r.how === 'light' && !r.attacks).map((r) => r.build + ' L' + r.L + ' ' + r.kind).join(', '));
  check('every build lands blows', rows.every((r) => r.blows > 0), JSON.stringify(rows.filter((r) => !r.blows)));
  check('no errors in the fights', !errs.length, errs.join(' | '));
}

(async () => {
  browser = await chromium.launch();
  await order(); if (OTHER) await against(); if (!process.env.NOSPECIALS) await specials(); if (!process.env.NOFIGHTS) await fights();
  await browser.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
})();
