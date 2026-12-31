// Under the closed theatre: the House Beneath the House (velvet, mirrors, counterweights), the Rootstage Labyrinth (mangrove roots and black seawater) and the Rehearsal Floor.
// Each is a list of floor rectangles in tiles; everything else is wall, rock or water. What can be looked at or changes is drawn by quest2.js over it.
'use strict';
window.QUEST2_UNDER = (() => {
  const { T, TS } = PLACES, mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const { floor, round, sin, cos, abs, hypot, min, max, PI } = Math;
  const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
  // [x0, y0, x1, y1, floor] both ends included. floor: 'plank' | 'velvet' | 'stone' | 'deck'
  const HOUSE = { w: 56, h: 31, theme: 'house', floors: [
    [2, 19, 11, 27, 'plank'], [5, 14, 7, 18, 'plank'], [2, 7, 13, 13, 'velvet'], [14, 9, 17, 11, 'plank'], // the broken lift, the mirror room
    [18, 6, 33, 16, 'stone'], [34, 10, 37, 12, 'stone'], // the pressure door chamber
    [38, 6, 53, 15, 'velvet'], [44, 16, 46, 19, 'plank'], // the Mirror Gallery
    [36, 20, 53, 28, 'stone'], // the counterweights
    [32, 23, 35, 25, 'plank'], [20, 21, 31, 28, 'velvet'], [12, 23, 19, 25, 'plank'], // the costume room and the way back to the lift
  ] };
  const ROOT = { w: 66, h: 44, theme: 'root', floors: [
    [2, 6, 11, 14, 'plank'], [12, 9, 25, 11, 'velvet'], [26, 7, 38, 15, 'plank'], // the stair foot, the Velvet Corridor, the hall
    [39, 10, 55, 12, 'deck'], [56, 7, 63, 14, 'plank'], // the Root Bridge and its far end
    [58, 15, 60, 18, 'deck'], [52, 19, 63, 25, 'velvet'], [50, 21, 51, 23, 'plank'], [42, 19, 49, 25, 'stone'], // the Silent Dressing Rooms, the overlook
    [30, 16, 32, 29, 'deck'], // the locked way back to the hall
    [24, 30, 50, 37, 'stone'], [36, 38, 38, 41, 'velvet'], // the Bell Chamber, the way to the rehearsal
    [20, 32, 23, 34, 'deck'], [6, 28, 19, 38, 'velvet'], // the masked swordsman's room
  ] };
  const FLOOR = { w: 34, h: 25, theme: 'stage', floors: [[3, 6, 30, 21, 'deck'], [15, 22, 18, 24, 'velvet']] };

  const grid = (M) => { const at = new Array(M.w * M.h).fill(null); for (const [a, b, c, d, k] of M.floors) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) at[y * M.w + x] = k; return at; };
  const tilesOf = (M) => { const at = grid(M), t = new Uint8Array(M.w * M.h); for (let i = 0; i < t.length; i++) t[i] = at[i] ? T.FLOOR : T.WALL; return t; };
  const WET = [], LAMPS = []; // filled while a place is painted: where water glints, where lamps glow

  // ---------- the painter ----------
  function* paintSteps(g, M) {
    const { Sheet, P, noise, mix } = SABAODYART, W = M.w * TS, H = M.h * TS, S = new Sheet(W, H), F = P.wood, at = grid(M), house = M.theme !== 'root';
    const is = (tx, ty) => (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h ? null : at[ty * M.w + tx]);
    const wet = [], lamps = [];
    for (let ty = 0; ty < M.h; ty++) { yield; for (let tx = 0; tx < M.w; tx++) {
      const k = is(tx, ty), x0 = tx * TS, y0 = ty * TS;
      if (k) { // ---- floors
        for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = x0 + i, y = y0 + j;
          if (k === 'velvet') { const n = noise(x * 9, y * 9) - .5, dia = (abs(((x + 8) % 32) - 16) + abs(((y + 8) % 32) - 16)); S.tone(x, y, P.red, .3 + n * .22 + (dia > 15 && dia < 18 ? .16 : 0)); }
          else if (k === 'stone') { const r = floor(y / 12), e = y % 12 === 0 || (x + r * 17) % 22 === 0; S.tone(x, y, P.dark, e ? .12 : .55 + rnd(floor((x + r * 17) / 22) * 7 + r * 3) * .25 + (noise(x * 4, y * 4) - .5) * .3 + (house ? 0 : noise(x, y) > .7 ? -.18 : 0)); }
          else if (k === 'deck') { const c = floor(x / 9), e = x % 9 === 0 || (y + c * 23) % 44 === 0; S.px(x, y, e ? F[1] : mix(F[2], F[3], .1 + rnd(c * 5 + floor((y + c * 23) / 44)) * .7 + (noise(x * 10, y * 3) - .5) * .3)); }
          else { const r = floor(y / 8), c = floor((x + r * 37) / 54), e = y % 8 === 0 || (x + r * 37) % 54 === 0; S.px(x, y, e ? F[1] : mix(F[1], F[3], .35 + rnd(r * 13 + c * 7) * .45 + (noise(x * 3, y * 14) - .5) * .3)); }
        }
        // the edge of a floor over the drop, and its shadow
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]]) if (!is(tx + dx, ty + dy)) for (let i = 0; i < TS; i++) for (let j = 0; j < 3; j++) { const x = dx < 0 ? x0 + j : dx > 0 ? x0 + TS - 1 - j : x0 + i, y = dy ? y0 + TS - 1 - j : y0 + i; S.tone(x, y, house ? P.gold : F, house && j === 1 ? .66 : j === 0 ? .15 : .4); }
        continue;
      }
      // ---- not floor: a wall face if a floor lies within four tiles below, else timber dark or seawater
      let under = 0; for (let n = 1; n <= 4; n++) if (is(tx, ty + n)) { under = n; break; }
      for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = x0 + i, y = y0 + j;
        if (under) { const h = (under - 1) * TS + (TS - 1 - j); // height above the floor
          if (M.theme === 'house') { if (h > 56) S.tone(x, y, F, .3 + (h < 60 ? .35 : 0)); else if (h < 10) S.tone(x, y, F, .42 - h * .012 + (x % 16 < 1 ? -.15 : 0)); else S.tone(x, y, P.red, .2 + h * .002 + (x % 20 < 2 ? .2 : 0) + (noise(x * 4, y * 4) > .68 ? -.12 : 0)); }
          else if (M.theme === 'stage') { if (h > 56) S.tone(x, y, F, .25); else S.tone(x, y, P.red, .36 + sin(x * .34) * .24 + sin(x * .11 + h * .03) * .1 - (h < 8 && sin(x * .8) > .2 ? .2 : 0)); }
          else { const lump = noise(x * 2.4, y * 2.4) + (noise(x * 7, y * 7) - .5) * .4; S.tone(x, y, lump > .62 ? P.root : P.dark, lump > .62 ? .28 + (lump - .62) * 1.6 + h * .002 : .2 + lump * .4 + (h < 3 ? .2 : 0)); if (h > 30 && noise(x * 5, y * 5) > .72) S.tone(x, y, P.moss, .45); }
        } else if (house) S.tone(x, y, P.dark, .1 + (x % 32 < 3 || y % 48 < 3 ? .12 : 0) + (noise(x * 3, y * 3) - .5) * .08);
        else { const wave = sin(x / 13 + noise(x, y) * 5) + sin(y / 5 + x / 41); S.tone(x, y, P.teal, .07 + (wave > 1.3 ? .16 : 0) + (noise(x * 2, y * 2) - .5) * .1); }
      }
      if (!under && !house && rnd(tx * 31 + ty * 7) > .93) wet.push([x0 + 4 + rnd(tx + ty) * 8, y0 + 8]);
    } }
    // thick mangrove roots over water and wall
    const root = (x0, y0, x1, y1, r0, bend, seed) => { const n = round(hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t + sin(t * PI) * bend + sin(t * 9 + seed) * 4, y = y0 + (y1 - y0) * t, r = r0 * (1 - t * .6);
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r || is(floor((x + i) / TS), floor((y + j) / TS))) continue; S.tone(round(x + i), round(y + j), j < -r * .3 && noise((x + i) * 5, (y + j) * 5) > .5 ? P.moss : P.root, .86 - (i + j + 2 * r) / (4 * r) * .62); } } };
    if (M.theme === 'root') { root(180, 0, 260, H, 13, 60, 1); root(W - 40, 120, 560, H - 20, 12, -70, 3); root(0, 250, 380, 300, 9, 40, 5); root(430, 0, 470, 150, 10, -20, 7); root(880, 420, W, H, 11, 25, 9); }
    else if (M.theme === 'house') { root(W - 10, 0, W - 40, H, 10, -16, 2); root(0, 120, 150, H, 7, 30, 4); }
    else { root(0, 0, 40, H, 11, 20, 2); root(W - 4, 20, W - 30, H, 12, -18, 6); }
    // lamps along the walls
    for (const [a, b, c] of M.floors.filter((r) => r[2] - r[0] > 4)) for (let x = a + 1; x <= c; x += 5) if (!is(x, b - 1)) { const lx = x * TS + 8, ly = b * TS - 30; lamps.push([lx, ly]);
      for (let j = -5; j <= 6; j++) for (let i = -3; i <= 3; i++) S.tone(lx + i, ly + j, P.gold, j < -3 || j > 4 || abs(i) > 2 ? .1 : .95 - abs(i) * .12 - (j + 3) * .02); }
    yield; S.line(); g.drawImage(S.canvas(), 0, 0); yield;
    return { wet, lamps };
  }

  // lamp glow, water glints and drifting motes, over everything
  const art = (M, spots) => ({ inside: true, sprites: [], arches: [], heaps: [], springs: [], under() {}, over() {}, list: () => [],
    light(g, cx, cy, VW, VH, now) {
      g.save(); g.fillStyle = M.theme === 'root' ? 'rgba(4,20,40,.22)' : 'rgba(20,10,40,.22)'; g.fillRect(-cx, -cy, M.w * TS, M.h * TS);
      for (const [i, [x, y]] of spots.lamps.entries()) { if (x - cx < -60 || x - cx > VW + 60 || y - cy < -90 || y - cy > VH + 60) continue; const f = .08 + .02 * sin(now / 130 + i * 2.6) + .015 * sin(now / 370 + i); for (const [r, a] of [[46, f * .5], [28, f * .8], [12, f]]) { g.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; g.beginPath(); g.ellipse(x - cx, y + 12 - cy, r, r * .9, 0, 0, 2 * PI); g.fill(); } }
      for (const [i, [x, y]] of spots.wet.entries()) { if (x - cx < -20 || x - cx > VW + 20 || y - cy < -20 || y - cy > VH + 20) continue; const t = (now / 1600 + rnd(i)) % 1; if (t < .35) { g.fillStyle = `rgba(150,230,220,${(.7 * sin(t / .35 * PI)).toFixed(2)})`; g.fillRect(round((x + t * 8) / 2) * 2 - cx, round(y / 2) * 2 - cy, 6, 2); } }
      g.restore(); } });

  const make = (M, spawn, extra = {}) => () => ({ w: M.w, h: M.h, tiles: tilesOf(M), high: null, spawn: mid(...spawn), props: [], obstacles: [], folk: [], foes: [], breaks: [], sealed: 0, room: true, ...extra,
    *steps() { const c = document.createElement('canvas'); c.width = M.w * TS; c.height = M.h * TS; const g = c.getContext('2d'); const spots = yield* paintSteps(g, M); this.ready = { c, spots }; },
    paint(g) { let q = this.ready; if (!q) { const it = this.steps(); while (!it.next().done); q = this.ready; } this.ready = null; if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = art(M, q.spots); } });

  PLACES.add({ id: 'q2-house', name: 'The house beneath the house', make: make(HOUSE, [6, 23]) });
  PLACES.add({ id: 'q2-root', name: 'The Rootstage', make: make(ROOT, [5, 10]) });
  PLACES.add({ id: 'q2-floor', name: 'The Rehearsal Floor', make: make(FLOOR, [16.5, 21], { arena: { hakuba: true, fixed: true, box: { x0: 3 * TS + 6, y0: 6 * TS + 8, x1: 31 * TS - 6, y1: 22 * TS - 2 }, gate: [], ...mid(17, 13), boss: mid(17, 11), trigger: { ...mid(17, 13), r: 20 * TS }, players: [0, 1, 2, 3, 4].map((i) => mid(17 + [0, -2, 2, -4, 4][i], 18)) } }) });

  // the ways between them, in pairs: each names the door at the other end, and `arrive` is where you stand in its own place when you come out of it.
  // quest2.js walks them (travel(to, the door there)), so the doors themselves lie where no foot can go
  const way = (id, from, to, at, arrive, face) => PLACES.door({ id, from, to, at, x: 8, y: 8, w: 2, h: 2, walk: true, label: '', arrive: { ...mid(...arrive), face } });
  const UP = -PI / 2, DOWN = PI / 2;
  way('q2-trap', 'q2-theatre', 'q2-house', 'q2-ladder', [19.5, 11.5], DOWN); way('q2-ladder', 'q2-house', 'q2-theatre', 'q2-trap', [6, 23], UP);
  way('q2-stairs', 'q2-house', 'q2-root', 'q2-climb', [50, 26], UP); way('q2-climb', 'q2-root', 'q2-house', 'q2-stairs', [5, 10], 0);
  way('q2-stage', 'q2-root', 'q2-floor', 'q2-leave', [37, 36.5], UP); way('q2-leave', 'q2-floor', 'q2-root', 'q2-stage', [16.5, 21.5], UP);
  return { HOUSE, ROOT, FLOOR, grid };
})();
