// A fruit that exists only for tools/test_fruits.js: it uses every hook of fruits.js once. It borrows the number of the Hie Hie and is never loaded by the game
'use strict';
(() => {
  const K = window.FRUITKIT, seen = window.__seen = {}, note = (k, v = 1) => { seen[k] = (seen[k] || 0) + v; };
  const poses = [[0, {}], [1, { r: [-5, 3], lean: -2 }], [2, { r: [11, 3], lean: 4 }], [3, {}]];
  K.add({
    id: 'hie',
    fruit: {
      name: 'Test Fruit', type: 'Logia', rarity: 'epic', color: '#80e0ff', dark: '#206080', role: 'Test', passive: 'Test passive.', desc: 'Test.', off: true,
      moves: [K.move('Test Hold', 'parts', 'testz', 40, [.2, .1, .2], 10, 5, 2, { parts: 'testz', icon: 'test', radius: 0 }), K.move('Test Shot', 'shot', 'testx', 50, [.2, .1, .2], 10, 5, 2, { icon: 'test', shot: { speed: 300, dist: 160, size: 4 } }), K.move('Test Zone', 'zone', 'testc', 30, [.2, .1, .2], 10, 5, 2, { icon: 'test', zone: { r: 60, dur: 1.5, every: .5, m: 1, ahead: 20 } })],
    },
    icons: { fruit_hie: window.PX.ICONS.fruit, test: window.PX.ICONS.fruit },
    casts: { testz: poses, testx: poses, testc: poses, testm1: poses },
    status: { test_hold: { hold: true, max: 2, tint: 'rgba(0,200,255,.5)', draw: () => note('drawStatus'), tick: () => note('statusTick') }, test_slow: { slow: .5 } },
    run: { 'cast:testz': (p, m, dt, W) => { note('run'); if (p.t >= m.wu && !m.done) { m.done = 1; for (const t of W.targets()) if (Math.hypot(t.x - p.x, t.y - p.y) < 90) W.damage(t, m, Math.atan2(t.y - p.y, t.x - p.x)); W.request('hie', 'ping', { n: 1 }); } } },
    attack: (kind) => (kind === 'skill' ? null : (note('attack:' + kind), { cast: 'testm1', mv: { wu: .1, act: .1, rec: .2, stag: 4, range: 34, arc: 120, knock: 10 } })),
    hit: (t, m, ang, dmg, W) => { note('hit'); if (m.parts === 'testz') return { k: 'test_hold', time: 1.5, v: 7 }; },
    hurt: (e, dmg, poise) => { note('hurt'); if (window.__dodge) return 'dodged'; return { dmg: dmg / 2, poise }; },
    deal: (t) => { note('deal'); return window.__double ? 2 : 1; },
    stat: (k) => (k === 'speed' && window.__fast ? 1.5 : 1),
    tick: () => note('tick'), air: (p, dt) => { if (!window.__fly) return false; p.z = 30; note('air'); return true; },
    world: () => note('world'), under: () => note('under'), over: () => note('over'), things: (add, g, now) => { add(1e6, () => note('thing')); },
    body: () => { note('body'); return false; }, cast: () => { note('cast'); return false; }, sound: () => { note('sound'); return true; },
    floor: () => { note('floor'); return !!window.__floor; },
    use: (i) => { if (window.__use) { note('use'); return true; } return false; },
    veto: (kind) => (window.__veto ? 'no' : null),
    dodge: () => { if (window.__slide) { note('dodge'); return true; } return false; },
    gear: () => { note('gear'); return true; }, reset: () => note('reset'), leave: () => note('leave'),
    hudKey: () => Math.floor((seen.tick || 0) / 60), hud: () => '<small>test panel</small>', sheet: () => '<p>test sheet</p>',
    pack: () => [3, 4], net: (from, e, d, W) => { const keeper = W.keeps(); note('net:' + e + (keeper ? ':keeper' : ':other') + (from ? ':friend' : ':me')); if (e === 'ping' && keeper) { W.send('hie', 'pong', d); if (from) W.answer(from, 'hie', 'yours', d); } },
  });
})();
