// The indoor places of the second quest: the inside of the closed theatre. What can be looked at or changes is drawn by quest2.js over it.
// Painted like every inside on Sabaody (rooms.js): long planks, soft six-tone walls, roots of the great mangroves grown through.
'use strict';
{
  const { T, TS } = PLACES;
  const mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  // the theatre's shape: narrower beside the stalls and at the foyer, so that the building stands in the black
  const inside = (x, y) => x >= 1 && x <= 38 && y >= 0 && y <= 24 && !((x < 3 || x > 36) && y >= 14) && !(y >= 23 && (x < 14 || x > 25)) && !(y === 24 && x !== 19 && x !== 20);
  const plan = (w, h, solid) => { const tiles = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wall = y < 5 || !inside(x, y); tiles[y * w + x] = wall ? T.WALL : solid.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) ? T.HULL : T.FLOOR; } return tiles; };

  // ---------- the theatre: the stage at the back, the broken stalls before it ----------
  function* theatreSteps(g) {
    const { Sheet, P, noise, mix } = SABAODYART, { floor, round, sin, cos, abs, hypot, min, max, PI, sqrt } = Math, W = 40 * TS, H = 25 * TS, WALL = 80, STAGE = 196, S = new Sheet(W, H), F = P.wood;
    const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
    // the floor of the stalls: old planks and dust
    for (let y = WALL; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < W; x++) { const r = floor(y / 8), c = floor((x + r * 41) / 58), e = y % 8 === 0 || (x + r * 41) % 58 === 0; S.px(x, y, e ? F[1] : mix(F[2], F[3], .2 + rnd(r * 13 + c * 7) * .5 + (noise(x * 3, y * 14) - .5) * .35 + (noise(x, y) > .68 ? .18 : 0))); } }
    yield;
    // the back wall: deep red paper with gilt stripes
    for (let y = 0; y < WALL; y++) for (let x = 0; x < W; x++) { if (y < 8) S.tone(x, y, F, .34 + (y === 7 ? .3 : 0)); else S.tone(x, y, P.red, .3 - (y < 26 ? (26 - y) * .008 : 0) + (x % 20 < 2 ? .16 : 0) + (noise(x * 4, y * 4) > .66 ? -.14 : 0)); }
    yield;
    // the stage: pale boards running toward the hall, a gilt lip and its front
    for (let y = WALL; y < STAGE; y++) for (let x = 48; x < W - 48; x++) { const c = floor(x / 13), e = x % 13 === 0 || (y + c * 29) % 62 === 0; S.px(x, y, e ? F[2] : mix(F[3], F[4], .15 + rnd(c * 5 + floor((y + c * 29) / 62)) * .6 + (noise(x * 12, y * 3) - .5) * .25 - (y < WALL + 10 ? .3 : 0))); }
    for (let x = 48; x < W - 48; x++) { for (let j = 0; j < 4; j++) S.tone(x, STAGE + j, P.gold, .85 - j * .14); for (let j = 4; j < 22; j++) S.tone(x, STAGE + j, P.wood, .5 - (j - 4) * .012 + (x % 48 < 3 ? .2 : 0) - (x % 48 > 45 ? .15 : 0)); for (let j = 22; j < 30; j++) S.px(x, STAGE + j, F[1], .5 - (j - 22) * .06); }
    // the steps up to it, at both ends
    for (const x0 of [4 * TS, 34 * TS]) for (let s = 0; s < 3; s++) for (let y = 0; y < 8; y++) for (let x = 0; x < 2 * TS; x++) S.tone(x0 + x, STAGE + s * 8 + y, P.wood, .9 - s * .12 - y * .06);
    yield;
    // the curtains: heavy folds at both sides, torn at the hem, and the swag across the top
    const fold = (x, y) => .52 + sin(x * .42) * .3 + sin(x * .13 + y * .02) * .12;
    for (const [a, b] of [[16, 104], [W - 104, W - 16]]) { for (let y = 6; y < STAGE + 8; y++) { const pinch = y > 112 && y < 126 ? 26 : y > 96 && y < 142 ? 14 : 0; for (let x = a + (a > 100 ? pinch : 0); x < b - (a > 100 ? 0 : pinch); x++) { if (y > STAGE - 8 - floor(rnd(floor(x / 7)) * 22)) continue; S.tone(x, y, P.red, fold(x, y) - (y < 20 ? .2 : 0)); } } for (let y = 112; y < 120; y++) for (let x = a + (a > 100 ? 26 : 0); x < b - (a > 100 ? 0 : 26); x++) S.tone(x, y, P.gold, .8 - (y - 112) * .08); }
    for (let x = 16; x < W - 16; x++) { const d = 14 + round(abs(sin((x - 16) / 76 * PI)) * 20); for (let y = 0; y < d; y++) S.tone(x, y, P.red, fold(x * 1.3, y) + .06 - y / 220); for (let j = 0; j < 4; j++) S.tone(x, d + j, P.gold, j % 2 && x % 6 < 3 ? .3 : .82 - j * .1); }
    yield;
    // painted scenery still hanging: a moon and a sea, cracked
    for (let y = 36; y < WALL; y++) for (let x = 224; x < 416; x++) { if (x < 228 || x > 411 || y < 40) { S.tone(x, y, P.wood, .6); continue; } const moon = hypot(x - 372, y - 54) < 11 && hypot(x - 367, y - 51) > 9, sea = y > 62 + sin(x / 11) * 2; S.tone(x, y, sea ? P.teal : P.blue, moon ? 1 : sea ? .4 + (noise(x * 6, y * 20) > .6 ? .3 : 0) : .26 + (noise(x * 2, y * 2) - .5) * .2 + (rnd(x * 3 + y * 7) > .992 ? .6 : 0)); }
    for (let k = 0, x = 268, y = 40; k < 40; k++) { x += round((rnd(k + 5) - .4) * 3); y += 1; if (y < WALL) { S.px(x, y, P.dark[1]); S.px(x + 1, y, P.dark[2]); } }
    yield;
    // side walls and the near wall, with the way out
    for (let y = 0; y < H; y++) for (const x0 of [0, W - TS]) for (let i = 0; i < TS; i++) S.tone(x0 + i, y, P.wood, .28 + (x0 ? (i < 2 ? .4 : 0) : i > TS - 3 ? .4 : 0));
    for (let x = 0; x < W; x++) for (let y = H - TS; y < H; y++) { if (x >= 19 * TS && x < 21 * TS) S.px(x, y, mix(P.cream[4], P.mint[5], (y - H + TS) / TS), 1); else S.tone(x, y, P.wood, .32 + (y < H - TS + 2 ? .4 : 0)); }
    // the carpet down the aisle
    for (let y = STAGE + 30; y < H - TS; y++) for (let x = 18 * TS; x < 22 * TS; x++) { const d = min(x - 18 * TS, 22 * TS - 1 - x); S.tone(x, y, d > 2 && d < 6 ? P.gold : P.red, (d > 2 && d < 6 ? .62 : .34) + (noise(x * 9, y * 9) - .5) * .3); }
    yield;
    // a root has broken in through the right wall and across the stage corner
    const root = (x0, y0, x1, y1, r0, bend, seed) => { const n = round(hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t + sin(t * PI) * bend + sin(t * 9 + seed) * 4, y = y0 + (y1 - y0) * t, r = r0 * (1 - t * .72);
          for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; S.tone(round(x + i), round(y + j), j < -r * .3 && noise((x + i) * 5, (y + j) * 5) > .45 ? P.moss : P.root, .86 - (i + j + 2 * r) / (4 * r) * .62); } } };
    root(W - 8, 4, W - 30, 300, 12, -12, 2); root(W - 12, 250, W - 128, 372, 9, 14, 4); root(6, 230, 74, H - 24, 8, 16, 6);
    INTERIOR.dusk(S.d);
    // things on the back wall
    for (const [i, [name, tx, ty]] of DRESS.hang.entries()) INTERIOR.HANG[name](S, tx * TS + 8, ty * TS + 8, i * 7 + 3);
    yield* INTERIOR.frame(S, 40, 25, inside, false);
    yield; S.line(); g.drawImage(S.canvas(), 0, 0); yield;
  }
  // what stands around: scenery flats on the stage, costumes and crates in the wings
  const DRESS = { props: [['rack', 13, 5], ['mannequin', 25, 5], ['piano', 33, 10], ['rack', 3, 10], ['crates', 35, 12], ['barrels', 3, 12], ['mannequin', 36, 8], ['candelabra', 3, 5], ['candelabra', 36, 5], ['coats', 24, 23], ['plant', 15, 23], ['barrel', 14, 23], ['chest', 25, 23], ['sacks', 3, 7]],
    hang: [['lantern', 8, 2], ['masks', 10, 2], ['poster', 12, 2], ['lantern', 28, 2], ['masks', 30, 2], ['poster', 32, 2]] };
  function theatreSprites() {
    const { Sheet } = SABAODYART, out = [], lights = [];
    for (const [i, [name, tx, ty]] of DRESS.props.entries()) { const [w, h, sw, sd, draw] = INTERIOR.PROPS[name], s = new Sheet(w, h); draw(s, i * 11 + 5); INTERIOR.dusk(s.d); s.line(); const x = Math.round(tx * TS + (sw ? (sw * TS - w) / 2 : 0)), base = (ty + Math.max(sd, 1)) * TS; out.push({ c: s.canvas(), x, y: base - h, base: base - 2 }); if (name === 'candelabra') lights.push([x + w / 2, base - 6, 50, .13]); }
    for (const [name, tx, ty] of DRESS.hang) if (name === 'lantern') lights.push([tx * TS + 8, ty * TS + 30, 58, .15]);
    return { sprites: out, lights };
  }
  // the rows of seats, some upright, some broken, and the chandelier that came down
  function theatreThings(g) {
    const { Sheet, P, drum } = SABAODYART, { floor, round, sin, cos, abs, PI, sqrt } = Math, rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
    const put = (x, y, w, h, paint, shade = true) => { const S = new Sheet(w + 4, h + 4); paint(S); S.line(); if (shade) { g.fillStyle = 'rgba(22,14,36,.34)'; g.fillRect(x + 4, y + h - 5, w - 2, 8); } g.drawImage(S.canvas(), x - 2, y - 2); };
    const slab = (S, x, y, w, h, R, v = .7) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.tone(x + i, y + j, R, v - j / h * .22 - i / w * .1 + (j < 2 || i < 2 ? .2 : 0)); };
    for (const [row, ty] of [15, 18, 21].entries()) for (const tx of [4, 6, 8, 10, 12, 14, 24, 26, 28, 30, 32, 34]) {
      const n = tx * 7 + row * 31, k = rnd(n); if (k < .12) continue;
      const x = tx * TS + 2, y = ty * TS - 12;
      if (k < .28) put(x - 2, y + 14, 32, 14, (S) => { slab(S, 2, 6, 30, 7, P.red, .5); slab(S, 4, 2, 9, 5, P.wood, .7); slab(S, 22, 9, 11, 4, P.wood, .5); });
      else put(x, y, 26, 28, (S) => { slab(S, 4, 2, 22, 16, P.red, .62); slab(S, 4, 2, 22, 3, P.gold, .8); slab(S, 2, 16, 26, 7, P.red, .8); slab(S, 4, 23, 5, 7, P.wood, .5); slab(S, 21, 23, 5, 7, P.wood, .5); if (rnd(n + 3) > .7) for (let i = 0; i < 7; i++) S.rect(9 + i, 5 + i, 2, 2, P.dark[1]); });
    }
    // footlights along the lip of the stage
    for (let x = 4 * TS + 40; x < 36 * TS - 40; x += 62) if (abs(x - 320) > 40) put(x, 191, 10, 8, (S) => { S.lathe(7, 2, 9, (t) => 2 + t * 3, P.gold, { bend: 3 }); }, false);
    // the chandelier, fallen beside the aisle
    put(22 * TS + 8, 15 * TS + 2, 46, 30, (S) => { for (let a = 0; a < 64; a++) { const q = a / 64 * 2 * PI; S.rect(round(24 + cos(q) * 20), round(18 + sin(q) * 9), 3, 3, P.gold[a % 8 < 4 ? 4 : 2]); } for (let n = 0; n < 6; n++) { const q = n / 6 * 2 * PI; S.lathe(round(25 + cos(q) * 20), round(9 + sin(q) * 9), round(19 + sin(q) * 9), drum(2), P.cream, { bend: 1 }); } S.lathe(25, 4, 22, (t) => 4 + sin(t * PI) * 4, P.gold, { bend: 3 }); for (let k = 0; k < 14; k++) S.rect(4 + floor(rnd(k) * 40), 22 + floor(rnd(k + 9) * 9), 2, 2, [225, 255, 246]); });
  }
  // dim, with shafts of daylight through the holes in the roof
  const theatreArt = (base) => ({ ...base,
    light(g, cx, cy, VW, VH, now) { const sin = Math.sin; base.light(g, cx, cy, VW, VH, now); g.save(); g.globalCompositeOperation = 'lighter';
      for (const [i, [x, lean, w]] of [[180, 36, 26], [396, -22, 34], [520, 18, 18]].entries()) { const a = .085 + .025 * sin(now / 1900 + i * 2.2); g.fillStyle = `rgba(255,236,186,${a.toFixed(3)})`; g.beginPath(); g.moveTo(x - w / 2 - cx, -cy); g.lineTo(x + w / 2 - cx, -cy); g.lineTo(x + lean + w - cx, 240 - cy); g.lineTo(x + lean - w - cx, 240 - cy); g.closePath(); g.fill();
        for (let k = 0; k < 9; k++) { const t = ((now / (5200 + k * 340) + k * .137 + i * .41) % 1); g.fillStyle = `rgba(255,244,214,${(.55 * sin(t * Math.PI)).toFixed(2)})`; g.fillRect(Math.round((x + lean * t + sin(now / 900 + k * 7 + i) * 9 + (k - 4) * w / 5) / 2) * 2 - cx, Math.round(t * 220 / 2) * 2 - cy, 2, 2); } }
      g.restore(); } });
  PLACES.add({ id: 'q2-theatre', name: 'The closed theatre', make: () => ({ w: 40, h: 25, tiles: plan(40, 25, [[1, 5, 2, 13], [37, 5, 38, 13], [4, 15, 15, 15], [24, 15, 35, 15], [4, 18, 15, 18], [24, 18, 35, 18], [4, 21, 15, 21], [24, 21, 35, 21], ...INTERIOR.solids(DRESS).map(([x, y]) => [x, y, x, y])]), high: null, spawn: mid(19.5, 22), props: [], obstacles: [], folk: [], foes: [], breaks: [], sealed: 0, room: true,
    *steps() { const c = document.createElement('canvas'); c.width = 40 * TS; c.height = 25 * TS; const g = c.getContext('2d'); yield* theatreSteps(g); theatreThings(g); this.ready = { c, res: theatreSprites() }; },
    paint(g) { let q = this.ready; if (!q) { for (const _ of this.steps()); q = this.ready; } this.ready = null; if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = theatreArt(INTERIOR.scene(q.res)); } }) });

  // the ways in and out, a pair: `arrive` is where you stand in the door's own place when you come out of it. quest2.js walks them, so the doors themselves lie where no foot can go
  const way = (id, from, to, at, arrive, face) => PLACES.door({ id, from, to, at, x: 8, y: 8, w: 2, h: 2, walk: true, label: '', arrive: { ...mid(...arrive), face } });
  way('q2-front', 'sab-auction', 'q2-theatre', 'q2-back', [96, 74], Math.PI / 2);
  way('q2-back', 'q2-theatre', 'sab-auction', 'q2-front', [19.5, 22], -Math.PI / 2);
}
