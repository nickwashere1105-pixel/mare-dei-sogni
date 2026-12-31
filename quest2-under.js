// Under the closed theatre: the House Beneath the House (velvet, mirrors, counterweights), the Rootstage Labyrinth (mangrove roots and black seawater) and the Rehearsal Floor.
// Each is a list of floor rectangles in tiles and the furniture in them, painted by quest2-interior.js: thick walls, and black outside. What can be looked at or changes is drawn by quest2.js over it.
'use strict';
window.QUEST2_UNDER = (() => {
  const { T, TS } = PLACES, mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const { sin, floor, PI } = Math;
  const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
  // floors: [x0, y0, x1, y1, floor, wall] in tiles, both ends included. back: the same, painted but out of reach (storerooms, galleries, the black sea)
  // props: [name, x, y] furniture that stops the feet (INTERIOR.PROPS) · hang: on the walls · flat: lies on the floor
  const HOUSE = { w: 56, h: 33, floors: [
    [2, 19, 11, 27, 'plank', 'brick'], [5, 14, 7, 18, 'plank', 'timber'], [2, 7, 13, 13, 'velvet', 'paper'], [14, 9, 17, 11, 'plank', 'timber'], // the broken lift, the mirror room
    [18, 6, 33, 16, 'check', 'brick'], [34, 10, 37, 12, 'stone', 'brick'], // the pressure door chamber
    [38, 6, 53, 15, 'velvet', 'paper'], [44, 16, 46, 19, 'plank', 'timber'], // the Mirror Gallery
    [36, 20, 53, 28, 'stone', 'timber'], // the counterweights
    [32, 23, 35, 25, 'plank', 'timber'], [20, 21, 31, 28, 'velvet', 'timber'], [12, 23, 19, 25, 'plank', 'timber'], // the costume room and the way back to the lift
  ], back: [[13, 15, 16, 20, 'deck'], [13, 27, 18, 29, 'deck'], [37, 29, 52, 30, 'deck'], [21, 29, 30, 30, 'deck']],
  props: [
    ['shelf', 9, 19], ['barrel', 2, 23], ['sacks', 2, 27], ['table', 7, 25], ['crate', 11, 27], ['rope', 11, 22],
    ['dresser', 7, 7], ['rack', 11, 7], ['coats', 13, 7], ['mannequin', 2, 12], ['sofa', 9, 13], ['chest', 2, 9],
    ['shelf', 19, 6], ['barrels', 22, 6], ['winch', 28, 6], ['crates', 32, 6], ['sacks', 18, 16], ['barrels', 29, 16], ['crate', 33, 16],
    ['candelabra', 53, 6], ['candelabra', 38, 12], ['sofa', 39, 15], ['sofa', 49, 15], ['mannequin', 53, 12], ['plant', 53, 9],
    ['winch', 40, 28], ['winch', 45, 28], ['crates', 36, 28], ['barrels', 47, 28], ['rope', 36, 20], ['barrel', 53, 20],
    ['rack', 25, 21], ['rack', 28, 21], ['mannequin', 31, 21], ['dresser', 20, 27], ['sofa', 25, 28], ['chest', 31, 28], ['mannequin', 30, 28],
  ], hang: [
    ['poster', 2, 17], ['lantern', 3, 17], ['poster', 9, 17], ['window', 10, 17],
    ['mirror', 3, 5], ['masks', 6, 5], ['mirror', 9, 5], ['lantern', 12, 5],
    ['lantern', 19, 4], ['board', 21.5, 4], ['poster', 24, 4], ['lantern', 26, 4], ['poster', 28, 4], ['dart', 30, 4], ['lantern', 32, 4], ['shelf', 16, 7],
    ['painting', 39, 4], ['lantern', 41, 4], ['drape', 43.5, 4], ['painting', 46, 4], ['drape', 48.5, 4], ['lantern', 51, 4], ['painting', 52.5, 4],
    ['lantern', 37, 18], ['clock', 39, 18], ['board', 41.5, 18], ['poster', 48, 18], ['shelf', 50.5, 18], ['lantern', 53, 18],
    ['lantern', 21, 19], ['mirror', 23, 19], ['masks', 26, 19], ['drape', 29, 19], ['lantern', 31, 19],
  ], flat: [['rug', 4, 21, 9, 25], ['rug', 5, 9, 10, 12], ['rug', 22, 9, 29, 14], ['rug', 40, 9, 51, 13], ['rug', 22, 23, 29, 26], ['papers', 20, 21, 31, 28]] };
  const ROOT = { w: 66, h: 44, root: true, floors: [
    [2, 6, 11, 14, 'plank'], [12, 9, 25, 11, 'velvet', 'paper'], [26, 7, 38, 15, 'plank', 'timber'], // the stair foot, the Velvet Corridor, the hall
    [39, 10, 55, 12, 'deck'], [56, 7, 63, 14, 'plank'], // the Root Bridge and its far end
    [58, 15, 60, 18, 'deck'], [52, 19, 63, 25, 'velvet', 'paper'], [50, 21, 51, 23, 'plank'], [42, 19, 49, 25, 'stone'], // the Silent Dressing Rooms, the overlook
    [30, 16, 32, 29, 'deck'], // the locked way back to the hall
    [24, 30, 50, 37, 'stone'], [36, 38, 38, 41, 'velvet'], // the Bell Chamber, the way to the rehearsal
    [20, 32, 23, 34, 'deck'], [6, 28, 19, 38, 'velvet', 'curtain'], // the masked swordsman's room
  ], back: [[39, 7, 55, 9, 'water'], [39, 13, 55, 16, 'water'], [2, 16, 13, 21, 'deck'], [16, 14, 27, 22, 'water'], [34, 17, 39, 26, 'water'], [53, 28, 63, 40, 'deck'], [42, 39, 50, 41, 'water'], [22, 39, 32, 41, 'water']],
  props: [
    ['crates', 8, 6], ['rope', 11, 6], ['barrels', 2, 14], ['sacks', 7, 14],
    ['piano', 29, 7], ['cards', 33, 7], ['barrels', 36, 7], ['table', 34, 13], ['plant', 26, 7], ['shelf', 26, 15],
    ['barrel', 63, 7], ['crates', 56, 14], ['sacks', 62, 14],
    ['dresser', 52, 19], ['mannequin', 56, 19], ['mannequin', 63, 19], ['rack', 62, 23], ['sofa', 58, 25], ['coats', 52, 25],
    ['crate', 42, 19], ['barrel', 49, 19], ['rope', 42, 25],
    ['winch', 24, 30], ['winch', 48, 30], ['crates', 24, 37], ['barrels', 47, 37], ['pillar', 29, 37], ['pillar', 43, 37], ['chest', 50, 34],
    ['rack', 12, 28], ['mannequin', 18, 28], ['candelabra', 6, 38], ['candelabra', 19, 38], ['chest', 16, 38], ['stand', 13, 38],
  ], hang: [
    ['lantern', 3, 4], ['poster', 6, 4], ['lantern', 9, 4],
    ['painting', 14, 7], ['lantern', 16, 7], ['painting', 18, 7], ['lantern', 20, 7], ['painting', 22, 7], ['lantern', 24, 7],
    ['masks', 27, 5], ['drape', 29, 5], ['fire', 32, 5], ['drape', 35, 5], ['lantern', 37, 5],
    ['lantern', 57, 5], ['board', 59.5, 5], ['lantern', 62, 5],
    ['mirror', 53, 17], ['lantern', 55, 17], ['mirror', 62, 17], ['lantern', 43, 17], ['poster', 46, 17], ['lantern', 48, 17],
    ['lantern', 25, 28], ['board', 27.5, 28], ['lantern', 34, 28], ['clock', 37, 28], ['shelf', 43, 28], ['lantern', 46, 28], ['masks', 49, 28],
    ['lantern', 7, 26], ['swords', 10, 26], ['painting', 13, 26], ['swords', 16, 26], ['lantern', 18, 26],
  ], flat: [['rug', 4, 8, 9, 12], ['rug', 29, 9, 36, 13], ['rug', 54, 21, 61, 23], ['rug', 9, 31, 16, 35], ['papers', 52, 19, 63, 25]] };
  const FLOOR = { w: 44, h: 33, floors: [[5, 10, 38, 25, 'deck', 'curtain'], [7, 8, 36, 9, 'deck', 'curtain'], [7, 26, 36, 27, 'deck', 'curtain'], [20, 28, 23, 30, 'velvet', 'curtain']],
    back: [[1, 11, 3, 25, 'velvet'], [40, 11, 42, 25, 'velvet'], [6, 29, 18, 31, 'velvet'], [25, 29, 37, 31, 'velvet']],
    props: [], // nothing stands in the ring: the fight needs to be read
    hang: [['lantern', 7, 6], ['drape', 9, 6], ['mirror', 11.5, 6], ['lantern', 14, 6], ['masks', 16.5, 6], ['moon', 21.5, 6], ['masks', 26.5, 6], ['lantern', 29, 6], ['mirror', 31.5, 6], ['drape', 34, 6], ['lantern', 36, 6]],
    flat: [['rose', 11, 9, 32, 26], ['chalk', 13, 10, 30, 25], ['papers', 5, 10, 10, 15], ['papers', 33, 21, 38, 27], ['rug', 20, 27, 23, 30]] };

  // ---------- what fills the places nobody can walk to ----------
  const CLUTTER = ['barrels', 'crates', 'sacks', 'barrel', 'crate', 'shelf', 'rack', 'mannequin', 'chest', 'rope', 'coats', 'set', 'sofa', 'dresser', 'piano', 'table', 'candelabra', 'plant', 'stairs'];
  const dress = (M, seed) => { const out = []; let n = seed;
    for (const [a, b, c, d, k] of M.back || []) { if (k === 'water') { for (let y = b; y <= d; y += 3) for (let x = a + 1; x < c; x += 5) { n++; if (rnd(n * 3.7) > .6) out.push([rnd(n) > .5 ? 'barrel' : 'crate', x, y]); } continue; }
      if (M === FLOOR) { for (let y = b + 1; y <= d; y += 2) for (let x = a; x <= c - 2; x += 3) out.push(['seats', x, y]); continue; }
      for (let y = b; y <= d; y += 2) for (let x = a; x <= c - 2;) { n++; const name = CLUTTER[Math.floor(rnd(n * 5.3) * CLUTTER.length)]; if (['set', 'shelf', 'rack', 'piano', 'stairs', 'dresser', 'table'].includes(name) && y > b) continue; if (x + INTERIOR.PROPS[name][2] > c + 1) continue; out.push([name, x, y]); x += Math.max(1, INTERIOR.PROPS[name][2]) + (rnd(n) > .7 ? 1 : 0); } }
    return out; };
  const rails = (M) => { const out = []; for (const [a, b, c, d] of M === ROOT ? M.back.slice(0, 2) : []) for (let x = a; x < c; x += 2) out.push(['rail', x, b < 10 ? d : b]); if (M === FLOOR) for (const [a, b, c] of M.back.slice(2)) for (let x = a; x < c; x += 2) out.push(['rail', x, b - 1]); return out; };

  const grid = (M) => INTERIOR.cells(M).map((c) => (c && !c.back ? c.k : null));
  const tilesOf = (M) => { const at = INTERIOR.cells(M), t = new Uint8Array(M.w * M.h); for (let i = 0; i < t.length; i++) t[i] = !at[i] ? T.WALL : at[i].back ? T.HULL : T.FLOOR; for (const [x, y] of INTERIOR.solids(M)) t[y * M.w + x] = T.HULL; return t; };

  const make = (M, spawn, extra = {}) => () => ({ w: M.w, h: M.h, tiles: tilesOf(M), high: null, spawn: mid(...spawn), props: [], obstacles: [], folk: [], foes: [], breaks: [], sealed: 0, room: true, ...extra,
    *steps() { const c = document.createElement('canvas'); c.width = M.w * TS; c.height = M.h * TS; const g = c.getContext('2d'); const res = yield* INTERIOR.paint(g, { ...M, props: [...M.props, ...dress(M, M.w), ...rails(M)] }, M.w); this.ready = { c, res }; },
    paint(g) { let q = this.ready; if (!q) { const it = this.steps(); while (!it.next().done); q = this.ready; } this.ready = null; if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = INTERIOR.scene(q.res); } });

  PLACES.add({ id: 'q2-house', name: 'The house beneath the house', make: make(HOUSE, [6, 23]) });
  PLACES.add({ id: 'q2-root', name: 'The Rootstage', make: make(ROOT, [5, 10]) });
  // the ring: 34 tiles by 16 with its two aprons, half as big again as it first was
  PLACES.add({ id: 'q2-floor', name: 'The Rehearsal Floor', make: make(FLOOR, [21.5, 26.5], { arena: { hakuba: true, fixed: true, box: { x0: 5 * TS + 6, y0: 8 * TS + 8, x1: 39 * TS - 6, y1: 28 * TS - 2 }, gate: [], ...mid(22, 17), boss: mid(22, 14), trigger: { ...mid(22, 17), r: 26 * TS }, players: [0, 1, 2, 3, 4].map((i) => mid(22 + [0, -2, 2, -4, 4][i], 23)) } }) });

  // the ways between them, in pairs: each names the door at the other end, and `arrive` is where you stand in its own place when you come out of it.
  // quest2.js walks them (travel(to, the door there)), so the doors themselves lie where no foot can go
  const way = (id, from, to, at, arrive, face) => PLACES.door({ id, from, to, at, x: 8, y: 8, w: 2, h: 2, walk: true, label: '', arrive: { ...mid(...arrive), face } });
  const UP = -PI / 2, DOWN = PI / 2;
  way('q2-trap', 'q2-theatre', 'q2-house', 'q2-ladder', [19.5, 11.5], DOWN); way('q2-ladder', 'q2-house', 'q2-theatre', 'q2-trap', [6, 23], UP);
  way('q2-stairs', 'q2-house', 'q2-root', 'q2-climb', [50, 26], UP); way('q2-climb', 'q2-root', 'q2-house', 'q2-stairs', [5, 10], 0);
  way('q2-stage', 'q2-root', 'q2-floor', 'q2-leave', [37, 36.5], UP); way('q2-leave', 'q2-floor', 'q2-root', 'q2-stage', [21.5, 27], UP);
  return { HOUSE, ROOT, FLOOR, grid };
})();
