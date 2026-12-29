// Developer Testing Mode: the menu. It is one more page of the game's own menu (same panel, keys and controller), with a tab for each thing to test.
// It starts only after dev-gate.js has checked the developer key, and only in a developer session: separate save, no online play.
// Everything goes through GAME and GAME.TEST (game.js): no rule of the game is copied or changed here.
'use strict';
(() => {
  const GATE = window.MDSGATE; if (!GATE || !GATE.isolated) return;
  GATE.ready.then((ok) => { if (ok) start(); });

  function start() {
    const G = window.GAME, T = G.TEST, p = G.player, DB = G.DB, { floor, max, min } = Math;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const admiral = window.DEVTOOLS();
    const TABS = ['Weapons', 'Fruits', 'Clothing', 'Haki', 'Pirate', 'Enemies', 'World', 'Save'];
    const S = { tab: 0, q: TABS.map(() => ''), god: false, stam: false, nocd: false, count: 1, foeLv: 0, sure: '', then: null, typing: false };

    const css = document.createElement('style'); css.textContent = `
      #devbadge{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:9;padding:1px 10px;font:18px 'Jersey 15',monospace;color:#ffd66a;background:var(--ink,rgba(20,14,18,.72));border:1px solid var(--ln,#a8884a);border-radius:0;pointer-events:none}
      #menu[data-id=dev] .tabs .mi{width:auto}
      .dvq{display:block;width:100%;margin:0 0 6px;padding:4px 10px;font:22px 'Jersey 15',monospace;color:#4a2a1c;background:#fbf0d0;border:3px solid #a8763c;outline:none}
      .dvh{margin:10px 0 2px;font-size:22px;color:var(--gold)}.dvp{margin:2px 0;font-size:19px;line-height:1.15}
      #menu[data-id=dev] .mi .stp{display:inline-block;min-width:40px;margin-left:4px;padding:0 6px;text-align:center;border:3px solid #a8763c;background:#dcc290;color:#4a2a1c;cursor:pointer}
      #menu[data-id=dev] .mi .val{display:inline-block;min-width:110px;text-align:center}
      #devmir{position:absolute;right:26px;top:104px;width:230px;text-align:center;font-size:16px;line-height:1.05;color:var(--txt)}
      #devmir canvas{image-rendering:pixelated;cursor:pointer}
      #menu:not([data-id=dev]) #devmir{display:none}
      html #menu[data-id=dev] #mbody.dvm{padding-right:250px!important}`;
    document.head.appendChild(css);
    const badge = document.createElement('div'); badge.id = 'devbadge'; badge.textContent = 'DEVELOPER TEST SAVE · offline · ` opens the menu'; document.body.appendChild(badge);

    // ---- small builders, on top of the menu's own item ----
    let MI = null;
    const head = (t) => ({ html: `<div style="flex:1;color:var(--gold)">— ${t} —</div>`, fn: null, cls: 'dis' });
    const note = (t) => ({ html: `<div style="flex:1"><small>${t}</small></div>`, fn: null, cls: 'dis' });
    const row = (name, sub, fn, mark = '') => MI(`<div style="flex:1"><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</div>${mark ? `<b style="color:var(--good)">${mark}</b>` : ''}`, fn);
    // a value with − and + : click them, or use the left and right keys
    function step(name, value, steps, set, sub = '') {
      const b = (d) => `<span class="stp ui-click" data-d="${d}">${d > 0 ? '+' : '−'}${Math.abs(d) === 1 ? '' : Math.abs(d).toLocaleString('en')}</span>`;
      const it = MI(`<div style="flex:1"><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</div><div>${[...steps].reverse().map((d) => b(-d)).join('')}<span class="val">${value}</span>${steps.map(b).join('')}</div>`, () => it.adj(1));
      it.adj = (dir, d = dir * steps[0]) => { set(d); again(); };
      return it;
    }
    const flip = (name, key, sub) => row(name, sub, () => { S[key] = !S[key]; if (key === 'god' && !S.god) p.invuln = 0; again(); }, S[key] ? 'ON' : '');
    // something that throws work away asks twice
    const careful = (id, name, sub, fn) => row(S.sure === id ? 'Select again to confirm' : name, sub, () => { if (S.sure === id) { S.sure = ''; fn(); } else { S.sure = id; again(); } });

    // the page stays open after an action (some ways of the game close the menu by themselves)
    function again() { const at = T.menu.cur, tab = S.tab; if (T.menu.open !== 'dev') T.openMenu('dev'); T.menu.tab = S.tab = tab; T.menu.cur = at; T.renderMenu(); }
    const shut = () => { while (T.menu.open) T.closeMenu(); };
    function open(tab = S.tab) { if (window.HAKIUI && window.HAKIUI.isOpen) return; T.openMenu('dev'); T.menu.tab = S.tab = tab; T.renderMenu(); }
    const key = (a) => { try { return T.keyOf(a); } catch (e) { return a; } };

    // ---- weapons ----
    const inHand = () => G.inv.get(G.inv.equip.main);
    function take(id, slot = 'main') { let e = G.inv.items.find((x) => x.id === id && !Object.values(G.inv.equip).includes(x.uid)) || G.inv.items.find((x) => x.id === id); if (!e || (slot === 'off' && G.inv.equip.main === e.uid)) e = G.inv.add(id); G.equipSlot(slot, e.uid); T.save(); }
    function weapons(q) {
      const e = inHand(), w = p.wb.w, L = Object.values(DB).filter((d) => d.cat === 'weapon' && !d.hidden && d.id !== 'unarmed'), items = [];
      items.push(row('Unequip', 'Bare hands', () => { G.equipSlot('main', null); G.equipSlot('off', null); G.equipSlot('third', null); T.save(); again(); }, e ? '' : 'On'));
      if (e) items.push(step(`Upgrade of ${esc(DB[e.id].name)}`, `+${e.up || 0}`, [1, 5], (d) => T.upgrade(e, max(0, min(10, (e.up || 0) + d))), `Damage ${Math.round(DB[e.id].dmg * (1 + .06 * (e.up || 0)))} · attack with your attributes ${p.wb.atk}`));
      if (e) items.push(row('A second copy in the off hand', 'For styles with two swords', () => { take(e.id, 'off'); again(); }));
      items.push(row('Reset cooldowns', `Abilities: ${key('skill')} and ${key('skill2')}`, () => { T.cooldowns(); G.DEV.refill(); again(); }), flip('No cooldowns', 'nocd'));
      items.push(head(`${L.length} weapons`));
      for (const d of L.filter((x) => x.name.toLowerCase().includes(q))) { const it = row(esc(d.name), [d.skill && `${key('skill')} ${esc(d.skill.name)}`, d.skill2 && `${key('skill2')} ${esc(d.skill2)}`, esc(d.kind)].filter(Boolean).join(' · '), () => { take(d.id); again(); }, w.id === d.id ? 'On' : ''); it.icon = () => G.itemIcon(d, 36); items.push(it); }
      return { html: `<p class="dvp">Pick a weapon to put it in your hand, then close the menu and press <b>${key('skill')}</b> and <b>${key('skill2')}</b>.</p>`, items, search: 'Search weapons' };
    }

    // ---- devil fruits ----
    function fruits(q) {
      const F = p.fruit && COMBAT.FRUITS[p.fruit], L = Object.values(COMBAT.FRUITS), items = [];
      if (F) {
        const X = T.mastOf(F.id).xp, lv = T.masteryLv(F.id);
        items.push(head(`${esc(F.name)}`));
        items.push(step('Mastery', `${lv} of ${X.length}`, [1], (d) => T.mastery(lv + d), p.tf.max ? 'Fully unlocked, as from the test chest' : 'Set by hand: only what this level gives is open'));
        items.push(row('Unlock everything', 'Full mastery, every move and form', () => { T.fruit(F.id); again(); }, p.tf.max ? 'On' : ''));
        const moves = F.moves.map((m, i) => `${key('fruit' + (i + 1))} ${esc(m.name)}`).join(' · ');
        items.push(note(moves || (F.room ? `${esc(F.room.title)} on ${key('gear')}` : 'Its techniques are on its own keys')));
        items.push(row('Try the moves', 'Closes the menu', () => { T.cooldowns(); G.DEV.refill(); shut(); }), flip('No cooldowns', 'nocd'));
        if (F.gears) for (const g of COMBAT.GEARS.filter((x) => x.ready)) items.push(row(`Transform: ${g.name}`, g.awakening ? 'This is the awakening of the fruit' : '', () => { if (g.quest && !p.tf[g.quest]) T.fruitForm(g.id); shut(); T.gear(g.id); }, p.gear === g.id ? 'On' : ''));
        if (F.hybrid) items.push(row(`Form: ${F.hybrid.name || 'Hybrid'}`, '', () => { if (!p.tf.max) T.fruit(F.id); shut(); T.shape('hybrid'); }, p.form === 'hybrid' ? 'On' : ''));
        if (F.full) items.push(row(`Form: ${F.full.name || 'Full'}`, 'Needs open sky: not inside a room', () => { if (G.place().room) return G.toast('Not indoors.'); if (!p.tf.max) T.fruit(F.id); shut(); T.shape('dragon'); }, p.form === 'dragon' ? 'On' : ''));
        if (p.gear || p.form) items.push(row('Back to your normal body', '', () => { if (p.gear) T.gear(null); if (p.form) T.shape(null); again(); }));
        if (!F.gears) items.push(note('Awakening: not in the game yet for this fruit'));
        items.push(row('Remove the fruit', 'You can swim again', () => { T.fruit(null); again(); }));
      }
      items.push(head(`${L.length} fruits`));
      for (const f of L.filter((x) => x.name.toLowerCase().includes(q))) { const it = row(`<span style="color:${f.color}">${esc(f.name)}</span>`, f.moves.map((m) => esc(m.name)).join(' · '), () => { T.fruit(f.id); T.menu.cur = 0; again(); }, p.fruit === f.id ? 'Active' : ''); it.icon = () => PX.icon('fruit_' + f.id, 4, { c: f.color, d: f.dark }); items.push(it); }
      return { html: '', items, search: 'Search fruits' };
    }

    // ---- clothes ----
    const WEARS = ['head', 'body', 'legs', 'acc1', 'acc2'];
    const clothes = () => Object.values(DB).filter((d) => d.wardrobe || d.cat === 'armor' || d.cat === 'accessory');
    const sets = () => [...new Set(clothes().map((d) => d.set).filter(Boolean))];
    const wornIds = () => new Set(WEARS.map((s) => (G.inv.get(G.inv.equip[s]) || {}).id).filter(Boolean));
    const coat = (id) => !!(WEAR.LOOKS[id] && WEAR.LOOKS[id].coat), slotFor = (d, taken) => (d.cat !== 'accessory' ? d.part : !taken.acc1 ? 'acc1' : !taken.acc2 ? 'acc2' : 'acc1');
    function wear(d) {
      const on = WEARS.find((s) => (G.inv.get(G.inv.equip[s]) || {}).id === d.id); if (on) G.equipSlot(on, null);
      else { const e = G.inv.items.find((x) => x.id === d.id) || G.inv.add(d.id), c = coat(d.id) && ['acc1', 'acc2'].find((s) => coat((G.inv.get(G.inv.equip[s]) || {}).id)); G.equipSlot(c || slotFor(d, G.inv.equip), e.uid); }
      T.save();
    }
    function wearSet(name) { for (const s of WEARS) G.equipSlot(s, null); for (const d of clothes().filter((x) => x.set === name)) { const e = G.inv.items.find((x) => x.id === d.id) || G.inv.add(d.id); G.equipSlot(slotFor(d, G.inv.equip), e.uid); } T.save(); }
    // the row of the mirror: what you wear, with the thing under the cursor on top
    function lookWith(list) {
      const row0 = window.MIRROR.rowOf(G.inv.equip); if (!list.length) return { row: row0, kind: p.wb.kind };
      const taken = {}; if (list.length > 1) for (const s of WEARS) row0[WEAR.SLOTS.indexOf(s)] = null;
      for (const d of list) { const s = slotFor(d, taken); taken[s] = 1; const i = WEAR.SLOTS.indexOf(s); if (i >= 0) row0[i] = d.id; }
      return { row: row0, kind: p.wb.kind };
    }
    let mirror = null;
    function bonuses() {
      const bare = { ...G.inv.equip }; for (const s of WEARS) bare[s] = null;
      const now = G.computeStats(), no = G.computeStats(bare), n = (v) => Math.round(v * 100) / 100;
      const L = [['Health', 'maxHp'], ['Stamina', 'maxSt'], ['Defense', 'def'], ['Poise', 'poise'], ['Load', 'load']].map(([t, k]) => `${t} ${n(now[k])}${now[k] !== no[k] ? ` (${now[k] > no[k] ? '+' : ''}${n(now[k] - no[k])})` : ''}`);
      for (const [t, k] of [['Speed', 'speedMul'], ['Healing', 'healMul'], ['Roll cost', 'dodgeCostMul'], ['Damage taken on guard', 'blockMul'], ['Berry', 'coinMul'], ['Lock-on range', 'lockMul']]) { const r = now[k] / (no[k] || 1) - 1; if (Math.abs(r) > .001) L.push(`${t} ${r > 0 ? '+' : ''}${Math.round(r * 100)}%`); }
      return L.join('<br>');
    }
    function clothing(q) {
      const on = wornIds(), L = clothes(), items = [];
      items.push(row('Take everything off', '', () => { for (const s of WEARS) G.equipSlot(s, null); T.save(); again(); }));
      const found = sets().filter((n) => n.toLowerCase().includes(q));
      if (found.length) items.push(head(`${found.length} character sets`));
      for (const n of found) { const its = L.filter((d) => d.set === n), it = row(`${esc(n)} set`, its.map((d) => esc(d.name)).join(' · '), () => { wearSet(n); again(); }, its.every((d) => on.has(d.id)) ? 'On' : ''); it.look = its; items.push(it); }
      items.push(head(`${L.length} pieces`));
      for (const d of L.filter((x) => `${x.name} ${x.set || ''} ${x.part || x.cat}`.toLowerCase().includes(q))) { const it = row(esc(d.name), [d.cat === 'accessory' ? 'accessory' : d.part, d.def ? `Defense ${d.def}` : '', d.passive && esc(d.passive)].filter(Boolean).join(' · '), () => { wear(d); again(); }, on.has(d.id) ? 'On' : ''); it.look = [d]; it.icon = () => G.itemIcon(d, 36); items.push(it); }
      return { html: '<p class="dvp">Move over a piece to see it on you. Select it to put it on or take it off.</p>', items, search: 'Search clothes and sets', mirror: true };
    }
    function showMirror(items) {
      if (!mirror) { const el = document.createElement('div'); el.id = 'devmir'; const M = window.MIRROR.make({ w: 72, h: 88, z: 3 }); M.el.style.width = '180px'; el.appendChild(M.el); const t = document.createElement('div'); el.appendChild(t); mirror = { el, M, t }; }
      const panel = document.querySelector('#menu .panel'); if (mirror.el.parentNode !== panel) panel.appendChild(mirror.el);
      const at = (i) => { mirror.M.show(lookWith((items[i] && items[i].look) || [])); }; at(T.menu.cur); mirror.t.innerHTML = 'Click the picture to turn<br><br>' + bonuses();
      const list = [...document.querySelectorAll('#mbody > div:not(.tabs) > button.mi')]; list.forEach((b, i) => b.addEventListener('mouseenter', () => at(i)));
    }
    const dropMirror = () => { if (mirror) { mirror.el.remove(); mirror = null; } };

    // ---- haki ----
    function hakiTab() {
      const rec = G.haki(), H = window.HAKITREE, items = [];
      items.push(row('Learn everything', 'All three Haki, every rank', () => { T.hakiAll(); again(); }));
      items.push(row('Reset Haki skill points', '', () => { G.hakiReset(); again(); }));
      items.push(row('Reset Haki cooldowns', '', () => { T.cooldowns(); G.DEV.refill(); again(); }), flip('No cooldowns', 'nocd'));
      items.push(row('Test: a Marine in front of you', 'Armament: harden and hit · Supreme King: press the Haki key again', () => { T.spawn('marine', 1); shut(); }));
      items.push(row('Test: the Marine Captain', 'Observation: roll, parry and counter against him', () => { T.spawn('brute', 1); shut(); }));
      for (const b of H.BRANCHES) {
        items.push(head(b.name), row(`Learn all of ${b.name}`, '', () => { T.hakiAll(b.id); again(); }));
        for (const n of Object.values(H.NODES).filter((x) => x.branch === b.id)) items.push(step(esc(n.name), `${rec[n.id] || 0} of ${n.ranks}`, [1], (d) => T.haki(n.id, (rec[n.id] || 0) + d), esc(n.text)));
      }
      return { html: `<p class="dvp">Points spent: <b>${H.spentIn(rec)}</b> (a level ${G.level()} pirate normally has ${H.pointsAt(G.level())}; here there is no limit). Haki keys: <b>${key('haki')}</b>, the tree: <b>${key('hakitree')}</b>.</p>`, items };
    }

    // ---- the pirate ----
    function playerRecord() {
      let r = null; try { r = JSON.parse(localStorage.getItem('mds.player')); } catch (e) {} if (r && r.attributes) return r;
      const PC = G.PC; return { ...PC, missing: undefined, attributes: Object.fromEntries(G.PROG.ATTRS.map((a) => [a.id, T.attrBase(a.id)])) };
    }
    function reload() { try { sessionStorage.setItem('mds.dev.tab', S.tab); } catch (e) {} location.reload(); }
    function race(id) {
      const r = playerRecord(), mods = (k) => (CC.RACES.find((x) => x.id === k) || {}).mods || {};
      for (const a in r.attributes) r.attributes[a] = max(1, min(G.PROG.CONFIG.attrMax, r.attributes[a] - (mods(r.race)[a] || 0) + (mods(id)[a] || 0)));
      r.race = id; T.save(); localStorage.setItem('mds.player', JSON.stringify(r)); reload();
    }
    function pirate(q) {
      const items = [], lv = G.level();
      items.push(row('Restore health and stamina', 'Also refills the healing flasks and ends poison', () => { G.DEV.refill(); again(); }));
      items.push(flip('Invulnerable', 'god'), flip('Endless stamina', 'stam'));
      items.push(head('Level and attributes'));
      items.push(step('Level', lv, [1, 10], (d) => T.level(lv + d), 'Spread evenly over the attributes'));
      for (const a of G.PROG.ATTRS) items.push(step(a.name, G.A[a.id], [1, 5], (d) => T.attr(a.id, G.A[a.id] + d), `Starts at ${T.attrBase(a.id)} for this pirate`));
      items.push(step('Berry', G.inv.coins.toLocaleString('en'), [1000, 100000], (d) => T.berry(G.inv.coins + d)));
      items.push(head('Race (the game reloads)'));
      for (const R of CC.RACES) items.push(row(R.name, esc(R.trait || R.desc), () => { if (R.id !== G.PC.race) race(R.id); }, R.id === G.PC.race ? 'On' : ''));
      items.push(head('Reset'));
      items.push(careful('prog', 'Reset character progression', 'Level, items, fruit, Haki, quests of the TEST pirate. Its name, look and race stay', resetProgress));
      return { html: `<p class="dvp">${esc(G.PC.name)} · level ${lv} · ${p.maxHp} health · ${p.maxSt} stamina · defense ${p.def}</p>`, items };
    }
    function resetProgress() { T.save(); GATE.freeze(); GATE.wipe(['mds.player']); reload(); }

    // ---- enemies and bosses ----
    const inArena = () => { const a = G.place().arena; return !!(a && a.admiral); };
    // go there first, then do it
    function at(place, fn) { if (G.place().id === place) { shut(); fn(); return; } S.then = { place, fn }; T.travel(place); }
    function admiralDo(k) { if (inArena()) { shut(); admiral.do[k](); } else at(window.GROVE13.ID, () => admiral.do[k]()); }
    function enemies(q) {
      const L = Object.entries(COMBAT.ENEMIES).filter(([k]) => k !== 'admiral' && k !== 'lightclone'), items = [], alive = T.enemies().filter((e) => e.alive);
      const boss = ([k, e]) => e.chief || k === 'brute' || e.bounty > 0 || e.hp >= 1000;
      items.push(row('Reset the enemies of this place', 'Ends any trial or boss fight and puts everybody back', () => { T.resetFoes(); again(); }));
      items.push(row('Remove all enemies', `${alive.length} here now`, () => { G.DEV.clear(); again(); }));
      items.push(step('Enemy level', S.foeLv || 'yours', [1, 10], (d) => { S.foeLv = max(0, min(G.PROG.CONFIG.levelMax, S.foeLv + d)); T.foeLevel(S.foeLv); }, 'Health and damage of ordinary enemies. Bosses have fixed numbers. 0 = your own level'));
      items.push(step('How many to spawn', S.count, [1], (d) => { S.count = max(1, min(6, S.count + d)); }));
      items.push(row('Bring enemies to 60% health', 'For phases that begin at a share of health', () => { T.hurtFoes(.6); shut(); }), row('Bring enemies to 30% health', '', () => { T.hurtFoes(.3); shut(); }), row('Bring enemies to 5% health', '', () => { T.hurtFoes(.05); shut(); }), flip('Invulnerable', 'god'));
      items.push(head('Admiral Kizaru (grove 13)'));
      items.push(row('Start the fight', '', () => admiralDo('fight')), row('Start with the first scene', '', () => admiralDo('intro')));
      for (const n of [1, 2, 3]) items.push(row(`Jump to phase ${n}`, '', () => admiralDo('p' + n)));
      items.push(row('Reset the fight', '', () => { if (inArena()) { admiral.do.reset(); admiral.do.forget(); } else G.toast('Go to grove 13 first.'); again(); }), row('Forget the victory', 'Scene, fight and reward from the start', () => { admiral.do.forget(); again(); }));
      items.push(row('Admiral tools panel', 'Every single technique, hitboxes, what the enemies think', () => { admiral.state.open = !admiral.state.open; admiral.draw(); shut(); }, admiral.state.open ? 'On' : ''));
      for (const [title, list] of [['Bosses', L.filter(boss)], ['Enemies', L.filter((x) => !boss(x))]]) {
        const found = list.filter(([, e]) => e.name.toLowerCase().includes(q)); if (found.length) items.push(head(title));
        for (const [k, e] of found) items.push(row(esc(e.name), `Spawn here · health ${e.hp}`, () => { T.spawn(k, S.count); shut(); }));
      }
      return { html: '', items, search: 'Search enemies and bosses' };
    }

    // ---- the world ----
    const TS = 16;
    function world(q) {
      const items = [], beacons = () => G.props().filter((x) => x.kind === 'beacon');
      items.push(head('Checkpoints'));
      items.push(row('Go to the campfire of Dawn Island', '', () => at('dawn', () => T.at(28 * TS, 29 * TS + 14))));
      if (beacons().length) items.push(row('Go to the resting point of this place', '', () => { const b = beacons()[0]; shut(); T.at(b.x, b.y + 14); }));
      items.push(row('Rest here', 'Full health, flasks refilled, enemies return', () => { shut(); T.rest(); }));
      items.push(row('Fall here', 'Tests defeat and waking up', () => T.fall()));
      items.push(head('Boss places'));
      items.push(row('Marine Captain (Dawn Island)', '', () => at('dawn', () => T.at(58 * TS, 30 * TS))));
      items.push(row('Trial ring (Dawn Island)', '', () => at('dawn', () => { const r = T.ring(); T.at(r.x, r.y); })));
      items.push(row('Kizaru: grove 13', '', () => { shut(); T.travel(window.GROVE13.ID); }), row('Kizaru: Marine port', '', () => { shut(); T.travel(window.PORT.ID); }), row('Ruined Grove (test arena)', '', () => { shut(); T.travel(window.ARENA.ID); }));
      items.push(head('Around you'));
      items.push(row('Reset the enemies of this place', '', () => { T.resetFoes(); again(); }), row('Break things near me', '', () => { G.smash(p.x, p.y, 90, 3); again(); }), row('Rebuild what is broken', '', () => { G.DEV.mend(); again(); }));
      items.push(note('Day and night, and weather to set by hand, are not in the game.'));
      const L = PLACES.ids().map((id) => [id, PLACES.nameOf(id) || id]).filter(([id, n]) => `${n} ${id}`.toLowerCase().includes(q));
      items.push(head(`${L.length} places`));
      for (const [id, n] of L) items.push(row(esc(n), esc(id), () => { shut(); T.travel(id); }, G.place().id === id ? 'Here' : ''));
      return { html: '', items, search: 'Search places' };
    }

    // ---- save and testing controls ----
    function saveTab() {
      const items = [];
      items.push(careful('copy', 'Start again from a copy of my real pirate', 'Throws away the test save. Your real pirate is only read', () => { T.save(); GATE.freeze(); GATE.copyNormal(); reload(); }));
      items.push(careful('prog', 'Reset the testing character', 'Back to the start, same name, look and race', resetProgress));
      items.push(careful('new', 'Brand new default test pirate', 'A nameless human, no look of its own', () => { T.save(); GATE.freeze(); GATE.wipe(); reload(); }));
      items.push(row('Restore default test settings', 'Every switch of this menu off', () => { Object.assign(S, { god: false, stam: false, nocd: false, count: 1, foeLv: 0 }); p.invuln = 0; T.foeLevel(0); admiral.state.open = admiral.state.god = admiral.state.boxes = admiral.state.ai = false; admiral.draw(); again(); }));
      if (GATE.remembered) items.push(row('Forget the key in this browser', 'Next time you choose the file again', () => { GATE.forget(); again(); }));
      items.push(row('Leave Developer Testing Mode', 'Back to your real pirate', () => { T.save(); GATE.leave(); }));
      return { html: '<p class="dvp">This tab plays on its own test save. Your real pirate, its items and quests are not written to. Online play is switched off until you leave.</p>', items };
    }

    const PAGES = [weapons, fruits, clothing, hakiTab, pirate, enemies, world, saveTab];
    const menu = {
      turn(d) { S.sure = ''; S.tab = T.menu.tab = (T.menu.tab + d + TABS.length) % TABS.length; },
      page(m, mi) {
        MI = mi; if (S.tab !== m.tab) { S.sure = ''; S.tab = m.tab; }
        const P = PAGES[S.tab](S.q[S.tab].toLowerCase()), tabs = TABS.map((t, i) => `<button class="mi ${i === S.tab ? 'on' : ''}" data-tab="${i}">${t}</button>`).join('');
        P.items.push(mi('Close', shut));
        return { title: 'Developer Testing Mode', items: P.items, html: `<div class="tabs">${tabs}</div>${P.search ? `<input class="dvq ui-click" type="text" placeholder="${P.search}" value="${esc(S.q[S.tab])}">` : ''}${P.html}`, foot: '<div class="hint">Q / E: change tab · ↑ ↓: choose · ← →: change a value · Enter: select · Esc: back</div>', after: () => after(P) };
      },
    };
    function after(P) {
      const body = document.querySelector('#mbody'), list = [...body.querySelectorAll(':scope > div:not(.tabs) > button.mi')];
      body.classList.toggle('dvm', !!P.mirror);
      list.forEach((b, i) => {
        const it = P.items[i]; if (!it) return;
        if (it.icon) { const c = it.icon(), v = document.createElement('canvas'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.className = 'pxi'; v.style.cssText = 'flex:none;width:36px;height:36px;margin-right:12px;image-rendering:pixelated'; b.prepend(v); }
        b.querySelectorAll('[data-d]').forEach((s) => s.addEventListener('click', (e) => { e.stopPropagation(); T.menu.cur = i; it.adj(Math.sign(+s.dataset.d), +s.dataset.d); }));
      });
      if (P.mirror) showMirror(P.items); else dropMirror();
      const q = body.querySelector('.dvq'); if (!q) return;
      q.addEventListener('input', () => { S.q[S.tab] = q.value; S.typing = true; T.menu.cur = 0; T.renderMenu(); });
      q.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); q.blur(); } });
      if (S.typing) { S.typing = false; q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    }

    T.hooks.menu = menu;
    T.hooks.tick = () => {
      if (S.god && p.state !== 'dead') p.invuln = max(p.invuln, .3);
      if (S.stam) { p.st = p.maxSt; p.exhausted = false; }
      if (S.nocd) T.cooldowns();
      if (S.then && !G.TRAVEL.on && G.place().id === S.then.place) { const f = S.then.fn; S.then = null; f(); }
      if (mirror && T.menu.open !== 'dev') dropMirror();
    };
    // the game keeps the wheel for itself: in this menu it scrolls the list
    document.querySelector('#menu').addEventListener('wheel', (e) => { if (T.menu.open === 'dev') e.stopPropagation(); }, { passive: true });
    addEventListener('keydown', (e) => {
      if (e.code !== 'Backquote' || e.repeat) return; e.preventDefault();
      if (T.menu.open === 'dev') shut(); else if (!T.menu.open || T.menu.open === 'pause') open();
    });
    window.DEVMODE = { open, close: shut, state: S, TABS };
    // after a reload made by this menu, it comes back where it was
    let tab = null; try { tab = sessionStorage.getItem('mds.dev.tab'); sessionStorage.removeItem('mds.dev.tab'); } catch (e) {}
    if (tab != null) open(+tab);
  }
})();
