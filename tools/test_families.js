// node tools/test_families.js — weapon families and fighting styles (families.js): the style technique, the katana's keen edge, Ittoryu, Iai and the weapons with a gift.
//   PEER_DIR=/path/with/node_modules node tools/test_families.js online   two browsers in one room: a guest's technique and keen cut on the host (needs the npm package `peer`)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(HERE, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() }));
});
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const wait = (ms) => new Promise((q) => setTimeout(q, ms));
let browser;
async function open(url, style) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  if (style) await page.addInitScript((s) => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: s, attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } })), style);
  await page.goto(url); await page.waitForFunction(() => !!window.__game);
  await wait(500);
  return { page, ctx, errors };
}
const equip = (page, main, off, third) => page.evaluate(([main, off, third]) => { const G = window.GAME; for (const [slot, id] of [['main', main], ['off', off], ['third', third]]) { if (!id) { G.equipSlot(slot, null); continue; } const e = G.inv.items.find((x) => x.id === id) || G.inv.add(id); G.equipSlot(slot, e.uid); } }, [main, off, third]);
// a fresh pirate and one quiet, very tough enemy just in front
const scene = (page, kind = 'brute', at = 22) => page.evaluate(([kind, at]) => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.clear(); G.DEV.refill(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, parryT: 0, counterT: 0, exhausted: false, vx: 0, vy: 0, blocking: false, face: 0, combo: 0, tcd: 0, keen: 0, rest: 0, wcd: {} }); p.maxHp = p.hp = 1e6; G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); G.DEV.spawn(kind, p.x + at, p.y); const e = g.enemies.at(-1); e.hp = e.maxHp = 1e6; e.def = { ...e.def, detect: 0, speed: 0 }; e.state = 'idle'; e.wander = 1e9; e.wm = false; p.lock = e; }, [kind, at]);
const press = async (page, k) => { await page.keyboard.down(k); await wait(60); await page.keyboard.up(k); await wait(40); };
const click = async (page, button = 'left') => { await page.mouse.move(900, 360); await page.mouse.down({ button }); await wait(60); await page.mouse.up({ button }); };
const move = (page) => page.evaluate(() => { const m = window.__game.player.move; return m && { clip: m.clip, type: m.type, name: m.name, draw: m.draw || 0, stam: m.stam }; });
const dealt = (page) => page.evaluate(() => 1e6 - window.__game.enemies.at(-1).hp);

async function main() {
  browser = await chromium.launch(); const S = await serve();
  { // Ittoryu
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    await equip(page, 'wado'); await scene(page); await press(page, 'KeyU'); let m = await move(page);
    check('U uses the style technique with a sword in hand', m && m.clip === 'skill' && m.type === 'skill' && m.name === 'Shishi Sonson', JSON.stringify(m));
    await wait(1500); check('and it lands', (await dealt(page)) > 0);
    await press(page, 'KeyU'); check('it then needs a moment', !(await move(page)), JSON.stringify(await move(page)));
    await scene(page); await press(page, 'KeyF'); m = await move(page); check('F is still the move of the sword', m && m.clip === 'cast:wado1', JSON.stringify(m)); await wait(1800);
    check('the weapon panel has a third row for it', await page.evaluate(() => document.querySelectorAll('#wmoves .ab').length === 3 && /Shishi Sonson/.test(document.querySelector('#wmoves .ab:last-child').textContent)));
    const cut = async (keen) => { await wait(1200); await scene(page); await page.evaluate((k) => { window.__game.player.keen = k; }, keen); await click(page); await wait(900); return dealt(page); };
    const plain = await cut(0), sharp = await cut(4);
    check(`a sharpened cut hits harder (${plain} to ${sharp})`, plain > 0 && sharp > plain * 1.3, `${plain} ${sharp}`);
    check('and only the one cut', await page.evaluate(() => window.__game.player.keen === 0));
    await wait(1000); await scene(page); const after = await page.evaluate(() => { const g = window.__game, p = g.player; p.parryT = .2; g.enemies.at(-1).face = Math.PI; p.face = 0; return p.keen; });
    await page.evaluate(() => { const g = window.__game, e = g.enemies.at(-1); e.def = { ...e.def, detect: 600, speed: 40 }; e.state = 'idle'; e.wander = 0; e.cd = 0; });
    let parried = 0; for (let i = 0; i < 80 && !parried; i++) { await press(page, 'KeyQ'); parried = await page.evaluate(() => window.__game.player.keen); await wait(120); }
    check('a parry sharpens the blade', !after && parried > 0, JSON.stringify([after, parried]));
    await equip(page, 'habakiri'); await wait(200); check('a weapon with a gift shows it', await page.evaluate(() => /third of the defence/.test(ITEMS.DB.habakiri.passive)));
    await equip(page); await scene(page); await press(page, 'KeyF'); m = await move(page); check('bare-handed, F is still your own skill', m && m.clip === 'skill', JSON.stringify(m)); await wait(1800);
    await equip(page, 'yoru'); await scene(page); await press(page, 'KeyU'); check('a weapon the style is not made for gets no technique', !(await move(page)), JSON.stringify(await move(page)));
    check('no errors (Ittoryu)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // Iai
    const { page, ctx, errors } = await open(S.url, 'katana');
    await equip(page, 'wado'); await scene(page); await wait(1600); await click(page); const a = await move(page); await wait(550); await click(page); const b = await move(page);
    check('Iai: the first cut after a pause is a draw-cut, the next one is not', a && a.draw > 1 && (!b || !b.draw), JSON.stringify([a, b]));
    await wait(1600); await scene(page); await press(page, 'KeyU'); const m = await move(page); check('Iai uses Death Lion Song', m && m.name === 'Death Lion Song', JSON.stringify(m));
    check('no errors (Iai)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  for (const [style, hands, name] of [['twin', ['wado', 'kitetsu'], 'Taka Nami'], ['santoryu', ['wado', 'kitetsu', 'shusui'], 'Tatsu Maki']]) {
    const { page, ctx, errors } = await open(S.url, style);
    await equip(page, ...hands); await scene(page); await press(page, 'KeyU'); const m = await move(page); check(`${style} uses ${name}`, m && m.name === name, JSON.stringify(m));
    await equip(page, 'wado'); await wait(1800); await scene(page); await press(page, 'KeyU'); check(`${style} needs all its swords for it`, !(await move(page)));
    check(`no errors (${style})`, !errors.length, errors.join(' | ')); await ctx.close();
  }
  for (const [style, hands, name] of [['heavy', 'yoru', 'Ship Splitter'], ['thrust', 'mogura', 'Hakoku Thrust'], ['flint', 'izopistol', 'Fire Star'], ['rifle', 'beckman', 'Piercing Star'], ['sling', 'kurokabuto', 'Special: Lead Star'], ['deadeye', 'beckman', 'Weak Point'], ['bruiser', null, null]]) {
    const { page, ctx, errors } = await open(S.url, style);
    await equip(page, hands); await scene(page, 'brute', 22); await press(page, 'KeyU'); const m = await move(page); await wait(2200);
    const want = name || await page.evaluate(() => COMBAT.STYLE_SKILLS.bruiser.name);
    check(`${style} uses ${want} and it lands`, m && m.name === want && (await dealt(page)) > 0, JSON.stringify([m, await dealt(page)]));
    check(`no errors (${style})`, !errors.length, errors.join(' | ')); await ctx.close();
  }
  for (const [style, hands] of [['twin', ['wado', 'kitetsu']], ['santoryu', ['wado', 'kitetsu', 'shusui']]]) { // two and three swords
    const { page, ctx, errors } = await open(S.url, style);
    await equip(page, ...hands); await wait(300); await scene(page);
    const times = async () => { const out = []; let last = null; for (let i = 0; i < 50 && out.length < 7; i++) { await click(page); const r = await page.evaluate(() => { const p = window.__game.player, m = p.move; return { flow: p.flow || 0, clip: m && m.clip, wu: m && m.wu, armor: !!(m && m.armor) }; }); if (r.clip && r.clip + r.wu !== last) { out.push(r); last = r.clip + r.wu; } await wait(120); } return out; };
    const rows = await times();
    if (style === 'twin') {
      check('two swords: blows that land quicken the combo, up to a limit', Math.max(...rows.map((r) => r.flow)) === 5, JSON.stringify(rows));
      const later = rows.filter((r) => r.clip === 'light0'); check('and the same cut comes out sooner', later.length > 1 && later.at(-1).wu < later[0].wu * 0.9, JSON.stringify(later));
      await wait(2500); check('and it is lost when you stop', await page.evaluate(() => window.__game.player.flow === 0));
    } else {
      check('three swords: the third cut is not interrupted, the others are', rows.some((r) => r.clip === 'light2' && r.armor) && rows.every((r) => r.armor === (r.clip === 'light2')), JSON.stringify(rows));
      await wait(1800); await scene(page); await click(page, 'right'); const h = await move(page); check('nor is the heavy blow', h && await page.evaluate(() => !!window.__game.player.move.armor), JSON.stringify(h));
      await wait(1800); await page.evaluate(() => { FAMILIES.on = false; }); await scene(page); await click(page, 'right'); check('switched off, it can be', await page.evaluate(() => !!window.__game.player.move && !window.__game.player.move.armor));
    }
    check(`no errors (${style} family)`, !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // great blades and clubs
    const { page, ctx, errors } = await open(S.url, 'heavy');
    const crowd = async (id, on) => { await wait(2200); await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, id); await scene(page, 'brute', 24);
      await page.evaluate(() => { const g = window.__game, G = window.GAME, p = g.player, a = g.enemies.at(-1); for (const dy of [-7, 7]) { G.DEV.spawn('brute', p.x + 24, p.y + dy); const e = g.enemies.at(-1); e.hp = e.maxHp = 1e6; e.def = { ...a.def }; e.state = 'idle'; e.wander = 1e9; e.wm = false; } });
      await click(page, 'right'); await wait(1400); return page.evaluate(() => window.__game.enemies.map((e) => 1e6 - e.hp).sort((a, b) => a - b)); };
    const y0 = await crowd('yoru', false), y1 = await crowd('yoru', true);
    check(`a great blade's heavy cuts each further enemy harder (${y0} to ${y1})`, y1.length === 3 && y1[0] === y0[0] && y1[1] > y0[1] * 1.05 && y1[2] > y0[2] * 1.15, JSON.stringify([y0, y1]));
    const c0 = await crowd('alvidamace', false), c1 = await crowd('alvidamace', true);
    check('a club does not cleave', c1[2] === c1[0], JSON.stringify([c0, c1]));
    const guard = async (id, on) => { await wait(2200); await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, id); await scene(page, 'brute', 22); await page.evaluate(() => { const e = window.__game.enemies.at(-1); e.def = { ...e.def, guard: 0.2 }; }); await click(page); await wait(800); return dealt(page); };
    const g0 = await guard('alvidamace', false), g1 = await guard('alvidamace', true), s1 = await guard('yoru', true), s0 = await guard('yoru', false);
    check(`a club goes through a raised guard (${g0} to ${g1}), a great blade does not (${s0} to ${s1})`, g1 > g0 * 2.5 && s1 === s0, `${g0} ${g1} ${s0} ${s1}`);
    check('no errors (great weapons)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  for (const style of ['thrust', 'sweep', 'space']) { // spears and staffs
    const { page, ctx, errors } = await open(S.url, style);
    const hit = async (id, at, on, button = 'left') => { await wait(2200); await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, id); await scene(page, 'brute', at); await click(page, button); const m = await page.evaluate(() => { const m = window.__game.player.move; return m && { arc: m.arc, wu: m.wu }; }); await wait(1300); return { d: await dealt(page), m, x: await page.evaluate(() => { const g = window.__game; return g.enemies.at(-1).x - g.player.x; }) }; };
    if (style === 'thrust') {
      const t0 = await hit('mogura', 48, false), t1 = await hit('mogura', 48, true), c0 = await hit('mogura', 18, false), c1 = await hit('mogura', 18, true);
      check(`a spear's point hits harder (${t0.d} to ${t1.d}) and a crowded one weaker (${c0.d} to ${c1.d})`, t1.d > t0.d * 1.15 && c1.d < c0.d * 0.9, JSON.stringify([t0, t1, c0, c1]));
      const a = await hit('jitte', 22, false, 'right'), b = await hit('jitte', 22, true, 'right');
      check(`a staff's heavy throws the enemy further back (${a.x.toFixed(0)} to ${b.x.toFixed(0)} px)`, b.x > a.x + 4, JSON.stringify([a, b]));
    } else if (style === 'sweep') {
      // Bisento Style already sweeps all the way round with its heavy (anims.js): kept, with nothing added
      await wait(2500); await equip(page, 'mogura'); await scene(page, 'brute', 30); await page.evaluate(() => { const g = window.__game, G = window.GAME, p = g.player, a = g.enemies.at(-1); G.DEV.spawn('brute', p.x - 30, p.y); const e = g.enemies.at(-1); e.hp = e.maxHp = 1e6; e.def = { ...a.def }; e.state = 'idle'; e.wander = 1e9; e.wm = false; }); await click(page, 'right'); await wait(1600);
      const d = await page.evaluate(() => window.__game.enemies.map((e) => 1e6 - e.hp)); check(`Bisento's heavy goes all the way round (${d})`, d.length === 2 && d[0] > 0 && d[1] > 0, JSON.stringify(d));
    } else {
      const st = async (on) => { await wait(2200); await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, 'climatact'); await scene(page, 'brute', 22); await page.evaluate(() => { const g = window.__game, e = g.enemies.at(-1); e.def = { ...e.def, detect: 600, noHeavy: true }; e.wander = 0; e.cd = 0; g.player.st = g.player.maxSt || g.player.st; }); await page.keyboard.down('KeyQ'); let used = 0, last = null; for (let i = 0; i < 200 && !used; i++) { await wait(50); const r = await page.evaluate(() => ({ st: window.__game.player.st, hp: window.__game.player.hp })); if (last && r.hp < last.hp) used = last.st - r.st; last = r; } await page.keyboard.up('KeyQ'); return used; };
      const once = async (on) => { let u = 0; for (let i = 0; i < 4 && !u; i++) u = await st(on); return u; }; const a = await once(false), b = await once(true); check(`Clima-Tact guards with less stamina (${a.toFixed(1)} to ${b.toFixed(1)})`, a > 0 && b < a * 0.95, `${a} ${b}`);
    }
    check(`no errors (${style})`, !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // cutlasses, twin weapons, knuckles, guns and the unarmed styles
    let page, ctx, errors;
    const as = async (style) => { if (ctx) { check('no errors before ' + style, !errors.length, errors.join(' | ')); await ctx.close(); } ({ page, ctx, errors } = await open(S.url, style)); };
    // one blow of a kind on a quiet enemy, with the rules on or off: what it dealt and what the move was
    const blow = async (id, on, o = {}) => { await wait(2500); await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, id); await scene(page, 'brute', o.at || 22); await page.evaluate((o) => { const g = window.__game, p = g.player, e = g.enemies.at(-1); p.still = 0; p.shots = o.shots || 0; p.fist = o.fist || 0; if (o.back) e.face = 0; if (o.counter) p.counterT = 1; }, o); if (o.stand) await wait(1500); const x = await page.evaluate(() => window.__game.player.x); await click(page, o.button || 'left'); const m = await page.evaluate(() => { const m = window.__game.player.move; return m && { type: m.type, wu: m.wu, rec: m.rec, armor: !!m.armor, aimed: !!m.aimed, trick: !!m.trick, lunge: m.lunge }; }); await wait(1600); return { m, d: await dealt(page), x: await page.evaluate((x) => window.__game.player.x - x, x), far: await page.evaluate(() => { const g = window.__game; return g.enemies.at(-1).x - g.player.x; }), es: await page.evaluate(() => window.__game.enemies.at(-1).burnT > 0) }; };
    const pair = async (id, o) => [await blow(id, false, o), await blow(id, true, o)];
    await as('oneblade');
    let [a, b] = await pair('kalifawhip', { counter: 1 });
    check(`a cutlass counter hits harder (${a.d} to ${b.d}) and steps back`, a.m.type === 'counter' && b.d > a.d * 1.15 && b.m.lunge < 0 && b.x < a.x - 4, JSON.stringify([a, b]));
    [a, b] = await pair('gabanaxes', { back: 1 }); check(`twin weapons hit harder from behind (${a.d} to ${b.d})`, b.d > a.d * 1.18, JSON.stringify([a, b]));
    [a, b] = await pair('gabanaxes', {}); check('and not from the front', a.d === b.d, JSON.stringify([a, b]));
    [a, b] = await pair('gintonfa', { back: 1 }); check('tonfas get nothing from behind', a.d === b.d, JSON.stringify([a, b]));
    await as('boxer');
    [a, b] = await pair('ironfist', { fist: 4 }); check(`every fifth knuckle blow throws the enemy (${a.far.toFixed(0)} to ${b.far.toFixed(0)} px)`, b.far > a.far + 8, JSON.stringify([a, b]));
    [a, b] = await pair('ironfist', { counter: 1 }); check('Boxing: the counter comes sooner', b.m.wu < a.m.wu * 0.85, JSON.stringify([a, b]));
    await as('bruiser'); [a, b] = await pair('unarmed', { button: 'right' }); check('Giant Brawling: the heavy holds, and recovers slower', !a.m.armor && b.m.armor && b.m.rec > a.m.rec, JSON.stringify([a, b]));
    await as('counter'); [a, b] = await pair('unarmed', { counter: 1 }); check(`Kami-e: a counter hits harder (${a.d} to ${b.d})`, b.d > a.d * 1.15, JSON.stringify([a, b]));
    await as('tidefist'); [a, b] = await pair('unarmed', {}); check(`Fish-Man Karate goes through armour (${a.d} to ${b.d}), a little slower`, b.d > a.d && b.m.wu > a.m.wu, JSON.stringify([a, b]));
    await as('flint');
    [a, b] = await pair('izopistol', { at: 40 }); check(`Flintlock: harder close up (${a.d} to ${b.d})`, b.d > a.d * 1.18, JSON.stringify([a, b]));
    await wait(1500); await scene(page, 'brute', 60); await equip(page, 'izopistol'); await click(page); await wait(350); const loading = await page.evaluate(() => window.__game.player.reload); await press(page, 'Space');
    check('a pistol is loaded again by a roll', loading > 0 && await page.evaluate(() => window.__game.player.reload === 0), loading);
    await as('rifle');
    [a, b] = await pair('beckman', { at: 200, stand: 1 }); check(`a rifle shot from standing still is aimed (${a.d} to ${b.d})`, !a.m.aimed && b.m.aimed && b.d > a.d * 1.15, JSON.stringify([a, b]));
    await as('deadeye'); [a, b] = await pair('beckman', { at: 100, stand: 1 }); check(`Deadeye: an aimed shot is a heavy one (${a.d} to ${b.d})`, b.d > a.d * 1.3, JSON.stringify([a, b]));
    await as('sling'); [a, b] = await pair('kurokabuto', { at: 80, shots: 2 }); check('Sniper King: the third shot is a trick star', !a.m.trick && b.m.trick, JSON.stringify([a, b]));
    check('no errors (guns)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // weapon mastery: ranks from landed blows, kept in the save
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    const wm = () => page.evaluate(() => ({ ...window.__game.player.wm }));
    await equip(page, 'wado'); await scene(page); check('a new pirate has no weapon mastery', JSON.stringify(await wm()) === '{}', JSON.stringify(await wm()));
    await click(page); await wait(900); check('a blow that lands counts once', (await wm()).katana === 1, JSON.stringify(await wm()));
    const cost = async (xp, button = 'left') => { await page.evaluate((x) => { window.__game.player.wm = { katana: x }; }, xp); await wait(1600); await scene(page); const st = await page.evaluate(() => window.__game.player.st); await click(page, button); return page.evaluate((s) => s - window.__game.player.st, st); };
    const c1 = await cost(0), c4 = await cost(500); check(`rank 4 makes weapon attacks cost less (${c1.toFixed(1)} to ${c4.toFixed(1)})`, c4 < c1 * 0.95, `${c1} ${c4}`);
    const run = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { katana: x }; }, xp); await wait(1800); await scene(page, 'brute', 200); await page.evaluate(() => { window.__game.player.lock = null; }); await page.mouse.move(1100, 360); await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyD'); await wait(700); await click(page); const m = await page.evaluate(() => { const m = window.__game.player.move; return m && { stag: m.stag, stam: m.stam }; }); await page.keyboard.up('KeyD'); await page.keyboard.up('ShiftLeft'); return m; };
    const r1 = await run(0), r2 = await run(70); check('rank 2 gives the running attack more stagger for less stamina', r1 && r2 && r2.stag > r1.stag * 1.4 && r2.stam < r1.stam, JSON.stringify([r1, r2]));
    await page.evaluate(() => { window.__game.player.wm = { katana: 59 }; }); await wait(1800); await scene(page); await click(page); await wait(900);
    check('the 60th blow raises the rank, and the weapon box says so', await page.evaluate(() => window.__game.player.wm.katana === 60 && /Mastery 2/.test(document.querySelector('#winfo').textContent)));
    check('the character sheet lists it', await page.evaluate(() => { const l = window.GAME.weaponMastery(); return l.length === 1 && l[0].rank === 2 && l[0].next === 180; }));
    check('and says what the next rank gives, or that nothing is there yet', await page.evaluate(() => { const g = window.__game, was = g.player.wm; const k = (id) => window.GAME.weaponMastery().find((w) => w.id === id).gives; const a = k('katana'); g.player.wm = { katana: 500 }; const b = k('katana'); g.player.wm = { katana: 500, spear: 500 }; const c = k('spear'); g.player.wm = was; return /Line Cut/.test(a) && /Storm of Cuts/.test(b) && c === 'Nothing new yet.'; }));
    await wait(600); await page.reload(); await page.waitForFunction(() => !!window.__game); await wait(600);
    check('it is still there after the page is loaded again', (await wm()).katana === 60, JSON.stringify(await wm()));
    // a save written before there was mastery: no `wm` in it
    const had = await page.evaluate(() => window.GAME.inv.items.length);
    await page.addInitScript(() => { if (!sessionStorage.getItem('old')) { sessionStorage.setItem('old', 1); const s = JSON.parse(localStorage.getItem('mds.save.v1')); delete s.wm; localStorage.setItem('mds.save.v1', JSON.stringify(s)); } });
    await page.reload(); await page.waitForFunction(() => !!window.__game); await wait(600);
    check('a save from before keeps its things and starts at rank 1', JSON.stringify(await wm()) === '{}' && await page.evaluate((n) => n > 0 && window.GAME.inv.items.length === n, had), JSON.stringify([had, await wm()]));
    check('no errors (mastery)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // katana mastery rank 3: the Line Cut
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    await equip(page, 'wado');
    // the whole combo, then heavy: two enemies in a row, the second out of a plain swing's reach
    const combo = async (xp, lights = 3) => { await page.evaluate((x) => { window.__game.player.wm = { katana: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      for (let i = 0; i < lights; i++) { await click(page); await wait(330); }
      await wait(250); await page.evaluate(() => { const g = window.__game, G = window.GAME, p = g.player, a = g.enemies.at(-1); G.DEV.put(p, a.x - 22, a.y); p.face = 0; G.DEV.spawn('brute', a.x + 34, a.y); const e = g.enemies.at(-1); e.hp = e.maxHp = 1e6; e.def = { ...a.def }; e.state = 'idle'; e.wander = 1e9; e.wm = false; p.lock = a; });
      const before = await page.evaluate(() => ({ x: window.__game.player.x, hp: window.__game.enemies.map((e) => e.hp) }));
      await click(page, 'right'); const m = await move(page); await wait(1500);
      return { m, ...(await page.evaluate((b) => ({ dx: window.__game.player.x - b.x, d: window.__game.enemies.map((e, i) => b.hp[i] - e.hp) }), before)) }; };
    const no = await combo(100); check('below rank 3 the heavy after a combo is the ordinary one', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    const yes = await combo(200); check('at rank 3 it is the Line Cut', yes.m && yes.m.clip === 'cast:katfin', JSON.stringify(yes));
    check(`it goes straight through (${yes.dx.toFixed(0)} px) and cuts both enemies in the line`, yes.dx > 25 && yes.d[0] > 0 && yes.d[1] > 0, JSON.stringify(yes));
    check(`and hits no harder than the heavy (${yes.d[0]} against ${no.d[0]})`, yes.d[0] <= no.d[0] * 1.05, JSON.stringify([no, yes]));
    const half = await combo(200, 1); check('after only part of the combo it is the ordinary heavy', half.m && half.m.clip === 'heavy', JSON.stringify(half));
    await page.evaluate(() => { FAMILIES.on = false; }); const off = await combo(200); check('switched off, there is none', off.m && off.m.clip === 'heavy', JSON.stringify(off));
    check('no errors (Line Cut)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // two swords mastery rank 3: the Cross Cut
    const { page, ctx, errors } = await open(S.url, 'twin');
    await equip(page, 'wado', 'kitetsu');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { katana2: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      for (let i = 0; i < 5; i++) { await click(page); await wait(300); }
      await wait(250); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(1500);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('two swords below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Cross Cut', yes.m && yes.m.clip === 'cast:kat2fin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Cross Cut)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // two swords mastery rank 5: the Crossing Waves
    const { page, ctx, errors } = await open(S.url, 'twin');
    await equip(page, 'wado', 'kitetsu');
    const run = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { katana2: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      for (let i = 0; i < 5; i++) { await click(page); await wait(300); }
      await wait(250); await click(page, 'right'); await wait(200); await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(80);
      // well out of a blade's reach, so only something that flies gets there
      await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 110, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await run(400), yes = await run(700);
    check('two swords below rank 5: no master move after the Cross Cut', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 5 the second heavy is the Crossing Waves', yes.m && yes.m.clip === 'cast:kat2master', JSON.stringify(yes));
    check(`they reach an enemy far out of blade reach (${yes.d} against ${no.d})`, yes.d > 0 && no.d === 0, JSON.stringify([no, yes]));
    check('no errors (Crossing Waves)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // three swords mastery rank 3: the Triple Wheel
    const { page, ctx, errors } = await open(S.url, 'santoryu');
    await equip(page, 'wado', 'kitetsu', 'shusui');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { katana3: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(360); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(1500);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('three swords below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Triple Wheel', yes.m && yes.m.clip === 'cast:kat3fin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Triple Wheel)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // great swords mastery rank 3: the Half Moon
    const { page, ctx, errors } = await open(S.url, 'heavy');
    await equip(page, 'bamboo');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { greatblade: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(700); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('great swords below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Half Moon', yes.m && yes.m.clip === 'cast:gbfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Half Moon)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // clubs mastery rank 3: the Ground Crack
    const { page, ctx, errors } = await open(S.url, 'heavy');
    await equip(page, 'hassaikai');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { club: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(700); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('clubs below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Ground Crack', yes.m && yes.m.clip === 'cast:clubfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Ground Crack)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // spears mastery rank 3: the Great Point
    const { page, ctx, errors } = await open(S.url, 'thrust');
    await equip(page, 'mogura');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { spear: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(520); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('spears below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Great Point', yes.m && yes.m.clip === 'cast:spearfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Great Point)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // staffs mastery rank 3: the Long Reach
    const { page, ctx, errors } = await open(S.url, 'thrust');
    await equip(page, 'onitake');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { staff: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(520); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('staffs below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Long Reach', yes.m && yes.m.clip === 'cast:stafffin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Long Reach)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // cutlasses mastery rank 3: the Rising Hook
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    await equip(page, 'gryphon');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { cutlass: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(520); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('cutlasses below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Rising Hook', yes.m && yes.m.clip === 'cast:cutfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Rising Hook)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // twin weapons mastery rank 3: the Darting Cut
    const { page, ctx, errors } = await open(S.url, 'twin');
    await equip(page, 'gintonfa');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { daggers: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(330); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('twin weapons below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Darting Cut', yes.m && yes.m.clip === 'cast:twinfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Darting Cut)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // knuckles mastery rank 3: the Comet Blow
    const { page, ctx, errors } = await open(S.url, 'boxer');
    await equip(page, 'ironfist');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { knuckles: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(330); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('knuckles below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Comet Blow', yes.m && yes.m.clip === 'cast:fistfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Comet Blow)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // pistols mastery rank 3: the Spiral Shot
    const { page, ctx, errors } = await open(S.url, 'flint');
    await equip(page, 'izopistol');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { pistol: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = 3;
      for (let i = 0; i < n; i++) { await page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(page); await wait(200); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('pistols below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Spiral Shot', yes.m && yes.m.clip === 'cast:pistolfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Spiral Shot)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // rifles mastery rank 3: the Rail Beam
    const { page, ctx, errors } = await open(S.url, 'deadeye');
    await equip(page, 'beckman');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { rifle: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = 3;
      for (let i = 0; i < n; i++) { await page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(page); await wait(200); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('rifles below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Rail Beam', yes.m && yes.m.clip === 'cast:riflefin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Rail Beam)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // slingshot mastery rank 3: the Fire Bird
    const { page, ctx, errors } = await open(S.url, 'sling');
    await equip(page, 'kurokabuto');
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { slingshot: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = 3;
      for (let i = 0; i < n; i++) { await page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(page); await wait(200); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('slingshot below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Fire Bird', yes.m && yes.m.clip === 'cast:slingfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Fire Bird)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // bare hands mastery rank 3: the Thunder Palm
    const { page, ctx, errors } = await open(S.url, 'brawler');
    await equip(page, null);
    const combo = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { unarmed: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(330); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(200); await page.evaluate(() => { const g = window.__game, p = g.player, a = g.enemies.at(-1); window.GAME.DEV.put(p, a.x - 30, a.y); p.face = 0; p.lock = a; });
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await combo(100), yes = await combo(200);
    check('bare hands below rank 3: the ordinary heavy', no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 3 it is the Thunder Palm', yes.m && yes.m.clip === 'cast:palmfin', JSON.stringify(yes));
    check(`it cuts, and no harder than the heavy (${yes.d} against ${no.d})`, yes.d > 0 && yes.d <= no.d * 1.05, JSON.stringify([no, yes]));
    check('no errors (Thunder Palm)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // katana mastery rank 5: the Storm of Cuts
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    await equip(page, 'wado');
    const run = async (xp) => { await page.evaluate((x) => { window.__game.player.wm = { katana: x }; }, xp); await wait(2500); await scene(page);
      await page.evaluate(() => { const g = window.__game, a = g.enemies.at(-1); a.def = { ...a.def, mass: 50 }; });
      const n = await page.evaluate(() => window.__game.player.wb.set.light.length);
      for (let i = 0; i < n; i++) { await click(page); await wait(520); }
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(100);
      await click(page, 'right'); const a = await move(page);
      await page.waitForFunction(() => window.__game.player.state === 'move'); await wait(80);
      const before = await page.evaluate(() => window.__game.enemies.at(-1).hp);
      await click(page, 'right'); const m = await move(page); await wait(2000);
      return { a, m, d: await page.evaluate((b) => b - window.__game.enemies.at(-1).hp, before) }; };
    const no = await run(400), yes = await run(700);
    check('katana below rank 5: no master move after the Line Cut', no.a && no.a.clip === 'cast:katfin' && no.m && no.m.clip === 'heavy', JSON.stringify(no));
    check('at rank 5 the second heavy is the Storm of Cuts', yes.m && yes.m.clip === 'cast:katmaster', JSON.stringify(yes));
    check(`it hits the enemy the Line Cut left behind (${yes.d})`, yes.d > 0, JSON.stringify(yes));
    check('no errors (Storm of Cuts)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  { // gifts, the switch, and fruits
    const { page, ctx, errors } = await open(S.url, 'oneblade');
    const cost = async (id, on) => { await page.evaluate((v) => { FAMILIES.on = v; }, on); await equip(page, id); await wait(1500); await scene(page); const st = await page.evaluate(() => window.__game.player.st); await click(page); return page.evaluate((s) => s - window.__game.player.st, st); };
    const y0 = await cost('yubashiri', false), y1 = await cost('yubashiri', true);
    check('Yubashiri costs less stamina, and not when the family rules are off', y1 < y0 * 0.95, `${y0} ${y1}`);
    await wait(1200); await scene(page); await page.evaluate(() => { FAMILIES.on = false; }); await equip(page, 'wado'); await press(page, 'KeyU'); check('switched off, there is no technique with a sword', !(await move(page)));
    await page.evaluate(() => { FAMILIES.on = true; });
    const fruit = async (keen) => { await wait(2000); await scene(page); await page.evaluate((k) => { const g = window.__game; g.player.fruit = null; g.eatFruit('hie'); g.player.fcd = [0, 0, 0]; g.player.keen = k; }, keen); await press(page, 'KeyZ'); await wait(2200); return dealt(page); };
    const f0 = await fruit(0), f1 = await fruit(4);
    check(`a sharpened blade changes nothing for a Devil Fruit (${f0} and ${f1})`, f0 > 0 && f0 === f1, `${f0} ${f1}`);
    await wait(2000); await equip(page, 'wado'); await scene(page); await page.evaluate(() => { window.__game.player.haki = 20; }); await click(page); await wait(900);
    check('a blow with Armament Haki on lands', (await dealt(page)) > 0);
    check('no errors (gifts)', !errors.length, errors.join(' | ')); await ctx.close();
  }
  await browser.close(); S.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
}

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9131, host: '127.0.0.1', path: '/' });
  browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); const S = await serve(), url = S.url + '?peer=127.0.0.1:9131';
  const src = fs.readFileSync(path.join(HERE, 'tools', 'test_wado.js'), 'utf8'), pick = /const open = async[^\n]*\n/.exec(src)[0];
  const openPeer = eval(`(${pick.replace('const open = ', '').replace(/;\s*$/, '')})`.replace(/S\.url/g, 'S.url'));
  const H = await openPeer(), J = await openPeer();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'wado'); await wait(900);
  const foe = () => H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 22, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, speed: 0, hp: 9000 }; e.hp = e.maxHp = 9000; e.wander = 1e9; e.wm = false; });
  const hp = () => H.page.evaluate(() => 9000 - window.__game.enemies[0].hp);
  await H.page.evaluate(() => { window.__clips = []; setInterval(() => { const q = [...window.__game.mates.values()][0]; if (q && q.move) window.__clips.push(q.move.clip); }, 30); });
  const act = async (fn) => { await wait(1500); await foe(); await wait(800); await H.page.evaluate(() => { window.__clips.length = 0; }); await J.page.evaluate(() => { const p = window.__game.player; Object.assign(p, { face: 0, tcd: 0, state: 'move', move: null }); }); await fn(); await wait(1800); return { d: await hp(), clips: await H.page.evaluate(() => [...new Set(window.__clips)]) }; };
  const t = await act(() => press(J.page, 'KeyU'));
  check(`a guest uses the style technique: the host takes the damage (${t.d}) and sees it`, t.d > 0 && t.clips.includes('skill'), JSON.stringify(t));
  const plain = await act(() => click(J.page)), sharp = await act(async () => { await J.page.evaluate(() => { window.__game.player.keen = 4; }); await click(J.page); });
  check(`a guest's sharpened cut hits harder on the host (${plain.d} to ${sharp.d})`, plain.d > 0 && sharp.d > plain.d * 1.3, `${plain.d} ${sharp.d}`);
  // the Line Cut from a guest
  await J.page.evaluate(() => { window.__game.player.wm.katana = 200; });
  const line = await act(async () => { for (let i = 0; i < 3; i++) { await click(J.page); await wait(330); } await wait(250); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Line Cut: the host takes the damage (${line.d}) and sees the move`, line.d > plain.d && line.clips.includes('cast:katfin'), JSON.stringify(line));
  // two swords on a guest: it comes back as a Nitoryu pirate, and counts its own blows on the enemy it is given
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'twin', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'wado', 'kitetsu'); await wait(900); await foe(); await wait(800); await J.page.evaluate(() => { window.__game.player.face = 0; });
  let flow = 0; for (let i = 0; i < 16; i++) { await click(J.page); await wait(250); flow = Math.max(flow, await J.page.evaluate(() => window.__game.player.flow || 0)); }
  check(`a guest's two swords quicken on one enemy (${flow})`, flow >= 3, flow);
  // the Cross Cut from the guest, who now holds two swords
  await J.page.evaluate(() => { window.__game.player.wm.katana2 = 200; }); await wait(2500);
  const cross = await act(async () => { for (let i = 0; i < 5; i++) { await click(J.page); await wait(300); } await wait(250); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Cross Cut: the host takes the damage (${cross.d}) and sees the move`, cross.d > 0 && cross.clips.includes('cast:kat2fin'), JSON.stringify(cross));
  // the Crossing Waves from the guest
  await J.page.evaluate(() => { window.__game.player.wm.katana2 = 700; }); await wait(2500);
  const waved = await act(async () => { for (let i = 0; i < 5; i++) { await click(J.page); await wait(300); } await wait(250); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); await wait(200); await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(80); await click(J.page, 'right'); });
  check(`a guest's Crossing Waves: the host takes the damage (${waved.d}) and sees the move`, waved.d > 0 && waved.clips.includes('cast:kat2master'), JSON.stringify(waved));
  // the Triple Wheel from the guest, back as a Santoryu pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'santoryu', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'wado', 'kitetsu', 'shusui'); await J.page.evaluate(() => { window.__game.player.wm.katana3 = 200; }); await wait(900);
  const tri = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(360); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Triple Wheel: the host takes the damage (${tri.d}) and sees the move`, tri.d > 0 && tri.clips.includes('cast:kat3fin'), JSON.stringify(tri));
  // the Half Moon from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'heavy', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'bamboo'); await J.page.evaluate(() => { window.__game.player.wm.greatblade = 200; }); await wait(900);
  const half = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(700); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Half Moon: the host takes the damage (${half.d}) and sees the move`, half.d > 0 && half.clips.includes('cast:gbfin'), JSON.stringify(half));
  // the Ground Crack from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'heavy', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'hassaikai'); await J.page.evaluate(() => { window.__game.player.wm.club = 200; }); await wait(900);
  const club = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(700); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Ground Crack: the host takes the damage (${club.d}) and sees the move`, club.d > 0 && club.clips.includes('cast:clubfin'), JSON.stringify(club));
  // the Great Point from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'thrust', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'mogura'); await J.page.evaluate(() => { window.__game.player.wm.spear = 200; }); await wait(900);
  const spear = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(520); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Great Point: the host takes the damage (${spear.d}) and sees the move`, spear.d > 0 && spear.clips.includes('cast:spearfin'), JSON.stringify(spear));
  // the Long Reach from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'thrust', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'onitake'); await J.page.evaluate(() => { window.__game.player.wm.staff = 200; }); await wait(900);
  const rod = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(520); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Long Reach: the host takes the damage (${rod.d}) and sees the move`, rod.d > 0 && rod.clips.includes('cast:stafffin'), JSON.stringify(rod));
  // the Rising Hook from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'oneblade', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'gryphon'); await J.page.evaluate(() => { window.__game.player.wm.cutlass = 200; }); await wait(900);
  const hook = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(520); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Rising Hook: the host takes the damage (${hook.d}) and sees the move`, hook.d > 0 && hook.clips.includes('cast:cutfin'), JSON.stringify(hook));
  // the Darting Cut from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'twin', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'gintonfa'); await J.page.evaluate(() => { window.__game.player.wm.daggers = 200; }); await wait(900);
  const dart = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(330); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Darting Cut: the host takes the damage (${dart.d}) and sees the move`, dart.d > 0 && dart.clips.includes('cast:twinfin'), JSON.stringify(dart));
  // the Comet Blow from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'boxer', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'ironfist'); await J.page.evaluate(() => { window.__game.player.wm.knuckles = 200; }); await wait(900);
  const fist = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(330); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Comet Blow: the host takes the damage (${fist.d}) and sees the move`, fist.d > 0 && fist.clips.includes('cast:fistfin'), JSON.stringify(fist));
  // the Spiral Shot from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'flint', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'izopistol'); await J.page.evaluate(() => { window.__game.player.wm.pistol = 200; }); await wait(900);
  const shot = await act(async () => { const n = 3; for (let i = 0; i < n; i++) { await J.page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(J.page); await wait(200); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Spiral Shot: the host takes the damage (${shot.d}) and sees the move`, shot.d > 0 && shot.clips.includes('cast:pistolfin'), JSON.stringify(shot));
  // the Rail Beam from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'deadeye', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'beckman'); await J.page.evaluate(() => { window.__game.player.wm.rifle = 200; }); await wait(900);
  const rail = await act(async () => { const n = 3; for (let i = 0; i < n; i++) { await J.page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(J.page); await wait(200); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Rail Beam: the host takes the damage (${rail.d}) and sees the move`, rail.d > 0 && rail.clips.includes('cast:riflefin'), JSON.stringify(rail));
  // the Fire Bird from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'sling', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'kurokabuto'); await J.page.evaluate(() => { window.__game.player.wm.slingshot = 200; }); await wait(900);
  const bird = await act(async () => { const n = 3; for (let i = 0; i < n; i++) { await J.page.waitForFunction(() => window.__game.player.reload <= 0 && window.__game.player.state === 'move'); await wait(80); await click(J.page); await wait(200); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Fire Bird: the host takes the damage (${bird.d}) and sees the move`, bird.d > 0 && bird.clips.includes('cast:slingfin'), JSON.stringify(bird));
  // the Thunder Palm from the guest, back as a Great Blade pirate
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'brawler', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, null); await J.page.evaluate(() => { window.__game.player.wm.unarmed = 200; }); await wait(900);
  const palm = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(330); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(150); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); });
  check(`a guest's Thunder Palm: the host takes the damage (${palm.d}) and sees the move`, palm.d > 0 && palm.clips.includes('cast:palmfin'), JSON.stringify(palm));
  // the Storm of Cuts from the guest
  await J.page.evaluate(() => localStorage.setItem('mds.player', JSON.stringify({ name: 'Tester', race: 'human', style: 'oneblade', attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 } }))); await J.page.goto(url.split('?')[0]); await J.page.waitForFunction(() => window.__game); await H.page.waitForFunction(() => window.__game.mates.size === 0, null, { timeout: 30000 });
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await equip(J.page, 'wado'); await J.page.evaluate(() => { window.__game.player.wm.katana = 700; }); await wait(900);
  const storm = await act(async () => { const n = await J.page.evaluate(() => window.__game.player.wb.set.light.length); for (let i = 0; i < n; i++) { await click(J.page); await wait(520); } await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(100); await J.page.evaluate(() => { window.__game.player.face = 0; }); await click(J.page, 'right'); await wait(200); await J.page.waitForFunction(() => window.__game.player.state === 'move'); await wait(80); await click(J.page, 'right'); });
  check(`a guest's Storm of Cuts: the host takes the damage (${storm.d}) and sees the move`, storm.d > 0 && storm.clips.includes('cast:katmaster'), JSON.stringify(storm));
  check('the guest earns its own weapon mastery, the host none', await J.page.evaluate(() => (window.__game.player.wm.katana || 0) > 0) && await H.page.evaluate(() => !window.__game.player.wm.katana2));
  check('no errors on either side', !H.errors.length && !J.errors.length, H.errors.concat(J.errors).join(' | '));
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
}
(process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
