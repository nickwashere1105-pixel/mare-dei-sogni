// node tools/test_zushi.js [online] — the Zushi Zushi no Mi in a headless browser. Needs Node and Playwright with Chromium.
//   (nothing)   every move and both passives, on a clock that only moves when this script says so
//   online      two browsers in one room: a friend's gravity on the host. Also needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const CLOCK = eval('(' + fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8').match(/const CLOCK = (\(\) => \{[\s\S]*?\n\});/)[1] + ')');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function serve() {
  const S = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${S.address().port}/game.html`, close: () => S.close() };
}
async function open(browser, url, init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  await page.addInitScript(init); await page.goto(url);
  return { page, ctx, errors };
}

async function alone() {
  const S = await serve(), browser = await chromium.launch(), { page, errors } = await open(browser, S.url, CLOCK);
  const ev = (f, a) => page.evaluate(f, a), run = (ms) => ev((t) => window.__run(t), ms);
  for (let i = 0; i < 300 && !(await ev(() => !!window.__game && document.fonts.status === 'loaded')); i++) { await run(100); await new Promise((q) => setTimeout(q, 100)); }
  await run(1500);
  await require('./fixtures/test-weapons.js')(page);
  await ev(() => { window.GAME.DEV.clear(); window.__game.eatFruit('zushi'); }); await run(4000);
  const home = await ev(() => [window.__game.player.x, window.__game.player.y]);
  // a fresh fight: marines that stand still and cannot die, at these places ahead of the pirate
  const fresh = async (places, weapon = 'katana') => {
    await run(4000);
    await ev(([places, weapon, home]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip(weapon); p.x = home[0]; p.y = home[1]; p.vx = p.vy = 0; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.hp = p.maxHp; p.exhausted = false; p.fcd = [0, 0, 0];
      for (const [dx, dy] of places) { const e = window.GAME.DEV.spawn('marine', p.x + dx, p.y + dy); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }
    }, [places, weapon, home]);
    await page.mouse.move(900, 360); await run(100);
  };
  const state = () => ev(() => { const G = window.__game, p = G.player; return { p: [p.x, p.y], st: p.st, fcd: p.fcd.slice(), state: p.state, clip: p.move && p.move.clip, e: G.enemies.map((e) => ({ hp: e.hp, x: e.x - p.x, y: e.y - p.y, marks: Object.keys(e.marks || {}) })) }; });
  const tap = async (key, hold = 60) => { await page.keyboard.down(key); await run(hold); await page.keyboard.up(key); };
  const click = async (button = 'left') => { await page.mouse.down({ button }); await run(50); await page.mouse.up({ button }); };
  // run until every status named here has been seen, noting them
  const watch = async (ms) => { const seen = new Set(); for (let t = 0; t < ms; t += 50) { await run(50); for (const e of (await state()).e) e.marks.forEach((m) => seen.add(m)); } return seen; };

  for (const weapon of ['unarmed', 'katana']) {
    await fresh([[34, 0]], weapon);
    const clips = [], took = [];
    for (let i = 0; i < 4; i++) {
      await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 34; e.y = p.y; e.vx = e.vy = 0; p.st = p.maxSt; });
      const was = (await state()).e[0].hp; await click(); await run(60); clips.push((await state()).clip);
      // the next one is asked for in the recovery, as a player does: the chain is lost if you wait for the whole blow to end
      for (let t = 0; t < 40 && (await ev(() => { const p = window.__game.player, m = p.move; return p.state === 'attack' && p.t < m.wu + m.act + m.rec * .5; })); t++) await run(50);
      took.push(was - (await state()).e[0].hp);
    }
    check(weapon + ': the basic attack is four different gravity blows', clips.join() === 'cast:zs_m1,cast:zs_m2,cast:zs_m3,cast:zs_m4', clips.join());
    check(weapon + ': each one hits', took.every((d) => d > 0), JSON.stringify(took));
  }

  await fresh([[40, 0]]); await click('right'); const lifted = await watch(2500);
  check('heavy attack: Gravity Lift takes them off the ground', lifted.has('zs_lift'), [...lifted].join());

  for (const [hold, name, mark] of [[60, 'tap', 'zs_shoved'], [500, 'hold', 'zs_drawn']]) {
    await fresh([[110, 0]]); const was = await state(); await tap('KeyZ', hold); const seen = await watch(2500), now = await state();
    check(`Z ${name}: Gravity Blade hits down the line`, now.e[0].hp < was.e[0].hp && seen.has(mark), JSON.stringify([...seen]));
    check(`Z ${name}: and ${name === 'tap' ? 'throws them away' : 'drags them home'}`, name === 'tap' ? now.e[0].x > was.e[0].x + 20 : now.e[0].x < was.e[0].x - 20, was.e[0].x + ' -> ' + now.e[0].x);
    check(`Z ${name}: costs stamina and cools down`, now.fcd[0] > 1, JSON.stringify(now.fcd));
  }

  await fresh([[120, 0], [170, -20]]); let was = await state(); await tap('KeyX'); let seen = await watch(3500), now = await state();
  check('X: Jigoku Tabi pins everyone in the circle, then leaves them heavy', seen.has('zs_pinned') && seen.has('zs_heavy') && now.e.every((e, i) => e.hp < was.e[i].hp), JSON.stringify([...seen]));

  await fresh([[165, 0]]); was = await state(); await tap('KeyC'); await run(900); const early = await state(); seen = await watch(2500); now = await state();
  check('C: nothing is hurt before the Meteor lands (there is time to get out)', early.e[0].hp === was.e[0].hp, early.e[0].hp + ' of ' + was.e[0].hp);
  check('C: then it throws whoever is under it', now.e[0].hp < was.e[0].hp && seen.has('zs_blasted'), JSON.stringify([...seen]));
  await tap('KeyC'); await run(300); check('C: not again until it has cooled down', (await state()).clip !== 'cast:zs_c');

  // the passives, asked of the kit directly
  await fresh([[60, 0]]); await run(800);
  const q = () => ev(() => { const p = window.__game.player, F = window.FRUITKIT; return { hurt: F.ask(p, 'hurt', {}, 100, 100, p) || null, push: F.stat('push', p) }; });
  const still = await q(); await page.keyboard.down('KeyS'); await run(300); const walking = await q(); await page.keyboard.up('KeyS');
  check('rooted: standing still, 10% less damage, less stagger and push', still.hurt && still.hurt.dmg === 90 && still.hurt.poise === 70 && still.push === 0.7, JSON.stringify(still));
  check('and nothing while walking', !walking.hurt && walking.push === 1, JSON.stringify(walking));
  const prey = await ev(() => { const F = window.FRUITKIT, p = window.__game.player, ask = (marks, m = {}) => F.ask(p, 'deal', { marks }, m, p); return [ask({}), ask({ zs_thud: {} }), ask({ zs_lift: {} }), ask({ zs_heavy: {} }, { zx: 2 })]; });
  check("gravity's prey: 12% more on whoever is held, not after a light blow, not Jigoku Tabi on itself", prey.join() === '1,1,1.12,1', prey.join());
  const boss = await ev(() => { const F = window.FRUITKIT, p = window.__game.player, W = { player: p }, t = { def: { figure: true }, x: p.x + 40, y: p.y, r: 10 }; return [{ zs: 5 }, { zx: 1 }, { zc: 1 }].map((m) => { const s = F.of(p).hit(t, m, 0, 100, W); return s ? s.k : null; }); });
  check('nothing lifts, pins or throws the Admiral', !boss.some((k) => ['zs_lift', 'zs_pinned', 'zs_blasted'].includes(k)), JSON.stringify(boss));

  check('no errors', !errors.length, errors.slice(0, 4).join(' | '));
  await browser.close(); S.close();
}

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || ROOT] })); PeerServer({ port: 9124, host: '127.0.0.1', path: '/' });
  const S = await serve(), browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9124, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const H = await open(browser, S.url, init), J = await open(browser, S.url, init), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  for (const P of [H, J]) await P.page.waitForFunction(() => window.__game && document.fonts.status === 'loaded', null, { timeout: 60000 });
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); });
  await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  for (const P of [J, H]) await P.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 });
  await J.page.evaluate(() => window.__game.eatFruit('zushi')); await wait(1500);
  for (const [name, key, dx, mark] of [['basic attack', 'mouse', 34, 'zs_thud'], ['Gravity Lift', 'right', 40, 'zs_lift'], ['Gravity Blade', 'KeyZ', 90, 'zs_shoved'], ['Jigoku Tabi', 'KeyX', 130, 'zs_pinned'], ['Meteor', 'KeyC', 165, 'zs_blasted']]) {
    await H.page.evaluate((dx) => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('marine', q.x + dx, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }, dx);
    await wait(900);
    await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; });
    if (key === 'mouse' || key === 'right') { const button = key === 'right' ? 'right' : 'left'; await J.page.mouse.move(900, 360); await J.page.mouse.down({ button }); await wait(80); await J.page.mouse.up({ button }); }
    else { await J.page.keyboard.down(key); await wait(80); await J.page.keyboard.up(key); }
    let host = false, friend = false, clip = false;
    for (let i = 0; i < 45; i++) {
      await wait(90);
      const h = await H.page.evaluate(() => { const e = window.__game.enemies[0], q = [...window.__game.mates.values()][0]; return { marks: Object.keys((e && e.marks) || {}), hp: e && e.hp, clip: !!(q.move && /zs_/.test(q.move.clip)) }; });
      const j = await J.page.evaluate(() => Object.keys((window.__game.enemies[0] && window.__game.enemies[0].marks) || {}));
      host = host || (h.marks.includes(mark) && h.hp < 9000); friend = friend || j.includes(mark); clip = clip || h.clip;
    }
    check(`online, ${name}: hurts and marks on the host`, host); check(`online, ${name}: the friend who did it sees the mark`, friend); check(`online, ${name}: the host sees the friend's move`, clip);
  }
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close();
}

(async () => { await (process.argv[2] === 'online' ? online() : alone()); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0); })();
