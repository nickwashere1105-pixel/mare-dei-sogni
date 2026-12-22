// node tools/check_places.js: do the rules of places.js hold, and do all doors lead somewhere and back?
'use strict';
global.window = global; require('../combat-data.js'); require('../places.js'); global.PLACES = window.PLACES; global.COMBAT = window.COMBAT;
const { T } = PLACES; let n = 0, bad = 0; const ok = (v, t) => { n++; if (!v) { bad++; console.log('WRONG', t); } };
// a stand-in for Dawn Island, whose real map is built inside game.js: here only its doors matter
PLACES.add({ id: 'dawn', name: 'Dawn Island', make: () => ({ w: 90, h: 60, tiles: new Uint8Array(5400).fill(T.GRASS), spawn: { x: 480, y: 496 } }) });
require('../places-test.js'); const W = PLACES.get('test'), at = (x, y) => [x * 16 + 8, y * 16 + 8], go = (a, b, swim) => PLACES.reach(W, ...at(...a), ...at(...b), swim) === 1;
ok(PLACES.TILES.slice(0, 5).map((t) => +!!t.walk).join('') === '00111', 'the grounds of Dawn Island changed');
ok(go([17, 15], [17, 11]), 'stairs 0 → 1'); ok(go([17, 11], [17, 7]), 'stairs 1 → 2'); ok(go([17, 5], [22, 5]), 'stairs 2 → 3, going east'); ok(go([17, 4], [21, 4]) && go([21, 4], [17, 4]), 'and back down');
ok(!go([20, 15], [19, 11]) && !go([14, 11], [15, 11]) && !go([15, 11], [14, 11]), 'a platform can be climbed or left without stairs'); ok(!go([17, 4], [17, 3]) && !go([17, 3], [17, 4]), 'from 2 to 3 next to the stairs'); ok(!go([15, 13], [15, 12]) || W.high[12 * W.w + 15] === 0, 'the wall beside the stairs');
ok(!go([15, 12], [16, 12]) && !go([16, 12], [15, 12]), 'stairs can be entered from the side'); ok(go([16, 12], [17, 12]), 'two stairs side by side');
ok(!go([5, 5], [20, 5]), 'through a wall'); ok(!PLACES.clear(W, ...at(5, 2), ...at(20, 2)) && PLACES.clear(W, ...at(5, 20), ...at(5, 25)), 'the line of sight'); ok(!go([24, 22], [24, 25]), 'over a gap'); ok(go([19, 16], [19, 22]), 'over the bridge'); ok(!go([14, 16], [14, 19]) && !go([14, 16], [14, 19], true), 'into deep water'); ok(!go([18, 18], [17, 18]) && go([18, 18], [17, 18], true), 'the shallows: only for swimmers');
for (const [x, y] of [[0, 0], [24, 23], [14, 17], [30, 14], [20, 8]]) { const s = PLACES.settle(W, ...at(x, y), 9); ok(s && PLACES.tile(W, s.x, s.y).walk && PLACES.body(W, s.x, s.y, s.x, s.y, 9), `an arrival at ${x},${y} is not safe`); }
{ const a = PLACES.arrival('test', 'no-such-door'); ok(a.door === null && a.x === W.spawn.x && a.y === W.spawn.y, 'an unknown door must bring you to the start'); }
const K = (o) => ({ quest: (i) => o.q === i, item: (i) => o.i === i, flag: (i) => o.f === i, level: o.l || 1 }), D = { open: true, to: 'dawn' };
ok(PLACES.locked({ ...D, open: false }, K({})), 'a closed door opens'); ok(PLACES.locked({ ...D, to: 'nowhere' }, K({})), 'a door to nowhere opens'); for (const [L, o] of [[{ quest: 'a' }, { q: 'a' }], [{ item: 'a' }, { i: 'a' }], [{ flag: 'a' }, { f: 'a' }], [{ level: 5 }, { l: 5 }]]) ok(PLACES.locked({ ...D, lock: L }, K({})) && !PLACES.locked({ ...D, lock: L }, K(o)), 'lock ' + JSON.stringify(L));
for (const f of [() => PLACES.add({ id: 'dawn' }), () => PLACES.door({ id: 'test-in' })]) { let e = 0; try { f(); } catch (x) { e = 1; } ok(e, 'two things with the same id'); }
for (const b of PLACES.check()) ok(false, b);
PLACES.door({ id: 'zz', from: 'dawn', to: 'test', at: 'test-west', arrive: { x: 100, y: 100 } }); ok(PLACES.check().some((b) => /does not lead back/.test(b)), 'a door without a way back is not noticed');
console.log(bad ? `${bad} of ${n} checks failed` : `OK: ${n} checks, ${PLACES.ids().length} places`); process.exitCode = bad ? 1 : 0;
