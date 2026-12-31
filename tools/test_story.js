// node tools/test_story.js         — the first quest played from start to end by one pirate
// node tools/test_story.js online  — two browsers in one room (needs the npm package `peer`: PEER_DIR=/path/with/node_modules)
'use strict';
const { start } = require('./test_ope.js');
let passed = 0, failed = 0; const check = (name, v, more = '') => { if (v) passed++; else failed++; console.log(v ? '  ok  ' : '  FAIL', name, v ? '' : more); };
const end = () => { console.log(passed, 'passed,', failed, 'failed'); process.exitCode = failed ? 1 : 0; };

// the moves of a player, for either harness
function pirate(page, run, key) {
  const ev = (f, a) => page.evaluate(f, a);
  const P = {
    ev, run,
    st: () => ev(() => ({ s: STORYCORE.at(STORY.state), v3: STORY.state.v3, miss: STORY.state.miss, got: Object.keys(STORY.state.got), flags: Object.keys(STORY.state.flags), place: GAME.place().id })),
    put: (x, y) => ev(([x, y]) => { window.GAME.DEV.put(window.__game.player, x * 16 + 8, y * 16 + 8); }, [x, y]),
    through: async (pick) => { for (let i = 0; i < 90; i++) { const s = await ev((want) => { const u = STORYUI.state; if (!u.open) return null; const l = u.lines[u.i]; return l && l.ask ? { k: Math.max(0, l.say.findIndex((o) => want && o[0].includes(want))) } : 0; }, pick || ''); if (s == null) return; if (s) { for (let k = 0; k < s.k; k++) await key('KeyS'); await key('Enter'); } else await key('KeyE'); await run(300); } },
    use: async (x, y, pick) => { await P.put(x, y); await run(350); await key('KeyE'); await run(400); await P.through(pick); await run(300); },
    god: () => ev(() => { const p = window.__game.player; if (p.state !== 'dead') p.hp = p.maxHp; }),
    foes: () => ev(() => window.__game.enemies.map((e) => ({ k: e.kind, hp: e.hp, alive: e.alive }))),
    fell: (boss) => ev((boss) => { for (const e of window.__game.enemies) if (e.alive && (e.kind === 'q1_boss') === boss) { e.hp = 0; e.alive = false; e.state = 'dead'; e.deadT = 0; } }, boss),
    bag: () => ev(() => ({ items: GAME.inv.items.filter((i) => i.id.startsWith('q1')).map((i) => `${i.id}×${i.qty || i.n || 1}`), coins: GAME.inv.coins })),
  };
  return P;
}

async function solo() {
  const T = await start(), { page, run } = T, A = pirate(page, run, (k) => T.key(k));
  await A.ev(() => { window.GAME.DEV.clear(); window.GAME.travel('sab-yard'); }); await run(3000);
  await A.use(167.4, 50.6, 'Not right now'); check('“not right now” leaves the quest where it was', (await A.st()).s === 'meet');
  await A.use(167.4, 50.6); check('Den: accepted', (await A.st()).s === 'clues');
  await A.use(156.8, 50.4); await A.put(174, 50.2); await run(350); await T.key('KeyE'); await run(1500); check('up the gangplank to the cabin', (await A.st()).place === 'q1-cabin');
  await A.use(18, 10.4); await A.use(33, 9.6); check('three clues', (await A.st()).s === 'report', JSON.stringify(await A.st()));
  await A.use(20, 21); await run(1500); await A.use(167.4, 50.6); check('reported', (await A.st()).s === 'valves');
  await A.use(160, 50.4); let s = await A.st(); check('wrong valve: nothing breaks', s.s === 'valves' && s.miss === 1);
  for (const x of [178.5, 160, 163.4]) await A.use(x, 50.4); await run(6000); await A.through(); check('one, two, three opens the hatch', (await A.st()).s === 'enter');
  await A.put(170, 50.4); await run(350); await T.key('KeyE'); await run(1800); check('into the compartment', (await A.st()).s === 'confront');
  await A.put(39, 13); await run(1500); check('four of the salvage crew', (await A.foes()).filter((e) => e.alive).length === 4); await A.through(); await run(500); check('the fight starts after the talk', (await A.st()).s === 'crew');
  for (let i = 0; i < 20; i++) { await run(1000); await A.god(); }
  check('nobody at the warning line: more of them come, once', (await A.st()).flags.includes('ALARM_RUNG') && (await A.foes()).length === 5, JSON.stringify(await A.foes()));
  await A.fell(false); await run(4000); check('crew beaten, the Enforcer arrives', (await A.st()).s === 'arrive' && (await A.foes()).filter((e) => e.alive).length === 1);
  await A.through(); await run(500); check('the fight with the Enforcer', (await A.st()).s === 'boss');
  // dying: the investigation is kept, the enemies are back when you return
  await A.ev(() => { const p = window.__game.player; p.hp = 1; p.poison = 30; p.poisonImm = 99; }); await run(1500); check('a fallen pirate', await A.ev(() => window.__game.player.state === 'dead'));
  await run(2000); for (const k of ['KeyE', 'Enter', 'Space']) await T.key(k); await run(4000);
  check('after dying the quest is where it was', (await A.st()).s === 'boss');
  await A.ev(() => window.GAME.travel('q1-hold', 'q1-ladder')); await run(2500); await A.god(); await A.put(38, 14); await run(1000);
  const again = await A.foes(); check('one Enforcer again, at full health', again.length === 1 && again[0].alive && again[0].hp >= 1100, JSON.stringify(again));
  await A.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.hp = Math.floor(e.maxHp * .39); }); for (let i = 0; i < 4; i++) { await run(800); await A.god(); }
  check('at two fifths the beam breaks', await A.ev(() => STORYFIGHTS.broken()));
  await A.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.hp = 0; }); for (let i = 0; i < 14; i++) { await run(1000); await A.god(); } await A.through(); await run(500); check('the Enforcer falls', (await A.st()).s === 'recover');
  await A.use(39, 8); await A.use(41.5, 8); await run(800); check('pin and map', (await A.st()).s === 'return', JSON.stringify(await A.st()));
  let b = await A.bag(); check('one of each quest item', b.items.length === 2 && b.items.every((i) => i.endsWith('×1')), JSON.stringify(b));
  await A.ev(() => window.GAME.travel('sab-yard')); await run(2500); await A.use(167.4, 50.6); await run(12000); check('the quest is complete', (await A.st()).s === 'done', JSON.stringify(await A.st()));
  const paid = await A.bag(); check('the next objective is in the journal', await A.ev(() => /number 13/.test(STORY.journal())));
  await page.reload(); await page.waitForFunction(() => window.__game); await run(1500);
  check('after reloading it stays complete', await A.ev(() => STORYCORE.at(STORY.state) === 'done'));
  check('and is not paid twice', paid.coins > 2000 && (await A.bag()).coins === paid.coins, JSON.stringify([paid, await A.bag()]));
  check('no errors', !T.errors.length, T.errors.slice(0, 4).join(' | '));
  await T.close(); end();
}
(process.argv[2] === 'online' ? require('./test_story_online.js')(check, pirate, end) : solo()).catch((e) => { console.error(e); process.exit(1); });
