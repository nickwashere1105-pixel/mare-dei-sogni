// The workshop: a bare room that proves that travelling, walls, levels and stairs work. It is not part of the adventure.
// Its door on Dawn Island appears only with game.html?test=places. It can be deleted without touching anything else (take it out of game.html too).
'use strict';
{
  const { T, TS } = PLACES, on = typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === 'places';
  // # wall · . floor · ~ sea · , shallows · = bridge · _ gap · 1 2 3 = floor of that level · n = stairs going up north, from 0 to 1 · m = from 1 to 2 · e = east, from 2 to 3
  const ROWS = [
    '################################################',
    '#..............#33333333#......................#',
    '#..............#33333333#......................#',
    '#..............#33333333#......................#',
    '#..............#222e3333#......................#',
    '#..............#222e3333#......................#',
    '#..............#222######......................#',
    '#..............#222#...........................#',
    '#..............#mmm#...........................#',
    '#..............#111#...........................#',
    '#..............11111...........................#',
    '#..............11111...........................#',
    '#..............1nnn1...........................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#...........................................####',
    '#..........~~~~~~~==~~~~~~~.................#..#',
    '#..........~~,,,,,==,,,,,~~.................#..#',
    '#..........~~~~~~~==~~~~~~~....................#',
    '#..........~~~~~~~==~~~~~~~....................#',
    '#..........~~~~~~~==~~~~~~~.................#..#',
    '#..............................................#',
    '#......................____....................#',
    '#......................____....................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '################################################',
  ];
  const KEY = { '#': [T.WALL], '.': [T.FLOOR], '~': [T.DEEP], ',': [T.SHALLOW], '=': [T.BRIDGE], _: [T.GAP], 1: [T.FLOOR, 1], 2: [T.FLOOR, 2], 3: [T.FLOOR, 3], n: [T.STAIR_N, 0], m: [T.STAIR_N, 1], e: [T.STAIR_E, 2] };
  const at = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  PLACES.add({ id: 'test', name: 'The Workshop', make() {
    const M = PLACES.sketch(ROWS, KEY), props = [{ kind: 'beacon', ...at(4, 25), r: 7, label: 'Rest at the campfire' }], breaks = [[36, 8, 'crate'], [38, 8, 'barrel']].map(([x, y, kind], id) => ({ ...at(x, y), r: COMBAT.OBJECTS[kind].r, kind, gone: 0, id }));
    return { ...M, spawn: at(8, 27), props, breaks, foes: [['marine', ...Object.values(at(34, 5))], ['scamp', ...Object.values(at(40, 11))]], obstacles: [...props.map((p) => ({ x: p.x, y: p.y, r: p.r, kind: p.kind })), ...breaks, { ...at(30, 14), r: 9, kind: 'rock' }],
      paint(g) { // plain colours on purpose: this is a drawing board, not scenery
        const FLAT = ['#4a4e5a', '#5c6270', '#707788', '#868ea0'];
        for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) { const i = y * M.w + x, t = M.tiles[i], l = M.high[i], X = x * TS, Y = y * TS;
          g.fillStyle = t === T.WALL ? '#1c1e26' : t === T.DEEP ? '#1c4f80' : t === T.SHALLOW ? '#3a86b4' : t === T.GAP ? '#08080c' : t === T.BRIDGE ? '#8a6038' : FLAT[l]; g.fillRect(X, Y, TS, TS);
          if (t !== T.WALL && t !== T.GAP && t > 1) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(X, Y, TS, 1); g.fillRect(X, Y, 1, TS); }
          if (PLACES.TILES[t].stair) { g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 1; k < 4; k++) if (t === T.STAIR_N) g.fillRect(X, Y + k * 4, TS, 1); else g.fillRect(X + k * 4, Y, 1, TS); }
          if (t !== T.WALL && y + 1 < M.h && l > M.high[i + M.w] && !PLACES.TILES[t].stair && !PLACES.TILES[M.tiles[i + M.w]].stair) { g.fillStyle = '#23252e'; g.fillRect(X, Y + 11, TS, 5); } }
      } };
  } });
  const doors = [
    { id: 'test-in', from: 'dawn', to: 'test', at: 'test-out', x: 24 * TS, y: 29 * TS, arrive: { x: 24 * TS, y: 30.5 * TS, face: Math.PI / 2 }, label: 'Enter the workshop', open: on },
    { id: 'test-out', from: 'test', to: 'dawn', at: 'test-in', ...at(8, 28), arrive: { ...at(8, 26.4), face: -Math.PI / 2 }, label: 'Go back to Dawn Island' },
    // a road you only walk on, from one end of the room to the other: it leads to the same place
    { id: 'test-east', from: 'test', to: 'test', at: 'test-west', ...at(46, 19.5), w: 14, h: 30, walk: true, arrive: { ...at(43, 19.5), face: Math.PI }, label: '' },
    { id: 'test-west', from: 'test', to: 'test', at: 'test-east', ...at(1, 14), w: 14, h: 40, walk: true, arrive: { ...at(3, 14), face: 0 }, label: '' },
    { id: 'test-lock', from: 'test', to: 'dawn', ...at(12, 27), arrive: { ...at(12, 25.6), face: -Math.PI / 2 }, label: 'Try the locked door', lock: { flag: 'test-key', why: 'It is locked. This door needs a key that does not exist.' } },
  ];
  for (const d of doors) PLACES.door(d);
}
