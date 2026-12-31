// Mare dei Sogni: the insides of quest 2. Everything that is not inside the building is black; what is inside has thick walls of timber or root around it,
// tall walls with things hanging on them, and furniture painted the Sabaody way (six tones, light from the upper left, a dark line round everything).
// paint(g, M) paints the ground and returns { sprites, lights }: furniture is sorted by depth with the people, lamps and fires flicker over it.
'use strict';
window.INTERIOR = (() => {
  const TS = 16, { floor, round, sin, cos, abs, hypot, min, max, PI, sqrt, ceil } = Math;
  const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
  const art = () => SABAODYART;
  const BLACK = [0, 0, 0];

  // the hour under the ground: everything sits in a warm dusk, and only flames keep their own colour
  function dusk(D) { for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 9 || D[i] >= 250) continue; D[i] = D[i] * .72 + 8; D[i + 1] = D[i + 1] * .58 + 3; D[i + 2] = D[i + 2] * .6 + 13; } }

  // ================= floors =================
  function floorPx(S, x, y, k) {
    const { P, noise, mix } = art(), F = P.wood;
    if (k === 'velvet') { const n = noise(x * 9, y * 9) - .5, dia = abs(((x + 8) % 32) - 16) + abs(((y + 8) % 32) - 16); S.tone(x, y, P.red, .34 + n * .2 + (dia > 14 && dia < 17 ? .24 : dia < 3 ? .3 : 0)); }
    else if (k === 'check') { const c = (floor(x / 16) + floor(y / 16)) & 1, e = x % 16 === 0 || y % 16 === 0; S.tone(x, y, c ? P.cream : P.dark, (c ? .5 : .46) + (e ? -.14 : 0) + (noise(x * 5, y * 5) - .5) * .22 + (x % 16 === 1 || y % 16 === 1 ? .08 : 0)); }
    else if (k === 'stone') { const r = floor(y / 14), o = (x + r * 19) % 26, e = y % 14 === 0 || o === 0, c = rnd(floor((x + r * 19) / 26) * 7 + r * 3); if (e && noise(x * 6, y * 6) > .62) S.tone(x, y, P.moss, .2); else S.tone(x, y, c > .7 ? P.plum : P.stone, e ? 0 : .06 + c * .22 + (noise(x * 4, y * 4) - .5) * .2 + (y % 14 === 1 || o === 1 ? .2 : 0) - (y % 14 === 13 || o === 25 ? .12 : 0)); }
    else if (k === 'water') { const wave = sin(x / 13 + noise(x, y) * 5) + sin(y / 5 + x / 41); S.tone(x, y, P.teal, .1 + (wave > 1.25 ? .34 : wave > .9 ? .12 : 0) + (noise(x * 2, y * 2) - .5) * .12); }
    else if (k === 'deck') { const c = floor(x / 9), e = x % 9 === 0 || (y + c * 23) % 44 === 0, nail = x % 9 === 4 && ((y + c * 23) % 44 === 3 || (y + c * 23) % 44 === 40); S.px(x, y, nail ? F[0] : e ? F[1] : mix(F[2], F[3], .15 + rnd(c * 5 + floor((y + c * 23) / 44)) * .7 + (noise(x * 10, y * 3) - .5) * .35)); }
    else { const r = floor(y / 8), c = floor((x + r * 37) / 54), e = y % 8 === 0 || (x + r * 37) % 54 === 0, nail = y % 8 === 4 && ((x + r * 37) % 54 === 3 || (x + r * 37) % 54 === 50); S.px(x, y, nail ? F[0] : e ? F[1] : mix(F[1], F[3], .45 + rnd(r * 13 + c * 7) * .45 + (noise(x * 3, y * 14) - .5) * .35 + (y % 8 === 1 ? .14 : 0))); }
  }

  // ================= the tall walls. h = height above the floor, H = the whole height =================
  function wallPx(S, x, y, h, H, style) {
    const { P, noise } = art(), F = P.wood;
    if (h >= H - 6) { S.tone(x, y, F, h === H - 6 ? .2 : h >= H - 2 ? .16 : .66 - (x % 40 < 2 ? .3 : 0)); return; } // the beam on top
    if (h < 3) { S.tone(x, y, F, h === 2 ? .7 : .22); return; } // skirting
    if (style === 'brick') { const r = floor(h / 6), e = h % 6 === 0 || (x + r * 7) % 14 === 0; if (noise(x * 2, y * 2) > .74) S.tone(x, y, P.cream, .34 + (noise(x * 8, y * 8) - .5) * .3); else S.tone(x, y, P.red, e ? .08 : .3 + rnd(floor((x + r * 7) / 14) + r * 11) * .22 + (h % 6 === 5 ? .1 : 0)); return; }
    if (style === 'paper') { if (h < 18) { S.tone(x, y, F, h === 17 ? .78 : .42 - (x % 14 < 2 ? .22 : 0) + (x % 14 === 2 ? .12 : 0)); return; } const d = abs(((x + 6) % 16) - 8) + abs(((h + 4) % 20) - 10); S.tone(x, y, P.red, .28 + (d < 4 ? .2 : 0) + (x % 16 === 0 ? .14 : 0) + (noise(x * 4, y * 4) > .72 ? -.12 : 0)); return; }
    if (style === 'root') { const u = x + sin(h / 13 + floor(x / 90) * 2) * 4 + (noise(x, y * 2) - .5) * 7, k = floor(u / 16), v = ((u % 16) + 16) % 16, w = 11 + rnd(k) * 4; if (v > w) { S.tone(x, y, P.teal, .06 + (noise(x * 6, y * 6) - .5) * .1); return; } const t = v / w, m = noise(x * 4 + k * 40, y * 4); if (h > 26 && m > .68) S.tone(x, y, P.moss, .36 - t * .2); else S.tone(x, y, P.teal, .5 - t * .3 + (noise(x * 2, y * 9) - .5) * .16 + h * .001); return; }
    if (style === 'curtain') { S.tone(x, y, P.red, .42 + sin(x * .34) * .28 + sin(x * .11 + h * .03) * .1 - (h < 12 && sin(x * .8) > .2 ? .2 : 0)); return; }
    // timber: pale plaster between dark beams, a plank wainscot below
    if (h < 16) { S.tone(x, y, F, h === 15 ? .72 : .4 - (x % 9 === 0 ? .2 : 0)); return; }
    const post = x % 40 < 4, brace = abs(((x % 80) - 8) - (h - 16) * .9) < 2.2 && x % 80 > 6 && x % 80 < 40;
    if (post || brace || (h >= 34 && h < 37)) { S.tone(x, y, F, .36 + (x % 40 === 0 ? .3 : 0) - (x % 40 === 3 ? .16 : 0)); return; }
    S.tone(x, y, P.cream, .34 + (noise(x * 3, y * 3) - .5) * .28 + h * .002 - (noise(x * 9, y * 9) > .76 ? .1 : 0));
  }

  // ================= the outline: thick walls seen from above, then nothing =================
  // inside(tx, ty) says what belongs to the building. root: the walls are mangrove roots, else timber
  function* frame(S, w, h, inside, root) {
    const { P, noise } = art();
    for (let ty = 0; ty < h; ty++) { yield; for (let tx = 0; tx < w; tx++) {
      if (inside(tx, ty)) continue;
      const near = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (inside(tx + i, ty + j)) near.push([(tx + i) * TS, (ty + j) * TS]);
      for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = tx * TS + i, y = ty * TS + j; let d = 99; for (const [a, b] of near) d = min(d, hypot(max(a - x, 0, x - a - TS + 1), max(b - y, 0, y - b - TS + 1)));
        const u = x + y, lobe = abs(sin(u * PI / 9)) * 2.6, T = 9 + lobe + (root ? (noise(x * 4, y * 4) - .5) * 5 : 0);
        if (d > T) S.px(x, y, BLACK);
        else if (d > T - 1.6 || d < 1.6) S.tone(x, y, P.dark, .06);
        else if (root) { const moss = noise(x * 5, y * 5) > .66; S.tone(x, y, moss ? P.moss : P.teal, .62 - d / T * .4 + (abs(sin((x - y) * PI / 11)) - .5) * .3); }
        else S.tone(x, y, P.wood, (d < 3.4 ? .78 : .5 - d / T * .25) + ((((x - y) % 9) + 9) % 9 < 2 ? -.24 : ((x - y) % 9 + 9) % 9 === 2 ? .14 : 0));
      }
    } }
  }

  // ================= furniture =================
  // each: [width, height of the sheet, solid tiles wide, solid tiles deep, painter(S, seed)]. The bottom of the picture stands on the bottom of its tiles
  const slab = (S, x, y, w, h, R, v = .7) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.tone(x + i, y + j, R, v - (j / h) * .2 - (i / w) * .1 + (j < 2 || i < 2 ? .2 : 0)); };
  const oval = (S, cx, cy, rx, ry, R, v) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = hypot(x / rx, y / ry); if (d <= 1) S.tone(cx + x, cy + y, R, v - (x / rx) * .12 - (y / ry) * .08 + (d > .86 ? .14 : 0)); } };
  const bottle = (S, x, y, n) => { const { P } = art(), R = [P.green, P.teal, P.gold, P.rose, P.sky, P.tile, P.white][floor(rnd(n) * 7)], hh = 6 + floor(rnd(n + 3) * 4); slab(S, x, y - hh, 4, hh, R, .66); S.rect(x + 1, y - hh - 3, 2, 3, R[3]); S.px(x + 1, y - hh + 1, R[5]); S.rect(x, y - 4, 4, 2, P.cream[4]); };
  const mug = (S, x, y) => { const { P } = art(); slab(S, x, y, 5, 5, P.gold, .7); S.rect(x, y, 5, 2, P.white[5]); S.rect(x + 5, y + 1, 2, 3, P.wood[3]); };
  const food = (S, x, y, n) => { const { P } = art(); oval(S, x, y, 5, 3, P.white, .8); if (rnd(n) > .5) oval(S, x, y - 1, 3, 2, P.tile, .7); else { S.rect(x - 3, y - 2, 3, 3, P.red[4]); S.rect(x, y - 1, 3, 2, P.leaf[4]); } };
  const candle = (S, x, y) => { const { P } = art(); S.rect(x, y - 6, 3, 6, P.cream[5]); S.rect(x - 1, y, 5, 2, P.gold[3]); S.px(x + 1, y - 8, [255, 244, 190]); S.px(x + 1, y - 7, [255, 180, 70]); S.px(x, y - 7, [255, 140, 50]); S.px(x + 2, y - 7, [255, 140, 50]); };
  const barrelAt = (S, x, y, n) => { const { P } = art(), half = (t) => 7 + sin(t * PI) * 2.6; S.lathe(x, y, y + 17, half, P.wood, { bend: 3 }); for (let i = -6; i <= 6; i += 4) for (let j = 3; j < 18; j++) S.px(x + round(i * (1 + sin((j / 17) * PI) * .2)), y + j, P.wood[1], .7); for (const t of [.2, .76]) { const w = floor(half(t)); for (let i = -w; i <= w; i++) { const d = round(sqrt(max(0, 1 - (i / (w + .5)) ** 2)) * 3); S.tone(x + i, y + round(t * 17) + d, P.dark, .5 - i / 26); S.tone(x + i, y + round(t * 17) + d + 1, P.dark, .5 - i / 26); } } oval(S, x, y + 1, 7, 3, P.wood, .9); oval(S, x, y + 1, 5, 2, P.wood, .62); if (rnd(n) > .7) oval(S, x, y + 1, 3, 1, P.gold, .8); };
  const crateAt = (S, x, y, s) => { const { P } = art(); slab(S, x, y, s, s, P.wood, .72); for (let i = 1; i < s - 1; i++) { S.px(x + i, y + i, P.wood[1]); S.px(x + i + 1, y + i, P.wood[4]); } S.rect(x, y + 3, s, 1, P.wood[1]); S.rect(x, y + s - 4, s, 1, P.wood[1]); };
  const sackAt = (S, x, y) => { const { P } = art(); S.lathe(x, y, y + 15, (t) => (t < .2 ? 3 + t * 8 : 5 + sin(t * PI * .9) * 4), P.gold, { bend: 3, soft: -.34 }); S.rect(x - 3, y + 3, 7, 2, P.red[2]); S.rect(x - 4, y - 1, 3, 3, P.gold[2]); S.rect(x + 2, y - 2, 3, 4, P.gold[3]); for (let j = 6; j < 14; j++) S.px(x - 1 + (j >> 2), y + j, P.wood[2]); };
  const chairAt = (S, x, y, back) => { const { P } = art(); if (back < 0) slab(S, x, y - 9, 11, 9, P.wood, .6); slab(S, x, y, 11, 7, P.wood, .82); S.rect(x + 1, y + 7, 2, 5, P.wood[1]); S.rect(x + 8, y + 7, 2, 5, P.wood[1]); if (back > 0) { slab(S, x, y + 4, 11, 8, P.wood, .55); S.rect(x + 3, y + 6, 1, 5, P.wood[1]); S.rect(x + 7, y + 6, 1, 5, P.wood[1]); } };
  const PROPS = {
    barrel: [22, 26, 1, 1, (S, n) => barrelAt(S, 11, 3, n)],
    barrels: [42, 42, 2, 1, (S, n) => { barrelAt(S, 11, 18, n); barrelAt(S, 31, 19, n + 1); barrelAt(S, 21, 3, n + 2); }],
    crates: [38, 38, 2, 1, (S, n) => { crateAt(S, 2, 18, 17); crateAt(S, 19, 20, 15); crateAt(S, 8 + floor(rnd(n) * 8), 3, 15); }],
    crate: [20, 22, 1, 1, (S) => crateAt(S, 2, 3, 16)],
    sacks: [34, 30, 2, 1, (S) => { sackAt(S, 9, 11); sackAt(S, 24, 12); sackAt(S, 17, 3); }],
    table: [62, 54, 3, 2, (S, n) => { const { P } = art(); chairAt(S, 26, 12, -1); chairAt(S, 1, 24, 0); chairAt(S, 50, 24, 0); S.lathe(31, 30, 46, (t) => 4 + t * t * 6, P.wood, { bend: 3 }); oval(S, 31, 31, 22, 13, P.dark, .3); oval(S, 31, 29, 22, 13, P.wood, .3); oval(S, 31, 27, 22, 13, P.wood, .28); oval(S, 31, 26, 20, 11, P.gold, .46); for (let i = -18; i <= 18; i++) S.px(31 + i, 27 + round(sin(i * .4) * 1.5), P.wood[2]); food(S, 22, 26, n); food(S, 40, 29, n + 1); mug(S, 30, 18); mug(S, 18, 30); candle(S, 33, 28); bottle(S, 43, 26, n + 2); if (rnd(n) > .4) chairAt(S, 25, 40, 1); }],
    cards: [50, 46, 2, 2, (S, n) => { const { P } = art(); chairAt(S, 2, 18, 0); chairAt(S, 37, 20, 0); S.lathe(25, 24, 40, () => 4, P.wood, { bend: 2 }); oval(S, 25, 24, 18, 11, P.wood, .5); oval(S, 25, 22, 15, 8, P.green, .56); for (let i = 0; i < 6; i++) { const x = 14 + floor(rnd(n + i) * 20), y = 17 + floor(rnd(n + i * 3) * 9); slab(S, x, y, 4, 5, P.white, .9); S.px(x + 1, y + 2, (i % 2 ? P.red : P.dark)[2]); } for (let i = 0; i < 3; i++) S.rect(30, 24 - i * 2, 5, 2, [P.red, P.gold, P.blue][i][4]); }],
    stool: [14, 20, 0, 0, (S) => { const { P } = art(); S.rect(3, 9, 2, 8, P.dark[2]); S.rect(9, 9, 2, 8, P.dark[2]); oval(S, 7, 8, 6, 4, P.red, .62); }],
    chair: [16, 26, 0, 0, (S) => chairAt(S, 2, 12, -1)],
    bar: [100, 46, 6, 1, (S, n) => { const { P } = art(); for (let x = 2; x < 98; x++) for (let y = 24; y < 44; y++) S.tone(x, y, P.wood, .5 - (y - 24) * .012 + (x % 24 < 2 ? -.2 : 0) + (x % 24 === 2 ? .16 : 0) + (x % 24 > 6 && x % 24 < 20 && y > 28 && y < 40 ? -.1 : 0)); slab(S, 1, 15, 98, 10, P.gold, .6); slab(S, 2, 42, 96, 2, P.dark, .4); for (let i = 0; i < 8; i++) { const x = 6 + i * 12 + floor(rnd(n + i) * 4), k = floor(rnd(n + i * 5) * 4); if (k === 0) bottle(S, x, 21, n + i); else if (k === 1) mug(S, x, 16); else if (k === 2) food(S, x + 3, 19, n + i); else candle(S, x, 19); } }],
    shelf: [50, 58, 3, 1, (S, n) => { const { P } = art(); slab(S, 1, 4, 48, 52, P.wood, .5); S.rect(4, 8, 42, 45, P.wood[0]); for (let r = 0; r < 3; r++) { const y = 21 + r * 15; slab(S, 3, y, 44, 3, P.wood, .72); for (let x = 5; x < 42; x += 5) { const q = rnd(n + r * 17 + x); if (q < .4) bottle(S, x, y, n + x + r); else if (q < .8) { const R = [P.red, P.blue, P.green, P.plum, P.teal][floor(rnd(x + r + n) * 5)], hh = 8 + floor(rnd(x * 3 + r) * 4); slab(S, x, y - hh, 4, hh, R, .6); S.rect(x, y - hh + 2, 4, 1, P.gold[4]); } else oval(S, x + 2, y - 4, 3, 4, P.tile, .7); } } slab(S, 1, 2, 48, 4, P.wood, .8); }],
    chest: [24, 20, 1, 1, (S) => { const { P } = art(); slab(S, 2, 7, 20, 11, P.wood, .66); slab(S, 2, 2, 20, 7, P.wood, .82); for (const x of [5, 17]) S.rect(x, 2, 2, 16, P.gold[3]); S.rect(10, 8, 4, 4, P.gold[5]); }],
    rack: [42, 44, 2, 1, (S, n) => { const { P } = art(); S.rect(3, 6, 2, 36, P.dark[3]); S.rect(37, 6, 2, 36, P.dark[3]); slab(S, 1, 5, 40, 3, P.gold, .7); for (let i = 0; i < 6; i++) { const x = 8 + i * 5, R = [P.red, P.blue, P.plum, P.cream, P.teal, P.gold][floor(rnd(n + i) * 6)]; S.lathe(x, 9, 30 + floor(rnd(n + i * 3) * 8), (t) => 2 + t * 3, R, { bend: 1 }); S.px(x, 8, P.gold[5]); } }],
    dresser: [40, 50, 2, 1, (S, n) => { const { P } = art(); oval(S, 20, 17, 14, 15, P.gold, .7); oval(S, 20, 17, 11, 12, P.sky, .72); for (let i = -6; i < 6; i++) S.rect(16 + i, 17 - i, 2, 1, P.white[5]); for (let a = 0; a < 10; a++) { const q = PI + (a / 9) * PI; S.rect(round(20 + cos(q) * 14), round(17 + sin(q) * 15), 2, 2, [255, 236, 170]); } slab(S, 2, 31, 36, 7, P.wood, .82); slab(S, 4, 38, 8, 10, P.wood, .55); slab(S, 28, 38, 8, 10, P.wood, .55); bottle(S, 6, 33, n); bottle(S, 31, 33, n + 1); oval(S, 18, 33, 4, 2, P.pink, .8); candle(S, 24, 33); }],
    sofa: [52, 34, 3, 1, (S) => { const { P } = art(); slab(S, 4, 4, 44, 16, P.rose, .62); slab(S, 6, 18, 40, 11, P.rose, .86); slab(S, 1, 12, 7, 19, P.rose, .6); slab(S, 44, 12, 7, 19, P.rose, .6); S.rect(26, 19, 1, 9, P.rose[1]); S.rect(5, 30, 3, 3, P.gold[3]); S.rect(44, 30, 3, 3, P.gold[3]); slab(S, 11, 11, 9, 8, P.gold, .7); }],
    piano: [56, 48, 3, 2, (S) => { const { P } = art(); slab(S, 2, 4, 50, 24, P.dark, .42); slab(S, 4, 26, 46, 9, P.dark, .3); for (let x = 6; x < 48; x += 3) { S.rect(x, 28, 2, 6, P.white[5]); if (x % 9 !== 0) S.rect(x + 2, 28, 1, 4, P.dark[0]); } for (const x of [5, 46]) S.rect(x, 35, 4, 11, P.dark[1]); slab(S, 18, 12, 18, 12, P.cream, .85); for (let y = 15; y < 22; y += 2) S.rect(20, y, 14, 1, P.dark[3]); candle(S, 8, 9); candle(S, 43, 9); }],
    plant: [28, 38, 1, 1, (S, n) => { const { P } = art(); S.lathe(14, 25, 34, (t) => 8 - t * 2, P.tile, { bend: 3 }); for (let i = 0; i < 28; i++) { const a = rnd(n + i) * 6.28, d = rnd(n + i * 5) * 10; oval(S, round(14 + cos(a) * d), round(15 + sin(a) * d * .8), 3, 2, P.leaf, .4 + rnd(i * 9) * .55); } }],
    candelabra: [20, 40, 1, 1, (S) => { const { P } = art(); S.rect(9, 12, 2, 24, P.gold[3]); oval(S, 10, 36, 6, 3, P.gold, .6); slab(S, 3, 14, 14, 2, P.gold, .7); candle(S, 2, 12); candle(S, 8, 10); candle(S, 14, 12); }],
    coats: [26, 46, 1, 1, (S) => { const { P } = art(); S.rect(12, 4, 3, 38, P.wood[2]); oval(S, 13, 42, 8, 3, P.wood, .5); oval(S, 13, 5, 3, 3, P.wood, .8); S.lathe(7, 9, 30, (t) => 3 + t * 3, P.blue, { bend: 2 }); S.lathe(19, 11, 27, (t) => 3 + t * 2, P.cream, { bend: 2 }); oval(S, 13, 8, 7, 3, P.dark, .5); }],
    mannequin: [22, 40, 1, 1, (S, n) => { const { P } = art(), R = [P.plum, P.teal, P.red][floor(rnd(n) * 3)]; oval(S, 11, 6, 4, 5, P.cream, .8); S.lathe(11, 11, 28, (t) => (t < .45 ? 6 - t * 6 : 3 + (t - .45) * 14), R, { bend: 3 }); S.rect(10, 30, 2, 7, P.wood[2]); oval(S, 11, 37, 6, 2, P.wood, .5); S.rect(7, 16, 9, 2, P.gold[4]); }],
    winch: [44, 38, 2, 1, (S) => { const { P } = art(); slab(S, 3, 24, 38, 12, P.wood, .55); for (const [cx, cy, r] of [[15, 18, 12], [31, 22, 8]]) { for (let a = 0; a < 16; a++) { const q = (a / 16) * 2 * PI; S.rect(round(cx + cos(q) * r) - 1, round(cy + sin(q) * r) - 1, 3, 3, P.stone[a % 2 ? 2 : 3]); } oval(S, cx, cy, r - 1, r - 1, P.stone, .42); oval(S, cx, cy, r - 5, r - 5, P.dark, .5); oval(S, cx, cy, 2, 2, P.gold, .8); } for (let x = 4; x < 40; x += 3) S.rect(x, 3 + (x % 6 ? 1 : 0), 3, 2, P.cream[3]); }],
    rope: [22, 18, 1, 1, (S) => { const { P } = art(); for (let r = 9; r > 2; r -= 2) oval(S, 11, 9, r, round(r * .66), P.cream, r % 4 === 1 ? .4 : .66); }],
    stand: [18, 34, 0, 0, (S) => { const { P } = art(); S.rect(8, 12, 2, 18, P.dark[3]); oval(S, 9, 31, 6, 2, P.dark, .5); slab(S, 2, 3, 15, 10, P.cream, .86); for (let y = 6; y < 11; y += 2) S.rect(4, y, 11, 1, P.dark[2]); }],
    pillar: [36, 96, 1, 1, (S) => { const { P, noise } = art(); S.lathe(18, 4, 90, (t) => 8 + abs(t - .5) * 6 + (t > .9 ? (t - .9) * 60 : 0), P.root, { bend: 4, paint: (u, t, x, y) => (noise(x * 6, y * 6) > .66 ? P.moss : null) }); for (let y = 16; y < 80; y += 22) for (let i = -10; i <= 10; i++) S.tone(18 + i, y + round(sin(i / 3) * 2) + 3, P.gold, .7 - i / 40); }],
    stairs: [62, 66, 3, 2, (S) => { const { P } = art(); for (let k = 0; k < 8; k++) { const y = 8 + k * 7; slab(S, 9, y, 44, 4, P.wood, .82 - k * .02); slab(S, 9, y + 4, 44, 3, P.wood, .32); S.rect(24, y, 14, 4, P.red[2 + (k % 2)]); } for (const x of [3, 53]) { for (let y = 6; y < 62; y += 9) slab(S, x + 1, y - 2, 3, 12, P.wood, .5); for (let y = 0; y < 62; y++) slab(S, x, y + 2, 6, 1, P.wood, .72); oval(S, x + 3, 3, 4, 3, P.gold, .8); } }],
    set: [60, 66, 3, 1, (S, n) => { const { P, noise } = art(); slab(S, 4, 4, 52, 54, P.wood, .56); for (let y = 7; y < 55; y++) for (let x = 7; x < 53; x++) { const sea = y > 36 + sin(x / 6 + n) * 3, moon = hypot(x - 40, y - 18) < 8; S.tone(x, y, sea ? P.teal : P.blue, moon ? .98 : sea ? .4 + (noise(x * 6, y * 20) > .6 ? .3 : 0) : .3 + (noise(x * 2, y * 2) - .5) * .2); } S.rect(8, 56, 3, 9, P.wood[1]); S.rect(49, 56, 3, 9, P.wood[1]); }],
    seats: [58, 30, 0, 0, (S, n) => { const { P } = art(); for (let i = 0; i < 3; i++) { if (rnd(n + i) < .12) continue; const x = 2 + i * 19; slab(S, x + 1, 2, 16, 14, P.red, .6); slab(S, x + 1, 2, 16, 3, P.gold, .8); slab(S, x, 14, 18, 7, P.red, .8); slab(S, x + 1, 21, 3, 6, P.wood, .5); slab(S, x + 14, 21, 3, 6, P.wood, .5); } }],
    rail: [34, 20, 0, 0, (S) => { const { P } = art(); for (let x = 0; x < 34; x++) { const y = 7 + round(sin((((x + 31) % 32) / 32) * PI) * 4); S.rect(x, y, 1, 2, P.cream[x % 3 ? 3 : 2]); } slab(S, 0, 4, 4, 15, P.wood, .7); oval(S, 2, 4, 2, 2, P.gold, .8); }],
  };
  // ---- what hangs on the walls: painted straight on the wall, centred at (x, y)
  const HANG = {
    lantern(S, x, y) { const { P } = art(); S.rect(x - 1, y - 9, 2, 4, P.dark[2]); slab(S, x - 4, y - 5, 8, 2, P.gold, .5); for (let j = -3; j <= 6; j++) for (let i = -3; i <= 2; i++) S.px(x + i, y + j, abs(i + .5) < 1.6 && j > -2 && j < 5 ? [255, 244, 190] : [255, 186, 76]); S.rect(x - 1, y - 3, 1, 10, P.gold[1]); slab(S, x - 4, y + 7, 8, 2, P.gold, .5); },
    poster(S, x, y, n) { const { P } = art(), k = floor(rnd(n) * 3); slab(S, x - 8, y - 11, 16, 22, k === 2 ? P.peach : P.cream, .8); S.rect(x - 7, y - 10, 1, 1, P.red[3]); S.rect(x + 6, y - 10, 1, 1, P.red[3]); S.rect(x - 5, y - 8, 11, 2, P.wood[1]); if (k === 0) { slab(S, x - 5, y - 5, 10, 9, P.tile, .7); oval(S, x, y - 2, 2, 3, P.cream, .8); } else if (k === 1) { oval(S, x, y - 1, 4, 5, P.red, .6); S.rect(x - 2, y - 2, 1, 1, P.dark[0]); S.rect(x + 1, y - 2, 1, 1, P.dark[0]); } else for (let j = -4; j < 4; j += 2) S.rect(x - 5, y + j, 10 - (j & 3), 1, P.dark[3]); S.rect(x - 5, y + 6, 10, 1, P.wood[2]); S.rect(x - 4, y + 8, 7, 1, P.wood[2]); },
    painting(S, x, y, n) { const { P } = art(); slab(S, x - 15, y - 11, 30, 22, P.gold, .66); slab(S, x - 12, y - 8, 24, 16, rnd(n) > .5 ? P.blue : P.teal, .4); if (rnd(n + 1) > .5) { oval(S, x - 3, y - 1, 4, 5, P.cream, .75); oval(S, x - 3, y - 5, 5, 3, P.gold, .9); S.rect(x - 7, y + 4, 9, 4, P.white[4]); } else { for (let i = -12; i < 12; i++) S.rect(x + i, y + round(sin(i / 4 + n) * 2), 1, 8 - round(sin(i / 4 + n) * 2), P.teal[2]); oval(S, x + 5, y - 3, 3, 3, P.cream, .95); } },
    mirror(S, x, y) { const { P } = art(); oval(S, x, y, 11, 16, P.gold, .66); oval(S, x, y, 8, 13, P.sky, .6); for (let i = -6; i < 5; i++) { S.rect(x + i, y - i - 2, 2, 1, P.white[5]); if (i > -3 && i < 3) S.rect(x + i + 2, y - i + 3, 2, 1, P.white[4]); } },
    window(S, x, y) { const { P } = art(); for (let j = -16; j <= 13; j++) for (let i = -10; i <= 10; i++) { const d = j < -6 ? hypot(i, j + 6) : abs(i); if (d > 10.5) continue; const e = d > 8 || j > 11 || i === 0 || j === -2; S.px(x + i, y + j, e ? P.wood[2] : i + j < -6 ? P.mint[5] : i - j > -2 ? P.sky[3] : P.mint[3]); } slab(S, x - 12, y + 13, 25, 3, P.wood, .7); },
    shelf(S, x, y, n) { const { P } = art(); for (const dy of [0, 16]) { slab(S, x - 18, y + dy, 36, 3, P.wood, .74); S.rect(x - 16, y + dy + 3, 2, 4, P.wood[1]); S.rect(x + 14, y + dy + 3, 2, 4, P.wood[1]); for (let i = -16; i < 13; i += 6) { const q = rnd(n + i + dy); if (q < .55) bottle(S, x + i, y + dy, n + i + dy); else if (q < .8) oval(S, x + i + 2, y + dy - 4, 3, 4, P.tile, .7); else slab(S, x + i, y + dy - 8, 4, 8, [P.red, P.blue, P.green][floor(q * 30) % 3], .6); } } },
    masks(S, x, y) { const { P } = art(); for (const [dx, dy, R, smile] of [[-7, -3, P.white, 1], [7, 3, P.gold, -1]]) { oval(S, x + dx, y + dy, 6, 8, R, .76); for (const e of [-2, 2]) S.rect(x + dx + e - 1, y + dy - 3, 2, 2, P.dark[0]); for (let i = -3; i <= 3; i++) S.px(x + dx + i, y + dy + 3 + (abs(i) < 2 ? smile : 0), P.dark[0]); } S.rect(x - 1, y - 9, 2, 5, P.red[3]); },
    clock(S, x, y) { const { P } = art(); oval(S, x, y, 9, 9, P.wood, .5); oval(S, x, y, 7, 7, P.cream, .9); S.rect(x, y - 5, 1, 6, P.dark[0]); S.rect(x, y, 4, 1, P.dark[0]); for (let a = 0; a < 12; a += 3) S.px(round(x + cos((a / 12) * 2 * PI) * 6), round(y + sin((a / 12) * 2 * PI) * 6), P.dark[2]); },
    dart(S, x, y) { const { P } = art(); for (const [r, R] of [[10, P.dark], [8, P.cream], [6, P.red], [4, P.cream], [2, P.green]]) oval(S, x, y, r, r, R, .6); S.rect(x + 2, y - 5, 5, 1, P.gold[5]); S.rect(x + 6, y - 7, 2, 3, P.red[4]); },
    board(S, x, y, n) { const { P } = art(); slab(S, x - 19, y - 13, 38, 26, P.wood, .55); slab(S, x - 17, y - 11, 34, 22, P.tile, .4); for (let i = 0; i < 7; i++) { const a = x - 15 + floor(rnd(n + i) * 24), b = y - 10 + floor(rnd(n + i * 7) * 11); slab(S, a, b, 8, 9, P.cream, .8); S.rect(a + 1, b + 3, 6, 1, P.dark[3]); S.rect(a + 1, b + 5, 4, 1, P.dark[3]); S.px(a + 4, b, P.red[3]); } },
    swords(S, x, y) { const { P } = art(); oval(S, x, y, 8, 9, P.wood, .6); for (const d of [-1, 1]) for (let i = -12; i <= 12; i++) { const a = x + i * d, b = y + i; S.rect(a, b, 2, 2, i < 6 ? P.stone[4] : P.gold[i < 9 ? 4 : 2]); } oval(S, x, y, 3, 3, P.red, .7); },
    moon(S, x, y) { const { P, noise } = art(); slab(S, x - 58, y - 28, 116, 52, P.gold, .55); for (let j = -24; j < 20; j++) for (let i = -54; i < 54; i++) { const sea = j > 6 + sin(i / 9) * 2, moon = hypot(i - 24, j + 10) < 11 && hypot(i - 19, j + 13) > 9; S.tone(x + i, y + j, sea ? P.teal : P.blue, moon ? 1 : sea ? .38 + (noise(i * 6, j * 20) > .62 ? .3 : 0) : .24 + (noise(i * 2, j * 2) - .5) * .2 + (rnd(i * 3 + j * 71) > .99 ? .6 : 0)); } },
    drape(S, x, y, n) { const { P } = art(), top = y - 22; for (let i = -12; i <= 12; i++) { const len = 26 + round((i / 12) ** 2 * 18) - floor(rnd(floor((i + n) / 4)) * 5); for (let j = 0; j < len; j++) S.tone(x + i, top + j, P.red, .52 + sin((x + i) * .6) * .3 - j / 200); } slab(S, x - 14, top - 2, 28, 3, P.gold, .7); },
    fire(S, x, y) { const { P, noise } = art(); slab(S, x - 24, y - 20, 48, 40, P.stone, .3); for (let j = -18; j < 20; j += 6) for (let i = -24 + ((j / 6) & 1) * 5; i < 24; i += 11) S.rect(x + i, y + j, 1, 6, P.stone[0]); for (let j = -8; j <= 19; j++) for (let i = -14; i <= 14; i++) { if (j < 0 && hypot(i / 14, j / 8) > 1) continue; const fl = (19 - j) / 22 + abs(i) / 19 + (noise((x + i) * 14, (y + j) * 7) - .5) * .8; S.px(x + i, y + j, fl < .38 ? [255, 246, 196] : fl < .62 ? [255, 190, 60] : fl < .86 ? [226, 98, 34] : [34, 16, 22]); } for (let i = -12; i <= 12; i += 6) S.rect(x + i, y + 6, 1, 14, P.dark[0]); S.rect(x - 14, y + 10, 29, 2, P.dark[1]); slab(S, x - 27, y - 25, 54, 6, P.wood, .72); candle(S, x - 20, y - 27); candle(S, x + 17, y - 27); bottle(S, x - 4, y - 25, 3); },
  };
  const LIT = { lantern: [58, .15], fire: [76, .2], candelabra: [50, .13], dresser: [42, .1], table: [44, .09], piano: [40, .08], bar: [52, .08] };

  // ---- what lies flat on the floor
  const FLAT = {
    rug(S, x, y, w, h, n) { const { P, mix } = art(), R = [P.red, P.teal, P.plum, P.green, P.blue][floor(rnd(n) * 5)].map((c) => mix(c, P.wood[2], .25)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = min(i, w - 1 - i, j, h - 1 - j), q = (i + j) % 16 < 2 || (i - j + 512) % 16 < 2; S.px(x + i, y + j, d < 2 ? R[1] : d < 5 ? P.gold[3] : d < 7 ? R[1] : q ? R[4] : hypot((i % 24) - 12, (j % 24) - 12) < 4 ? P.gold[4] : R[3]); } for (let i = 1; i < w; i += 3) { S.rect(x + i, y - 3, 1, 3, P.cream[3]); S.rect(x + i, y + h, 1, 3, P.cream[3]); } },
    papers(S, x, y, w, h, n) { const { P } = art(); for (let k = 0; k < (w * h) / 1500; k++) { const a = x + floor(rnd(n + k) * (w - 8)), b = y + floor(rnd(n + k * 7) * (h - 6)); slab(S, a, b, 7, 5, P.cream, .78); S.rect(a + 1, b + 2, 4, 1, P.dark[3]); } },
    rose(S, x, y, w, h) { const { P, noise } = art(), cx = x + w / 2, cy = y + h / 2, R = h / 2;
      for (let j = -R; j <= R; j++) for (let i = -R * 1.25; i <= R * 1.25; i++) { const u = i / 1.25, d = hypot(u, j) / R; if (d > 1) continue; const a = Math.atan2(j, u), star = d < .3 + .5 * Math.pow(abs(cos(a * 4)), 9), e = abs(d - .97) < .03 || abs(d - .86) < .018 || abs(d - .3) < .018; const X = round(cx + i), Y = round(cy + j);
        if (e) S.tone(X, Y, P.gold, .42); else if (d > .86) S.tone(X, Y, P.plum, .26 + (floor((a + PI) * 14) % 2) * .14, .85); else if (d < .12) S.tone(X, Y, P.gold, .5 - d, .9); else if (star) S.tone(X, Y, sin(a * 8) > 0 ? P.red : P.gold, .34, .7); else if (d < .3) S.tone(X, Y, P.plum, .26, .75); else if (abs(d - .62) < .012) S.tone(X, Y, P.gold, .34, .8); } },
    chalk(S, x, y, w, h) { const { P } = art(); const cx = x + w / 2, cy = y + h / 2; for (const [r, dash] of [[w / 2, 5], [w / 2 - 14, 3], [w / 6, 4]]) for (let a = 0; a < r * 7; a++) { const q = a / r / 7 * 2 * PI; if (floor(a / dash) % 3 === 2 || rnd(a) < .18) continue; S.rect(round((cx + cos(q) * r) / 2) * 2, round((cy + sin(q) * r * h / w) / 2) * 2, 2, 2, P.cream[4], .55); } for (let k = 0; k < 12; k++) { const q = (k / 12) * 2 * PI, a = round(cx + cos(q) * w * .42), b = round(cy + sin(q) * h * .42); for (let i = -4; i <= 4; i += 2) { S.rect(a + i, b + i, 2, 2, P.cream[4], .5); S.rect(a + i, b - i, 2, 2, P.cream[4], .5); } } },
  };

  // ================= the whole inside =================
  // M: { w, h, root, floors: [[x0,y0,x1,y1,floor,wall]], back: [same], props: [[name,tx,ty]], hang: [[name,tx,ty]], flat: [[name,x0,y0,x1,y1]] }
  const cells = (M) => { const at = new Array(M.w * M.h).fill(null); for (const L of [M.floors, M.back || []]) for (const [a, b, c, d, k, wall] of L) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) at[y * M.w + x] = { k, wall: wall || (M.root ? 'root' : 'timber'), back: L !== M.floors }; return at; };
  // the tiles the feet cannot enter: everything outside the floors, and under the furniture
  const solids = (M) => { const s = []; for (const [name, tx, ty] of M.props || []) { const [, , sw, sd] = PROPS[name]; for (let j = 0; j < sd; j++) for (let i = 0; i < sw; i++) s.push([tx + i, ty + j]); } return s; };

  function* paint(g, M, seed = 1) {
    const { Sheet, P, noise } = art(), W = M.w * TS, H = M.h * TS, S = new Sheet(W, H), at = cells(M);
    const get = (x, y) => (x < 0 || y < 0 || x >= M.w || y >= M.h ? null : at[y * M.w + x]);
    const faceOf = (x, y) => { if (get(x, y)) return null; for (let n = 1; n <= 4; n++) if (get(x, y + n)) return { n, c: get(x, y + n) }; return null; };
    const inside = (x, y) => !!(get(x, y) || faceOf(x, y));
    for (let ty = 0; ty < M.h; ty++) { yield; for (let tx = 0; tx < M.w; tx++) {
      const c = get(tx, ty), f = c ? null : faceOf(tx, ty); if (!c && !f) continue;
      for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = tx * TS + i, y = ty * TS + j;
        if (f) { let top = 1; while (top < 4 && !get(tx, ty + f.n - top - 1)) top++; wallPx(S, x, y, (f.n - 1) * TS + TS - 1 - j, top * TS, f.c.wall); } else floorPx(S, x, y, c.k);
      }
      if (c) { // shade along the walls, and the boards behind a rail are darker than where one walks
        if (!get(tx, ty - 1)) for (let j = 0; j < 9; j++) for (let i = 0; i < TS; i++) if ((i + j) % 2 || j < 5) S.px(tx * TS + i, ty * TS + j, BLACK, .42 - j * .045);
        for (const dx of [-1, 1]) if (!get(tx + dx, ty)) for (let i = 0; i < 6; i++) for (let j = 0; j < TS; j++) if ((i + j) % 2 || i < 3) S.px(tx * TS + (dx < 0 ? i : TS - 1 - i), ty * TS + j, BLACK, .38 - i * .06);
        if (c.back && c.k !== 'water') for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) S.px(tx * TS + i, ty * TS + j, [12, 8, 28], .34);
      }
    } }
    // the flat things
    for (const [i, [name, a, b, c, d]] of (M.flat || []).entries()) FLAT[name](S, a * TS + 4, b * TS + 4, (c - a + 1) * TS - 8, (d - b + 1) * TS - 8, seed + i * 13);
    yield;
    // roots of the great mangroves, breaking in through the walls: thick, outlined, mossy on their backs
    { const R = new Sheet(W, H);
      for (let k = 0, n = 0; k < 600 && n < (M.root ? 26 : 8); k++) {
        const tx = floor(rnd(seed + k * 3.1) * M.w), ty = floor(rnd(seed + k * 5.7) * M.h); if (inside(tx, ty)) continue; const side = inside(tx + 1, ty) ? 1 : inside(tx - 1, ty) ? -1 : 0; if (!side) continue; n++;
        let x = tx * TS + 8 + side * 2, y = ty * TS;
        for (let q = 0; q < 84; q++) { const r = 6.5 * (1 - q / 96); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const c = get(floor((x + i) / TS), floor((y + j) / TS)); if (c && !c.back && abs(x + i - (tx * TS + 8)) > 30) continue; R.tone(round(x + i), round(y + j), j < -r * .25 && noise((x + i) * 5, (y + j) * 5) > .5 ? P.moss : P.root, .8 - (i + j + 2 * r) / (4 * r + .1) * .62 + (abs(sin((q + i) / 3)) > .92 ? -.14 : 0)); } x += sin(q / 9 + k) * .55 + side * (q < 20 ? .25 : -.05); y += .8; }
      }
      R.line(); for (let i = 0; i < R.d.length; i += 4) if (R.d[i + 3] > 90) { S.d[i] = R.d[i]; S.d[i + 1] = R.d[i + 1]; S.d[i + 2] = R.d[i + 2]; S.d[i + 3] = 255; }
    }
    yield;
    // the things on the walls
    const lights = [];
    for (const [i, [name, tx, ty]] of (M.hang || []).entries()) { const x = round(tx * TS) + 8, y = round(ty * TS) + 8; HANG[name](S, x, y, seed + i * 7); if (LIT[name]) lights.push([x, y + (name === 'lantern' ? 22 : 26), ...LIT[name]]); }
    dusk(S.d); yield;
    // furniture: each on its own sheet, so people walk before and behind it
    const sprites = [];
    for (const [i, [name, tx, ty]] of (M.props || []).entries()) { if (!(i & 3)) yield; const [w, h, sw, sd, draw] = PROPS[name], s = new Sheet(w, h); draw(s, seed + i * 11); dusk(s.d); s.line();
      const x = round(tx * TS + (sw ? (sw * TS - w) / 2 : 0)), base = round((ty + max(sd, 1)) * TS); sprites.push({ c: s.canvas(), x, y: base - h, base: base - 2 });
      for (let j = -5; j <= 4; j++) for (let a = -w / 2 + 2; a <= w / 2 - 2; a++) if (hypot(a / (w / 2 - 2), j / 5) < 1) S.px(round(x + w / 2 + a + 3), base - 3 + j, [14, 6, 30], .36);
      if (LIT[name]) lights.push([x + w / 2, base - 6, ...LIT[name]]); }
    // warm pools under the lamps, in steps with a fine grain
    for (const [lx, ly, r] of lights) for (let y = max(0, ly - r); y < min(H, ly + r); y++) for (let x = max(0, lx - r); x < min(W, lx + r); x++) { const d = hypot(x - lx, (y - ly) * 1.25) / r; if (d >= 1 || !get(floor(x / TS), floor(y / TS))) continue; const a = floor((1 - d) * 4 + ((x + y * 3) % 4) / 5) / 4 * .3; if (a > 0) S.px(x, y, [255, 178, 84], a); }
    yield;
    yield* frame(S, M.w, M.h, inside, M.root);
    yield; g.drawImage(S.canvas(), 0, 0);
    return { sprites, lights };
  }

  // the picture as a place wants it: furniture sorted with the people, lamps breathing over it
  const scene = (res) => ({ inside: true, sprites: res.sprites, arches: [], heaps: [], springs: [], under() {}, over() {}, list: () => res.sprites.map((q) => ({ y: q.base, f: (g) => g.drawImage(q.c, q.x, q.y) })),
    light(g, cx, cy, VW, VH, now) { g.save(); g.globalCompositeOperation = 'lighter';
      for (const [i, [x, y, r, a]] of res.lights.entries()) { if (x - cx < -r || x - cx > VW + r || y - cy < -r * 2 || y - cy > VH + r) continue; const f = a * (.42 + .09 * sin(now / 130 + i * 2.6) + .06 * sin(now / 370 + i)); for (const [k, m] of [[.62, .34], [.36, .5], [.16, .7]]) { g.fillStyle = `rgba(150,86,30,${(f * m).toFixed(3)})`; g.beginPath(); g.ellipse(x - cx, y - 10 - cy, r * k, r * k * .8, 0, 0, 2 * PI); g.fill(); } }
      g.restore(); } });

  return { PROPS, HANG, FLAT, cells, solids, paint, scene, frame, dusk };
})();
