// node tools/test_devmode.js — Developer Testing Mode (dev-gate.js, devmode.js) in a headless browser: the lock, every tab, and that the normal save never changes.
// PEER_DIR=/path/with/node_modules node tools/test_devmode.js online — two browsers: a developer session cannot play online, two normal pirates still can. Needs the npm package `peer`
// ONLY=weapons,fruits,... runs those parts alone. The test makes its own key: the game is served with that public half in place of the real one.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { webcrypto } = require('crypto'), { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const wait = (ms) => new Promise((q) => setTimeout(q, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), part = (n) => !ONLY.length || ONLY.includes(n);

async function keys() {
  const k = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await webcrypto.subtle.exportKey('jwk', k.publicKey), priv = await webcrypto.subtle.exportKey('jwk', k.privateKey);
  return { pub: `{ kty: 'EC', crv: 'P-256', x: '${pub.x}', y: '${pub.y}' }`, priv };
}
const serve = (pub) => new Promise((done) => {
  const s = http.createServer((q, r) => { const p = path.join(HERE, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } if (pub && p.endsWith('dev-gate.js')) d = d.toString().replace(/const PUBLIC = \{[^}]*\};/, `const PUBLIC = ${pub};`); r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() }));
});

const untimed = (s) => s.replace(/\b1\d{12}\b/g, 'T');
// where two snapshots of the storage part
const diff = (a, b) => { let i = 0; while (a[i] === b[i] && i < a.length) i++; return `at ${i}: …${a.slice(i - 120, i + 120)}… became …${b.slice(i - 120, i + 120)}…`; };

async function main() {
  const online = process.argv[2] === 'online', K = await keys(), S = await serve(K.pub), browser = await chromium.launch(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdsdev-'));
  const good = path.join(dir, 'key.json'), bad = path.join(dir, 'bad.json');
  fs.writeFileSync(good, JSON.stringify({ key: K.priv })); fs.writeFileSync(bad, JSON.stringify({ key: (await keys()).priv }));
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9136, host: '127.0.0.1', path: '/' }); }
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message + ' ' + String(e.stack).split('\n')[1]));
    await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
    await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9136, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; });
    await page.goto(S.url); await ready(page); return { page, errors };
  };
  const ready = async (page) => { await page.waitForFunction(() => window.__game); await wait(700); };
  const press = async (page, key, after = 120) => { await page.keyboard.down(key); await wait(70); await page.keyboard.up(key); await wait(after); };
  const snapshot = (page) => page.evaluate(() => { const o = {}; const own = Object.getOwnPropertyNames(localStorage); for (const k of own) if (k.startsWith('mds.') && !k.startsWith('mds.dev.') && !['mds.shake', 'mds.hints', 'mds.controls.v1', 'mds.tab'].includes(k)) o[k] = Object.getOwnPropertyDescriptor(localStorage, k).value; return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]])); });
  const unlock = async (page) => {
    await page.goto(S.url + '?dev=1'); await page.waitForSelector('#devlock input[type=file], #devbadge'); // a remembered key opens without asking
    if (await page.$('#devlock input[type=file]')) await page.setInputFiles('#devlock input[type=file]', good);
    await page.waitForFunction(() => window.DEVMODE); await ready(page);
  };

  if (online) {
    const H = await open(), D = await open(), J = await open();
    await unlock(D.page);
    const tries = await D.page.evaluate(async () => { const out = []; for (const f of [() => window.GAME.NET.host(5), () => window.GAME.NET.join('ABCDE')]) { try { await f(); out.push('went online'); } catch (e) { out.push(e.message); } } return [out, window.GAME.NET.online]; });
    check('a developer session can neither host nor join', tries[0].every((t) => /offline only/.test(t)) && !tries[1], JSON.stringify(tries));
    await H.page.evaluate(() => window.GAME.NET.host(5)); const code = await H.page.evaluate(() => window.GAME.NET.code);
    await D.page.goto(S.url + '?room=' + code); await ready(D.page); await wait(2500);
    check('not even through an invitation link', await D.page.evaluate(() => !window.GAME.NET.online) && await H.page.evaluate(() => window.__game.crewmates.size === 0));
    await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
    await H.page.waitForFunction(() => window.__game.crewmates.size === 1, null, { timeout: 30000 }); await J.page.waitForFunction(() => window.__game.mates.size === 1); await wait(800);
    check('two normal pirates still play together', true);
    for (const [n, P] of [['host', H], ['guest', J]]) {
      const got = await P.page.evaluate(() => ({ test: !!window.GAME.TEST, menu: !!window.DEVMODE, tools: window.DEV.on, el: !!document.querySelector('#dev, #devbadge') }));
      check(`the ${n} has nothing of the developer menu`, !got.test && !got.menu && !got.tools && !got.el, JSON.stringify(got));
      await press(P.page, 'Backquote'); check(`the key does nothing for the ${n}`, await P.page.evaluate(() => !window.__game.menu.open));
    }
    check('no errors', ![H, D, J].some((x) => x.errors.length), [H, D, J].map((x) => x.errors.join('|')).join(' '));
  } else {
    const H = await open(), P = H.page;
    // ---- a normal pirate with something to lose ----
    await P.evaluate(() => { localStorage.setItem('mds.player', JSON.stringify({ name: 'Real', created: 'real-1', identity: { gender: 'masc', body: 'avg', age: 'adult' }, race: 'human', origin: 'dawn', background: 'wander', profession: 'sword', style: 'oneblade', look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, acc: 'none' }, attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 }, equipment: { weapon: 'unarmed', body: 'shirt', gift: null }, inventory: [], coin: 777 })); });
    await P.reload(); await ready(P); await P.evaluate(() => { window.GAME.inv.earn(1234, 'test'); window.GAME.save(); }); await wait(500);
    const before = await snapshot(P);
    check('the normal game has a save to protect', /mds\.save\.v1/.test(before));
    if (part('lock')) {
      const none = () => P.evaluate(() => !window.DEVMODE && !window.GAME.TEST && !window.DEV.on && !document.querySelector('#dev, #devbadge'));
      check('normal game: no developer menu, hook or tools', await none());
      await press(P, 'Backquote'); check('normal game: the key does nothing', await P.evaluate(() => !window.__game.menu.open));
      await press(P, 'Escape'); check('normal game: no line in the pause menu', await P.evaluate(() => !/Developer/.test(document.querySelector('#mbody').textContent))); await press(P, 'Escape');
      await P.goto(S.url + '?dev=1'); await P.waitForSelector('#devlock'); check('?dev=1 asks for the key and opens nothing', await none());
      await P.setInputFiles('#devlock input[type=file]', bad); await wait(700); check('another key is refused', await P.evaluate(() => /not the developer key/.test(document.querySelector('#devlock').textContent) && !sessionStorage.getItem('mds.dev.proof')));
      await P.goto(S.url); await ready(P);
      await P.evaluate(() => sessionStorage.setItem('mds.dev.proof', JSON.stringify({ n: 'forged', s: btoa('x'.repeat(64)) }))); await P.reload(); await wait(1500); await ready(P);
      check('a forged session is thrown out', await P.evaluate(() => !window.DEVMODE && !window.GAME.TEST && !sessionStorage.getItem('mds.dev.proof')));
      const now = await snapshot(P); check('...and left the save alone', untimed(now) === untimed(before), diff(before, now));
    }
    await unlock(P);
    const inside = await snapshot(P); // the normal entries, read past the redirect, as the developer session finds them
    check('opening the session changed nothing of the normal save but the hour', untimed(inside) === untimed(before), diff(before, inside));
    check('the key opens a developer session', await P.evaluate(() => !!window.GAME.TEST && window.MDSGATE.isolated && !!document.querySelector('#devbadge')));
    check('the test pirate starts as a copy', await P.evaluate(() => window.GAME.PC.name === 'Real' && window.GAME.inv.coins === 2011), await P.evaluate(() => window.GAME.PC.name + ' ' + window.GAME.inv.coins));
    await press(P, 'Backquote'); check('the key opens the menu', await P.evaluate(() => window.__game.menu.open === 'dev'));
    await press(P, 'KeyE'); await press(P, 'KeyE'); check('E turns the tabs', await P.evaluate(() => document.querySelector('#mbody .tabs .on').textContent === 'Clothing'));
    await press(P, 'Escape'); check('Esc closes it', await P.evaluate(() => !window.__game.menu.open));
    await press(P, 'Escape'); await P.click('#mbody .mi:has-text("Developer Testing Mode")'); check('it opens from the pause menu too', await P.evaluate(() => window.__game.menu.open === 'dev'));
    await press(P, 'Escape'); await press(P, 'Escape');
    const tab = (i) => P.evaluate((i) => window.DEVMODE.open(i), i);
    const rows = () => P.evaluate(() => [...document.querySelectorAll('#mbody > div:not(.tabs) > button.mi')].map((b) => (b.querySelector('b') || b).textContent));
    // the button whose name is exactly this, clicked as a player would
    const click = (name) => P.evaluate((n) => { const b = [...document.querySelectorAll('#mbody > div:not(.tabs) > button.mi')].find((q) => (q.querySelector('b') || q).textContent === n); if (!b) throw new Error('no row ' + n); b.click(); }, name);
    const plus = (name, d) => P.evaluate(([n, d]) => { const b = [...document.querySelectorAll('#mbody > div:not(.tabs) > button.mi')].find((q) => (q.querySelector('b') || {}).textContent === n); b.querySelector(`[data-d="${d}"]`).click(); }, [name, d]);
    const errorsSince = (() => { let at = 0; return () => { const out = H.errors.slice(at); at = H.errors.length; return out; }; })();
    const noErrors = (n) => { const e = errorsSince(); check(`${n}: no errors`, !e.length, [...new Set(e)].slice(0, 8).join(' | ')); };
    noErrors('start');

    if (part('weapons')) {
      await tab(0); const names = await P.evaluate(() => Object.values(window.GAME.DB).filter((w) => w.cat === 'weapon' && !w.hidden && w.id !== 'unarmed').map((w) => [w.id, w.name]));
      console.log(names.length + ' weapons');
      await P.fill('.dvq', 'yoru'); check('weapons can be searched', (await rows()).filter((r) => names.some((n) => n[1] === r)).length === 1);
      await P.fill('.dvq', '');
      let off = [], quiet = [];
      for (const [id, name] of names) {
        await tab(0); await click(name); if ((await P.evaluate(() => window.__game.player.wb.w.id)) !== id) off.push(name);
        await click('Close'); await P.evaluate(() => { const g = window.__game; g.player.invuln = 99; window.GAME.TEST.cooldowns(); window.GAME.DEV.refill(); });
        for (const [key, k] of [['KeyF', 'F'], ['KeyY', 'Y']]) {
          await P.evaluate(() => { const p = window.__game.player; p.state = 'move'; p.move = null; p.st = p.maxSt; window.GAME.TEST.cooldowns(); });
          await press(P, key, 60); const s = await P.evaluate(() => window.__game.player.state); if (s !== 'attack') quiet.push(name + ' ' + k + ' ' + s);
          await wait(120);
        }
      }
      check('every weapon can be put in the hand from the menu', !off.length, off.join(', '));
      check('both abilities of every weapon start', !quiet.length, quiet.join(', '));
      await tab(0); await click(names[0][1]); const a0 = await P.evaluate(() => window.__game.player.wb.atk);
      await plus(`Upgrade of ${names[0][1]}`, 5); const a5 = await P.evaluate(() => [window.__game.player.wb.atk, window.GAME.inv.get(window.GAME.inv.equip.main).up]);
      check('an upgrade raises the attack', a5[1] === 5 && a5[0] > a0, JSON.stringify([a0, a5]));
      await click('Unequip'); check('unequip leaves bare hands', await P.evaluate(() => window.__game.player.wb.w.id === 'unarmed'));
      noErrors('weapons');
    }

    if (part('fruits')) {
      await tab(1); const fruits = await P.evaluate(() => Object.values(COMBAT.FRUITS).map((f) => ({ id: f.id, name: f.name, gears: !!f.gears, hybrid: !!f.hybrid, full: !!f.full, moves: f.moves.length })));
      console.log(fruits.length + ' fruits');
      let off = [];
      for (const f of fruits) {
        await tab(1); await click(f.name); if ((await P.evaluate(() => window.__game.player.fruit)) !== f.id) off.push(f.name);
        await click('Close'); await P.evaluate(() => { window.GAME.DEV.clear(); window.GAME.DEV.spawn('brute', window.__game.player.x + 60, window.__game.player.y); window.__game.enemies.at(-1).def = { ...window.__game.enemies.at(-1).def, attacks: [], speed: 0 }; });
        for (const key of ['KeyZ', 'KeyX', 'KeyC']) { await P.evaluate(() => { const p = window.__game.player; p.state = 'move'; p.move = null; p.invuln = 99; window.GAME.TEST.cooldowns(); window.GAME.DEV.refill(); }); await press(P, key, 900); }
        await wait(400); noErrors(f.name);
      }
      check('every fruit can be taken from the menu', !off.length, off.join(', '));
      await tab(1); await click(fruits[1].name); check('the page stays on its tab after taking a fruit', await P.evaluate(() => window.__game.menu.open === 'dev' && document.querySelector('#mbody .tabs .on').textContent === 'Fruits'));
      for (const f of fruits.filter((x) => x.gears)) {
        const gears = await P.evaluate(() => COMBAT.GEARS.filter((g) => g.ready).map((g) => [g.id, g.name]));
        await tab(1); await click(f.name);
        for (const [id, name] of gears) { await tab(1); await click('Transform: ' + name); await wait(1600); check(`${name} can be put on`, await P.evaluate((i) => window.__game.player.gear === i, id), await P.evaluate(() => String(window.__game.player.gear))); await press(P, 'KeyZ', 900); noErrors(name); }
        await tab(1); await click('Back to your normal body'); check('and taken off', await P.evaluate(() => !window.__game.player.gear));
      }
      await P.evaluate(() => window.GAME.TEST.travel('dawn')); await wait(500);
      for (const f of fruits.filter((x) => x.hybrid)) {
        await tab(1); await click(f.name);
        const forms = (await rows()).filter((r) => r.startsWith('Form: '));
        for (const [i, r] of forms.entries()) { await tab(1); await click(r); await wait(1200); check(`${f.name}: ${r}`, await P.evaluate((w) => window.__game.player.form === w, i ? 'dragon' : 'hybrid'), await P.evaluate(() => String(window.__game.player.form))); await press(P, 'KeyZ', 900); noErrors(f.name + ' ' + r); }
        await tab(1); await click('Back to your normal body');
      }
      await tab(1); await click(fruits.find((f) => f.id === 'hie') ? fruits.find((f) => f.id === 'hie').name : fruits[1].name);
      const m0 = await P.evaluate(() => window.GAME.TEST.masteryLv(window.__game.player.fruit)); await plus('Mastery', -1);
      const m1 = await P.evaluate(() => [window.GAME.TEST.masteryLv(window.__game.player.fruit), window.__game.player.tf.max]);
      check('mastery can be set', m1[0] === m0 - 1 && !m1[1], JSON.stringify([m0, m1]));
      await click('Remove the fruit'); check('the fruit can be removed', await P.evaluate(() => !window.__game.player.fruit));
      noErrors('fruits');
    }

    if (part('clothing')) {
      await tab(2); const all = await P.evaluate(() => { const L = Object.values(window.GAME.DB).filter((d) => d.wardrobe || d.cat === 'armor' || d.cat === 'accessory'); return { pieces: L.map((d) => [d.id, d.name]), sets: [...new Set(L.map((d) => d.set).filter(Boolean))] }; });
      console.log(all.pieces.length + ' pieces, ' + all.sets.length + ' sets');
      check('the mirror shows the pirate', await P.evaluate(() => !!document.querySelector('#devmir canvas')));
      let off = [];
      for (const n of all.sets) { await click(n + ' set'); const ok = await P.evaluate((n) => { const g = window.GAME, want = Object.values(g.DB).filter((d) => d.set === n).map((d) => d.id), on = ['head', 'body', 'legs', 'acc1', 'acc2'].map((s) => (g.inv.get(g.inv.equip[s]) || {}).id); return want.every((i) => on.includes(i)); }, n); if (!ok) off.push(n); }
      check('every character set goes on whole', !off.length, off.join(', '));
      await click('Take everything off'); off = [];
      const nameOf = new Map(); for (const [, n] of all.pieces) nameOf.set(n, (nameOf.get(n) || 0) + 1);
      for (const [id, name] of all.pieces) {
        const ok = await P.evaluate(([id, n]) => { const g = window.GAME, list = () => ['head', 'body', 'legs', 'acc1', 'acc2'].map((s) => (g.inv.get(g.inv.equip[s]) || {}).id); const L = [...document.querySelectorAll('#mbody > div:not(.tabs) > button.mi')], all = Object.values(g.DB).filter((d) => (d.wardrobe || d.cat === 'armor' || d.cat === 'accessory') && d.name === n), b = L.filter((q) => (q.querySelector('b') || q).textContent === n)[all.findIndex((d) => d.id === id)]; if (!b) return false; if (list().includes(id)) return true; b.click(); return list().includes(id); }, [id, name]);
        if (!ok) off.push(id);
      }
      check('every piece goes on', !off.length, off.join(', '));
      await click('Take everything off'); const bare = await P.evaluate(() => window.GAME.stats.def);
      const bonus = await P.evaluate(() => { const g = window.GAME, d = Object.values(g.DB).filter((q) => q.set).sort((a, b) => (b.def || 0) - (a.def || 0))[0]; return [d.set, document.querySelector('#devmir').textContent]; });
      await click(bonus[0] + ' set'); const worn = await P.evaluate(() => [window.GAME.stats.def, document.querySelector('#devmir').textContent]);
      check('equipment bonuses apply and are shown', worn[0] > bare && /Defense \d+ \(\+/.test(worn[1]), JSON.stringify([bare, worn]));
      await P.screenshot({ path: path.join(dir, 'clothing.png') });
      await P.fill('.dvq', 'mihawk'); check('clothes can be searched', (await rows()).length < 12 && (await rows()).length > 2);
      await P.fill('.dvq', '');
      await click('Close'); check('closing takes the mirror away', await P.evaluate(() => !document.querySelector('#devmir') || getComputedStyle(document.querySelector('#devmir')).display === 'none'));
      noErrors('clothing');
    }

    if (part('haki')) {
      await tab(3); await click('Learn everything');
      const full = await P.evaluate(() => [window.HAKITREE.spentIn(window.GAME.haki()), Object.values(window.HAKITREE.NODES).every((n) => window.GAME.haki()[n.id] === n.ranks)]);
      check('every Haki skill is learned', full[1], JSON.stringify(full));
      await P.evaluate(() => window.GAME.save()); await P.reload(); await ready(P);
      check('...and survives a reload of the test save', await P.evaluate(() => window.HAKITREE.spentIn(window.GAME.haki())) === full[0]);
      await press(P, 'KeyV', 400); check('Armament hardens', await P.evaluate(() => window.__game.player.haki > 0));
      await tab(3); await click('Test: a Marine in front of you'); await wait(300); await press(P, 'KeyV', 600); check('Supreme King bursts', await P.evaluate(() => window.__game.player.kingCd > 0));
      await tab(3); await click('Test: the Marine Captain'); await wait(300);
      await tab(3); await click('Reset Haki skill points'); check('the points can be reset', await P.evaluate(() => !Object.keys(window.GAME.haki()).length));
      const first = await P.evaluate(() => window.HAKITREE.NODES.sense.name); await plus(first, 1); check('one skill can be set alone', await P.evaluate(() => window.GAME.haki().sense === 1));
      await plus(first, -1); check('and taken back', await P.evaluate(() => !window.GAME.haki().sense));
      noErrors('haki');
    }

    if (part('pirate')) {
      await P.evaluate(() => window.GAME.DEV.clear());
      await tab(4); await plus('Level', 10); await plus('Level', 10); check('the level can be set', await P.evaluate(() => window.GAME.level() > 15), await P.evaluate(() => String(window.GAME.level())));
      for (let i = 0; i < 12; i++) await plus('Level', 10); check('never past 100', await P.evaluate(() => window.GAME.level() === 100));
      for (let i = 0; i < 12; i++) await plus('Level', -10); check('and back to 1', await P.evaluate(() => window.GAME.level() === 1));
      const s0 = await P.evaluate(() => window.GAME.A.str); await plus('Strength', 5); check('an attribute can be raised', await P.evaluate(() => window.GAME.A.str) === s0 + 5);
      await plus('Strength', -5);
      const c0 = await P.evaluate(() => window.GAME.inv.coins); await plus('Berry', 100000); check('Berry can be set', await P.evaluate(() => window.GAME.inv.coins) === c0 + 100000);
      await P.evaluate(() => { const p = window.__game.player; p.hp = 1; p.st = 1; }); await click('Restore health and stamina'); check('health and stamina come back', await P.evaluate(() => { const p = window.__game.player; return p.hp === p.maxHp && p.st === p.maxSt; }));
      const races = await P.evaluate(() => CC.RACES.map((r) => [r.id, r.name])); let off = [];
      await tab(4);
      for (const [id, name] of [...races.slice(1), races[0]]) { await tab(4); await click(name); await wait(300); await ready(P); await P.waitForFunction(() => window.__game.menu.open === 'dev', null, { timeout: 5000 }).catch(() => {}); if ((await P.evaluate(() => window.GAME.PC.race)) !== id) off.push(name); }
      check(`all ${races.length} races can be tried, and the menu comes back`, !off.length && await P.evaluate(() => window.__game.menu.open === 'dev'), off.join(', '));
      check('back to human, back to the same attributes', await P.evaluate(() => window.GAME.A.str === 10 && window.GAME.A.wil === 8), await P.evaluate(() => JSON.stringify(window.GAME.A)));
      await tab(4); await plus('Level', 10); await click('Reset character progression'); check('a reset asks twice', await P.evaluate(() => window.GAME.level() > 1));
      await click('Select again to confirm'); await wait(300); await ready(P);
      check('the progression is reset, the pirate stays', await P.evaluate(() => window.GAME.level() === 1 && !Object.keys(window.GAME.haki()).length && window.GAME.PC.name === 'Real' && window.GAME.inv.coins === 777), await P.evaluate(() => JSON.stringify([window.GAME.level(), window.GAME.inv.coins])));
      noErrors('pirate');
    }

    if (part('enemies')) {
      await P.evaluate(() => { window.DEVMODE.state.god = true; });
      await tab(5); const kinds = await P.evaluate(() => Object.entries(COMBAT.ENEMIES).filter(([k]) => k !== 'admiral' && k !== 'lightclone').map(([k, e]) => [k, e.name]));
      console.log(kinds.length + ' enemies');
      for (const [k, name] of kinds) { await P.evaluate(() => window.GAME.DEV.clear()); await tab(5); await click(name); const got = await P.evaluate((k) => window.__game.enemies.some((e) => e.kind === k && e.alive), k); check(`spawns ${name}`, got); await wait(2500); noErrors(name); }
      await P.evaluate(() => window.GAME.DEV.clear()); await tab(5); await plus('Enemy level', 10); await plus('Enemy level', 10); await click('Marine');
      const hp = await P.evaluate(() => window.__game.enemies.at(-1).maxHp); check('the enemy level changes a Marine', hp > 140, String(hp));
      await tab(5); await click('Bring enemies to 30% health'); check('enemies can be brought down to a share', await P.evaluate(() => { const e = window.__game.enemies.at(-1); return Math.abs(e.hp / e.maxHp - .3) < .02; }));
      await tab(5); await click('Reset the enemies of this place'); check('the place is reset', await P.evaluate(() => window.__game.enemies.filter((e) => e.alive).length > 0));
      await tab(5); await click('Start the fight'); await wait(4000);
      check('Kizaru’s fight starts from the menu', await P.evaluate(() => window.GAME.place().id === window.GROVE13.ID && window.ENCOUNTER.state === 'running'), await P.evaluate(() => window.GAME.place().id + ' ' + window.ENCOUNTER.state));
      for (const n of [2, 3]) { await tab(5); await click(`Jump to phase ${n}`); await wait(5000); check(`phase ${n}`, await P.evaluate((n) => window.ENCOUNTER.phase === n, n)); }
      await tab(5); await click('Admiral tools panel'); check('the old Admiral tools open from here', await P.evaluate(() => !!document.querySelector('#dev:not(.off)')));
      await tab(5); await click('Admiral tools panel'); await tab(5); await click('Reset the fight'); await click('Close'); await wait(500);
      check('the fight can be reset', await P.evaluate(() => window.ENCOUNTER.state === 'idle'));
      noErrors('enemies');
    }

    if (part('world')) {
      await tab(6); const places = await P.evaluate(() => PLACES.ids().map((id) => [id, PLACES.nameOf(id) || id])); console.log(places.length + ' places');
      let off = [];
      for (const [id] of places) { await P.evaluate((id) => window.GAME.TEST.travel(id), id); const there = await P.waitForFunction((id) => window.GAME.place().id === id && !window.GAME.TRAVEL.on, id, { timeout: 20000 }).then(() => true, () => false); if (!there) off.push(id); await wait(150); }
      check('every place can be reached', !off.length, off.join(', ')); noErrors('travel');
      await tab(6); await P.fill('.dvq', 'marine port'); await click('Marine Port'); await wait(1500); check('a place from the list', await P.evaluate(() => window.GAME.place().id === window.PORT.ID));
      await tab(6); await P.fill('.dvq', ''); await click('Go to the campfire of Dawn Island'); await wait(1500); check('the campfire checkpoint', await P.evaluate(() => window.GAME.place().id === 'dawn' && Math.hypot(window.__game.player.x - 448, window.__game.player.y - 478) < 60));
      await tab(6); await click('Marine Captain (Dawn Island)'); await wait(600); check('the Marine Captain’s place', await P.evaluate(() => window.__game.player.x > 800));
      await P.evaluate(() => { window.__game.player.hp = 5; }); await tab(6); await click('Rest here'); check('rest restores', await P.evaluate(() => { const p = window.__game.player; return p.hp === p.maxHp; }));
      await P.evaluate(() => { window.DEVMODE.state.god = false; }); await tab(6); await click('Fall here'); await wait(300); check('defeat can be tested', await P.evaluate(() => window.__game.player.state === 'dead')); await wait(4500); check('...and waking up', await P.evaluate(() => window.__game.player.state !== 'dead'));
      noErrors('world');
    }

    if (part('save')) {
      await tab(7); await click('Start again from a copy of my real pirate'); await click('Select again to confirm'); await wait(300); await ready(P);
      check('a fresh copy of the real pirate', await P.evaluate(() => window.GAME.PC.name === 'Real' && window.GAME.inv.coins === 2011), await P.evaluate(() => String(window.GAME.inv.coins)));
      await tab(7); await click('Brand new default test pirate'); await click('Select again to confirm'); await wait(300); await ready(P);
      check('a default test pirate', await P.evaluate(() => window.GAME.PC.name === 'Nameless' && window.MDSGATE.isolated));
      await P.evaluate(() => { window.DEVMODE.state.stam = true; }); await tab(7); await click('Restore default test settings'); check('default settings', await P.evaluate(() => !window.DEVMODE.state.stam));
      // the character creator, inside a developer session, writes the test pirate only
      await P.goto(S.url.replace('game.html', 'index.html')); await wait(1500); await P.evaluate(() => { localStorage.setItem('mds.player', '{"name":"made in a test"}'); localStorage.setItem('mds.unlocks', '{"x":1}'); }); await P.goto(S.url); await ready(P);
      await tab(7); await click('Leave Developer Testing Mode'); await wait(300); await ready(P);
      check('leaving returns to the real pirate', await P.evaluate(() => !window.GAME.TEST && window.GAME.PC.name === 'Real' && window.GAME.inv.coins === 2011), await P.evaluate(() => window.GAME.PC.name + ' ' + window.GAME.inv.coins));
      await P.goto(S.url + '?dev=1'); await P.waitForFunction(() => window.DEVMODE, null, { timeout: 15000 }); check('a remembered key opens at once', true);
      await P.goto(S.url + '?dev=0'); await wait(800); await ready(P); check('?dev=0 leaves', await P.evaluate(() => !window.GAME.TEST));
      noErrors('save');
    }
    // ---- the point of it all: after everything above, the normal entries are still byte for byte what they were when the session began ----
    if (!await P.evaluate(() => window.MDSGATE.isolated)) await unlock(P); const after = await snapshot(P);
    check('the normal save is byte for byte untouched by everything done in the session', after === inside || (part('save') && untimed(after) === untimed(inside)), diff(inside, after));
    await P.goto(S.url + '?dev=0'); await wait(800); await ready(P);
    noErrors('end');
    console.log('pictures in ' + dir);
  }
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
