// node tools/test_kitchen.js — the cook’s dishes and the doctor’s potions, played in a real browser by a clockwork player. Needs Node and Playwright with Chromium.
// node tools/test_kitchen.js online — two browsers in one room: a guest cooks, the host keeps the record. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
// FILM=/some/folder keeps a frame of the game 20 times a second.
'use strict';
const path = require('path'), fs = require('fs');
const { start } = require('./test_ope.js');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
// the player in the page: looks at the game once a frame and presses what a person would. skill 1 = as well as it can be done, 0 = nothing at all
const BOT = (skill) => {
  const down = (code) => dispatchEvent(new KeyboardEvent('keydown', { code })), up = (code) => dispatchEvent(new KeyboardEvent('keyup', { code })), tap = (code) => { down(code); up(code); };
  let held = null, n = 0, key = 0; const hold = (c) => { if (held === c) return; if (held) up(held); held = c; if (c) down(c); };
  window.__bot = () => {
    const S = KITCHEN.play; if (!SHIPUI.isOpen || SHIPUI.state.page !== 'minigame') return hold(null); n++;
    if (S.mode === 'intro') { hold(null); if (S.t > .9) tap('Enter'); return; } if (S.mode === 'score') { hold(null); if (S.t > 1.4) tap('Enter'); return; } if (S.mode !== 'play' || !skill) return hold(null);
    const id = ['chop', 'fire', 'toss', 'order', 'pour', 'stir'][(S.role === 'cook' ? 0 : 3) + S.stage], q = S.g;
    if (id === 'chop') { const e = q.L.find((e) => e.s == null && Math.abs(e.x - q.KX) < 75); if (e && e.x - q.KX < (e.v / 60) * (skill < 1 && n % 3 === 0 ? 2.6 : .5)) tap('Space'); }
    if (id === 'fire') hold(q.heat + q.v * .22 < q.band ? 'Space' : null);
    if (id === 'toss') { const f = q.food, x = f ? f.x1 + (skill < 1 && q.n === 3 ? 60 : 0) : q.px; hold(x > q.px + 14 ? 'KeyD' : x < q.px - 14 ? 'KeyA' : null); }
    if (id === 'order') { if (q.t >= q.seq.length * .72 + .2 && !q.end && n % 30 === 0) { const want = q.seq[q.L.length]; tap('Digit' + (1 + (skill < 1 && q.L.length === 3 ? (want + 1) % 5 : want))); } }
    if (id === 'pour') { const line = q.lines[q.i] - (skill < 1 && q.i === 1 ? .06 : 0); hold((q.state === 'ready' || q.state === 'pour') && q.fill + q.flow * q.flow / 4.8 < line ? 'Space' : null); }
    if (id === 'stir') { const want = (q.lo + q.hi) / 2, every = Math.round(60 / (want * 4)); if (n % every === 0) { tap(['KeyW', 'KeyD', 'KeyS', 'KeyA'][key % 4]); key++; } }
  };
};
async function frame(T, k = 1) { for (let i = 0; i < k; i++) { await T.page.evaluate(() => { window.__bot && window.__bot(); window.__run(1000 / 60); }); } }
async function play(T, film, until = () => true) {
  const page = T.page; let i = 0, shot = 0;
  for (; i < 60 * 150; i++) {
    await frame(T);
    if (film && i % 3 === 0) await page.screenshot({ path: path.join(film, String(shot++).padStart(5, '0') + '.png') });
    if (i % 30 === 0 && (await page.evaluate(() => KITCHEN.play.mode === 'result' && KITCHEN.play.result.ok != null))) break;
  }
  if (film) for (let k = 0; k < 60; k++) { await frame(T, 3); await page.screenshot({ path: path.join(film, String(shot++).padStart(5, '0') + '.png') }); }
  else await frame(T, 30);
  return page.evaluate(() => ({ ...KITCHEN.play.result, item: KITCHEN.play.result && KITCHEN.play.result.item.id, scores: KITCHEN.play.scores }));
}
const stock = (T, id) => T.page.evaluate((k) => window.GAME.inv.count(k), id);
async function open(T, role, recipe) {
  await T.page.evaluate(([role, recipe]) => { SHIPUI.close(); window.GAME.profession = () => role; const r = SHIP.RECIPES.find((v) => v.id === recipe); for (const [k, n] of Object.entries(r.cost)) { const have = window.GAME.inv.count(k); if (have < n) window.GAME.inv.add(k, n - have); } SHIPUI.open('craft', r.where); SHIPUI.state.sel = recipe; SHIPUI.render(); }, [role, recipe]); await T.run(300);
}
async function main() {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  await ev(`(${BOT})(process.env_skill)`.replace('process.env_skill', process.env.FILM ? '.9' : '1')); await ev(() => window.GAME.DEV.clear());
  const FILM = process.env.FILM, sub = (n) => { if (!FILM) return null; const d = path.join(FILM, n); fs.mkdirSync(d, { recursive: true }); return d; };
  // who may
  await open(T, 'sword', 'chef_pasta'); check('a swordsman cannot start the cook’s dish', await ev(() => !SHIPUI.root.querySelector('[data-a=play]') && /Only the cook/.test(SHIPUI.root.querySelector('.side').textContent)));
  await open(T, 'doc', 'chef_pasta'); check('nor can the doctor', await ev(() => !SHIPUI.root.querySelector('[data-a=play]')));
  await open(T, 'cook', 'brew_strength'); check('the cook cannot brew', await ev(() => !SHIPUI.root.querySelector('[data-a=play]') && /Only the doctor/.test(SHIPUI.root.querySelector('.side').textContent)));
  const refused = await ev(() => { const d = CREWSHIP.doc, r = SHIPCORE.run(d, { pid: CREWSHIP.me.pid }, { r: 'x1', t: 'craft', id: 'chef_pasta', grade: 's', prof: 'doc', pay: SHIP.RECIPES.find((v) => v.id === 'chef_pasta').cost ? Object.entries(SHIP.RECIPES.find((v) => v.id === 'chef_pasta').cost) : [] }); return r.a; });
  check('the record refuses the wrong role too', !refused.ok && /Only the cook/.test(refused.why), JSON.stringify(refused));
  // without ingredients the button is off
  await open(T, 'cook', 'chef_pizza'); await ev(() => { for (const e of [...window.GAME.inv.items]) if (e.id === 'flour') window.GAME.inv.remove(e.uid, e.qty); SHIPUI.render(); }); check('no flour, no pizza', await ev(() => SHIPUI.root.querySelector('[data-a=play]').disabled));
  // the whole list opens for its own role
  check('eight dishes and eight potions', await ev(() => SHIP.RECIPES.filter((r) => r.role === 'cook').length === 8 && SHIP.RECIPES.filter((r) => r.role === 'doc').length === 8));
  // leaving before the start costs nothing
  await open(T, 'cook', 'chef_pasta'); const flour = await stock(T, 'flour'); await ev(() => SHIPUI.root.querySelector('[data-a=play]').click()); await run(400); await T.key('Escape'); await run(300);
  check('Esc before the start goes back and uses nothing', (await ev(() => SHIPUI.state.page)) === 'craft' && (await stock(T, 'flour')) === flour);
  for (const [role, recipe, base, count, ingredient, film] of [['cook', 'chef_pasta', 'pasta', 4, 'flour', 'cook'], ['doc', 'brew_strength', 'strength', 2, 'mushroom', 'potion']]) {
    await open(T, role, recipe); const before = await stock(T, ingredient); await ev(() => SHIPUI.root.querySelector('[data-a=play]').click()); await run(400);
    const r = await play(T, sub(film));
    check(`${role}: played well gives grade S or A (${r.score})`, r.ok && ['s', 'a'].includes(r.g), JSON.stringify(r));
    check(`${role}: ${count} of that grade in the bag`, (await stock(T, base + '_' + r.g)) === count, String(await stock(T, base + '_' + r.g)));
    check(`${role}: the ingredients are used`, (await stock(T, ingredient)) < before);
    if (FILM) { await ev(() => SHIPUI.close()); await run(1000); continue; }
    await run(1000);
    await T.key('Enter'); await run(400); check(`${role}: back at the list`, (await ev(() => SHIPUI.state.page)) === 'craft');
    await ev(() => SHIPUI.close());
  }
  if (FILM) return done(T);
  // hands off: the lowest grade, still served
  await ev('__bot = null'); await ev(`(${BOT})(0)`);
  for (const [role, recipe, base] of [['cook', 'chef_ramen', 'ramen'], ['doc', 'brew_antidote', 'antidote']]) { await open(T, role, recipe); await ev(() => SHIPUI.root.querySelector('[data-a=play]').click()); await run(400); const r = await play(T); check(`${role}: doing nothing gives grade C (${r.score})`, r.ok && r.g === 'c' && (await stock(T, base + '_c')) > 0, JSON.stringify(r)); await ev(() => SHIPUI.close()); }
  // closing the window in the middle serves what there is
  await ev(`(${BOT})(1)`); await open(T, 'cook', 'chef_tart'); await ev(() => SHIPUI.root.querySelector('[data-a=play]').click()); await run(200); await frame(T, 200); await ev(() => SHIPUI.close()); await run(300);
  check('a closed window serves what was made', (await stock(T, 'tart_c')) + (await stock(T, 'tart_b')) === 4);
  // eating and drinking
  await ev(() => SHIPUI.close()); await run(300); await ev(() => window.GAME.DEV.clear());
  await ev(() => { window.GAME.inv.add('pizza_s', 1); window.GAME.inv.add('strength_a', 1); window.GAME.inv.add('mending_a', 1); window.GAME.inv.add('panacea_a', 1); });
  const eat = async (id) => { await ev((id) => { const p = window.__game.player; p.state = 'move'; window.GAME.equipSlot('q2', window.GAME.inv.items.find((x) => x.id === id).uid); }, id); await run(100); await T.key('Digit2'); await run(2500); return ev(() => ({ b: window.__game.player.buffs, hp: window.__game.player.hp, max: window.__game.player.maxHp, poison: window.__game.player.poison })); };
  await ev(() => { window.__game.player.state = 'move'; window.__game.player.hp = 10; }); let s = await eat('pizza_s'); check('a meal of grade S: its strength for a while', s.b.meal && s.b.meal.atk > 1.12 && s.hp > 10, JSON.stringify(s));
  s = await eat('strength_a'); check('a potion works beside the meal', s.b.meal && s.b.potion && Math.abs(s.b.potion.atk - 1.12) < 1e-9, JSON.stringify(s));
  await ev(() => { window.__game.player.hp = 10; }); s = await eat('mending_a'); check('Mending Serum heals little by little, and takes the place of the last potion', s.b.potion && s.b.potion.regen > 0 && !s.b.potion.atk && s.hp > 10 && s.hp < s.max, JSON.stringify(s));
  await ev(() => { window.__game.player.poison = 5; }); s = await eat('panacea_a'); check('Panacea cures poison', !(s.poison > 0), JSON.stringify(s));
  await done(T);
}
async function done(T) { check('no errors on the page', !T.errors.length, T.errors.join(' | ')); await T.close(); console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; }
// a guest is the cook: the game is played on their machine, the record of the host takes the ingredients and hands out the dish
async function online() {
  const http = require('http'), { chromium } = require('playwright'), HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }, wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9126, host: '127.0.0.1', path: '/' });
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((q) => s.listen(0, '127.0.0.1', q));
  const url = `http://127.0.0.1:${s.address().port}/game.html`, browser = await chromium.launch();
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9126, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(url); await page.waitForFunction(() => window.__game); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent.trim());
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(2000);
  for (const P of [H, J]) await P.page.evaluate(() => { document.querySelector('#menu') && window.__game.menu.open && window.GAME.openMenu(null); window.__game.travel('ship-mid'); });
  await wait(2500);
  await J.page.waitForFunction(() => CREWSHIP.guest && CREWSHIP.doc.crew[CREWSHIP.me.pid], null, { timeout: 30000 });
  // the flour is in the crew hold (the host put it there), the rest in the guest’s bag
  const cost = await J.page.evaluate(() => SHIP.RECIPES.find((r) => r.id === 'chef_pasta').cost);
  await H.page.evaluate((n) => { window.GAME.inv.add('flour', n); return CREWSHIP.ask({ t: 'put' }, { pay: { flour: n } }); }, cost.flour); await wait(1500);
  await J.page.evaluate(`(${BOT})(1)`); await J.page.evaluate((cost) => { window.GAME.profession = () => 'cook'; for (const [k, n] of Object.entries(cost)) if (k !== 'flour') window.GAME.inv.add(k, n); SHIPUI.open('craft', 'stove'); SHIPUI.state.sel = 'chef_pasta'; SHIPUI.render(); window.__iv = setInterval(() => window.__bot(), 16); }, cost); await wait(1000);
  await J.page.evaluate(() => SHIPUI.root.querySelector('[data-a=play]').click());
  await J.page.waitForFunction(() => KITCHEN.play.mode === 'result' && KITCHEN.play.result.ok != null, null, { timeout: 180000 });
  const r = await J.page.evaluate(() => ({ ok: KITCHEN.play.result.ok, g: KITCHEN.play.result.g, score: KITCHEN.play.result.score, say: KITCHEN.play.result.say, n: window.GAME.inv.count(KITCHEN.play.result.item.id), egg: window.GAME.inv.count('egg') })); await wait(1500);
  const hold = await H.page.evaluate(() => CREWSHIP.doc.hold.flour || 0);
  check(`a guest cooks in the host’s galley (${r.score}, grade ${r.g})`, r.ok && r.n === 4, JSON.stringify(r));
  check('the flour came out of the crew hold of the host, the eggs out of the guest’s bag', hold === 0 && r.egg === 0, JSON.stringify([hold, r]));
  const no = await J.page.evaluate(() => CREWSHIP.ask({ t: 'craft', id: 'brew_strength', n: 1, grade: 's', prof: 'cook' })); check('the host refuses a cook who tries to brew', !no.ok && /Only the doctor/.test(no.why), JSON.stringify(no));
  check('no errors on either page', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].join(' | '));
  await browser.close(); s.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
module.exports = { BOT, play, frame };
if (require.main === module) (process.argv[2] === 'online' ? online : main)().catch((e) => { console.error(e); process.exit(1); });
