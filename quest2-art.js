// Quest 02: the abandoned theatre in the lawless groves (grove 6 side, sab-lawless.js). A house that paints itself, like the others of sabaody-parts.js.
'use strict';
{
  const { P, Sheet, noise } = SABAODYART, { STYLES, wall, ell, beam } = SABPARTS, { sin, cos, abs, round, floor, hypot, sqrt, min, max, PI } = Math;
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const mix = SABAODYART.mix, shade = (R, c, k) => R.map((v) => mix(v, c, k));
  STYLES.oldtheatre = { tall: 250, draw: function* (S, { x, w, mid, base, dx }) {
    const DUSK = [46, 36, 74], PLASTER = shade(P.rose, P.stone[3], .34), ROOF = shade(P.plum, DUSK, .12), GOLD = shade(P.gold, P.wood[2], .34), STONE = shade(P.cream, P.stone[2], .45), VELVET = shade(P.red, DUSK, .18), BOARD = shade(P.wood, P.stone[2], .2);
    const h = 104, y0 = base - h, W = w;
    // ---- the roof: a long hipped roof of shingles going back, with the fly tower over the stage behind it ----
    for (let y = y0 - 128; y < y0 - 58; y++) for (let i = 70; i < W - 70; i++) { const u = (i - W / 2) / (W / 2 - 70); let v = .6 - u * .16 - (y - y0 + 128) * .001 - ((i % 9) === 0 ? .2 : 0); if ((y - y0 + 200) % 14 === 0) v -= .12; S.tone(x + i, y, shade(PLASTER, DUSK, .3), v); }
    for (let i = 64; i < W - 64; i++) for (let j = 0; j < 9; j++) S.tone(x + i, y0 - 137 + j, STONE, .9 - j * .07 - (i % 16 === 0 ? .2 : 0));
    yield;
    for (let y = y0 - 74; y < y0; y++) { const k = (y - y0 + 74) / 74, l = round(30 * (1 - k)); for (let i = l - 4; i < W - l + 4; i++) { const r = floor((y - y0 + 200) / 6), edge = (i + (r & 1) * 5) % 10 === 0, lip = (y - y0 + 200) % 6 === 5; S.tone(x + i, y, ROOF, .72 - (i / W) * .22 - (edge ? .18 : 0) - (lip ? .16 : 0) + (rnd(r * 31 + floor((i + (r & 1) * 5) / 10)) - .5) * .3); } }
    for (let i = 24; i < W - 24; i++) { S.tone(x + i, y0 - 76, STONE, .86); S.tone(x + i, y0 - 75, STONE, .62); }
    yield;
    // a hole where the roof gave way: black, with the broken rafters across it
    const hole = (cx, cy, rx, ry, s) => { for (let j = -ry - 3; j <= ry + 3; j++) for (let i = -rx - 3; i <= rx + 3; i++) { const d = hypot(i / rx, j / ry) + (noise((i + s) * 9, j * 9) - .5) * .7; if (d < 1) S.px(cx + i, cy + j, j < -ry * .3 ? [20, 12, 32] : [32, 20, 46]); else if (d < 1.22) S.tone(cx + i, cy + j, ROOF, .28); } beam(S, cx - rx, cy - 2, cx + rx - 3, cy + 5, 3, BOARD, .55); beam(S, cx - 5, cy - ry + 2, cx + 3, cy + ry - 2, 2, BOARD, .4); };
    hole(x + 62, y0 - 38, 22, 15, 3); hole(x + W - 104, y0 - 52, 13, 9, 11);
    // ---- the front ----
    wall(S, x, y0, W, h, PLASTER, { v: .72, fall: .2, seed: 5 }); yield;
    // plaster fallen away, bare brick under it
    for (const [px, py, rx, ry] of [[24, 22, 20, 13], [W - 40, 68, 18, 20], [W - 92, 14, 14, 8], [76, 86, 16, 10], [8, 76, 10, 18]]) for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const X = px + i, Y = py + j, d = hypot(i / rx, j / ry) + (noise(X * 8, Y * 8) - .5) * .8; if (d > 1 || X < 0 || X >= W || Y < 0 || Y >= h) continue; const r = floor(Y / 6), m = Y % 6 === 0 || (X + (r & 1) * 6) % 12 === 0; S.tone(x + X, y0 + Y, P.tile, m ? .2 : .5 + (rnd(r * 17 + floor((X + (r & 1) * 6) / 12)) - .5) * .25 - (d > .82 ? .2 : 0)); }
    // long cracks
    for (const [px, py, len, s] of [[46, 6, 44, 1], [W - 62, 24, 52, 2], [W - 16, 4, 30, 3], [64, 50, 26, 4]]) { let X = px; for (let j = 0; j < len; j++) { X += round((rnd(s * 100 + j) - .5) * 2.4); S.px(x + X, y0 + py + j, PLASTER[0]); S.px(x + X + 1, y0 + py + j, PLASTER[4], .6); if (j % 13 === 7) for (let k = 1; k < 7; k++) S.px(x + X + k, y0 + py + j + round(k * .5), PLASTER[0]); } }
    yield;
    // ---- tall windows, boarded over ----
    const win = (cx, s) => { const top = y0 + 30; for (let j = 0; j < 46; j++) for (let i = -13; i <= 13; i++) { const e = j < 13 ? hypot(i, j - 13) : abs(i); if (e > 13) continue; if (e > 10 || j > 43) S.tone(cx + i, top + j, STONE, .8 - i * .008); else S.px(cx + i, top + j, abs(i) < 1 || j === 22 ? [72, 58, 92] : (i + j * 2 + s * 7) % 29 < 3 && j < 20 ? [86, 104, 140] : [28, 18, 42]); }
      for (const [ay, by, o] of [[9, 17, 0], [33, 22, 1], [33, 40, 2]]) { const d = rnd(s + o) * 4 - 2; beam(S, cx - 15, top + ay + d, cx + 14, top + by - d, 5, BOARD, .66); for (const X of [-12, 11]) S.px(cx + X, round(top + (ay + by) / 2 + (X < 0 ? (ay - by) / 3 : (by - ay) / 3)) + 2, P.stone[1]); }
      for (let i = -16; i <= 16; i++) { S.tone(cx + i, top + 46, STONE, .9); S.tone(cx + i, top + 47, STONE, .66); S.tone(cx + i, top + 48, STONE, .42); } };
    win(x + 34, 1); win(x + 76, 2); win(x + W - 77, 3); win(x + W - 35, 4); yield;
    // ---- torn posters on the wall ----
    const poster = (px, py, s, C) => { for (let j = 0; j < 19; j++) for (let i = 0; i < 13; i++) { if (j > 12 && i + (19 - j) * 1.3 < 6 + rnd(s) * 4) continue; if (rnd(s * 50 + i * 7 + j * 13) > .965) continue; S.tone(px + i, py + j, P.cream, .86 - i * .02); } S.rect(px + 2, py + 2, 9, 2, P.dark[2]); ell(S, px + 6, py + 9, 3, 3, C, .5); for (let k = 0; k < 2; k++) S.rect(px + 3, py + 14 + k * 2, 7 - k * 2, 1, P.dark[3]); S.px(px + 6, py, P.stone[1]); };
    poster(x + 49, y0 + 60, 1, VELVET); poster(x + W - 57, y0 + 56, 4, P.teal); poster(x + 9, y0 + 44, 7, GOLD);
    // ---- the porch: columns, one broken, and the gable with the two masks ----
    const door = dx != null ? dx : mid;
    const column = (cx, from, broken) => { const top = broken ? from + 40 : from; for (let y = top; y < base - 8; y++) for (let i = -5; i <= 5; i++) { const u = i / 5; S.tone(cx + i, y, STONE, .9 - (u + 1) * .24 - (abs(i) % 3 === 2 ? .16 : 0) + (noise((cx + i) * 7, y * 3) - .5) * .12); } if (!broken) for (let j = 0; j < 6; j++) for (let i = -8; i <= 8; i++) S.tone(cx + i, top + j, STONE, .92 - j * .09 - (i + 8) * .012); else for (let i = -5; i <= 5; i++) for (let j = 0; j < 4 + rnd(i + 9) * 6; j++) S.tone(cx + i, top - j, STONE, .8 - (i + 5) * .04); for (let j = 0; j < 8; j++) for (let i = -8; i <= 8; i++) S.tone(cx + i, base - 8 + j, STONE, .8 - j * .06 - (i + 8) * .014); };
    for (const [k, i] of [[-52, 0], [-31, 1], [31, 2], [52, 3]]) column(door + k, y0 - 2, i === 3);
    // the gable
    for (let j = 0; j < 46; j++) { const half = round(12 + j * 1.18); for (let i = -half; i <= half; i++) { const rim = j < 5 || abs(i) > half - 6; S.tone(door + i, y0 - 48 + j, rim ? STONE : ROOF, rim ? .88 - (i + half) / half * .18 : .34 + (1 - j / 46) * .1); } }
    for (let i = -72; i <= 72; i++) for (let j = 0; j < 11; j++) S.tone(door + i, y0 - 3 + j, j === 4 || j === 5 ? GOLD : STONE, .9 - j * .045 - (i + 72) / 144 * .16 - (j === 7 && i % 6 === 0 ? .3 : 0));
    yield;
    const mask = (cx, cy, sad, cracked) => { for (let j = -12; j <= 13; j++) for (let i = -10; i <= 10; i++) { const q = j < 0 ? hypot(i / 10, j / 12) : hypot(i / (10 - j * .28), j / 13); if (q > 1) continue; const eye = abs(abs(i) - 4) <= 2 && abs(j + 3 + (abs(i) < 4 ? (sad ? -1 : 0) : (sad ? 1 : -1))) <= 1, mouth = abs(i) < 6 && abs(j - (sad ? 4 + abs(i) * .7 : 8 - abs(i) * .7)) < 1.6; S.tone(cx + i, cy + j, eye || mouth ? P.dark : P.white, eye || mouth ? .1 : .94 - q * .22 - (i + 10) * .012); } if (cracked) { let X = cx + 2; for (let j = -12; j < 4; j++) { X += round((rnd(j + 40) - .5) * 2.6); S.px(X, cy + j, P.dark[2]); } } };
    mask(door - 13, y0 - 20, false, false); mask(door + 13, y0 - 17, true, true);
    // ---- the great door, and the three grooves of its lock ----
    for (let j = 0; j < 70; j++) for (let i = -23; i <= 23; i++) { const y = base - 70 + j, e = j < 23 ? hypot(i, j - 23) : abs(i); if (e > 23) continue; if (e > 18) { const a = Math.atan2(j - 23, i); S.tone(door + i, y, STONE, .86 - (floor((a + PI) * 4) % 2) * .14 - (j >= 23 && j % 9 === 0 ? .2 : 0)); } else S.tone(door + i, y, shade(P.wood, DUSK, .5), .52 - (i % 6 === 0 ? .26 : 0) - (abs(i) < 1 ? .3 : 0) + (i % 6 === 1 ? .1 : 0) + (noise(i * 30, y * 4) - .5) * .18); }
    for (const y of [base - 48, base - 16]) for (let i = -17; i <= 17; i++) { if (abs(i) < 2) continue; S.tone(door + i, y, P.stone, .5); S.tone(door + i, y + 1, P.stone, .3); if (abs(i) % 5 === 2) S.px(door + i, y, P.stone[5]); }
    ell(S, door, base - 32, 13, 13, P.gold, .72); for (let k = -1; k <= 1; k++) { S.rect(door + k * 8 - 1, base - 40, 4, 16, P.dark[0]); S.rect(door + k * 8 + 3, base - 40, 2, 16, P.gold[5]); }
    for (let j = 0; j < 7; j++) for (let i = -30; i <= 30; i++) S.tone(door + i, base - 4 + j, STONE, .74 - j * .06 - (i + 30) * .002 - (i % 15 === 0 ? .2 : 0));
    yield;
    // ---- what is left of the red curtains that hung on the front, torn ----
    const banner = (cx, len, s) => { for (let j = 0; j < len; j++) for (let i = -8; i <= 8; i++) { if (j > len - 14 && rnd(s + floor((i + 8) / 3)) * 14 > len - j) continue; if (hypot(i - 2, j - len * .5) < 3.2) continue; const f = sin(i * .85 + j * .06); S.tone(cx + i + round(sin(j / 9 + s) * 1.5), y0 + 10 + j, VELVET, .55 + f * .24 - j * .001); } beam(S, cx - 11, y0 + 9, cx + 11, y0 + 9, 3, GOLD, .7); };
    banner(x + 99, 58, 2); banner(x + W - 100, 38, 6);
    // ---- the empty sign over the door: its letters have dropped off ----
    for (let j = 0; j < 12; j++) for (let i = -34; i <= 34; i++) { const Y = y0 + 9 + j + round((i + 34) * .09); S.tone(door + i, Y, j < 2 || j > 9 || abs(i) > 32 ? GOLD : shade(P.dark, VELVET[2], .4), j < 2 || j > 9 || abs(i) > 32 ? .72 - (i + 34) * .003 : .42); }
    for (let k = 0; k < 8; k++) { const X = door - 28 + k * 8, Y = y0 + 15 + round((k * 8 + 6) * .09); S.rect(X, Y - 2, 2, 2, GOLD[1]); S.rect(X + 2, Y + 2, 2, 2, GOLD[1]); }
    beam(S, door - 36, y0 - 2, door - 30, y0 + 10, 2, P.stone, .4);
    yield;
    // ---- a root of a mangrove has come down through the roof and taken the right side ----
    const root = (pts, r0, r1) => { for (let s = 1; s < pts.length; s++) { const [ax, ay] = pts[s - 1], [bx, by] = pts[s], n = Math.ceil(hypot(bx - ax, by - ay)); for (let k = 0; k <= n; k++) { const T = (s - 1 + k / n) / (pts.length - 1), r = r0 + (r1 - r0) * T, X = ax + (bx - ax) * k / n, Y = ay + (by - ay) * k / n, steep = abs(by - ay) > abs(bx - ax); for (let t = -r; t <= r; t++) { const u = t / max(r, 1), px = round(X + (steep ? t : 0)), py = round(Y + (steep ? 0 : t)); S.tone(px, py, u < -.45 && noise(px * 7, py * 7) > .5 ? P.moss : P.root, .72 - u * .34 - (abs(u - .25) < .14 ? .18 : 0) + (noise(px * 5, py * 9) - .5) * .2); } } } };
    const R = x + W; root([[R - 66, y0 - 112], [R - 40, y0 - 82], [R - 30, y0 - 40], [R - 8, y0 - 18], [R + 2, y0 + 30], [R - 12, y0 + 70], [R + 4, base - 2]], 11, 6);
    root([[R - 30, y0 - 40], [R - 58, y0 - 18], [R - 54, y0 + 12], [R - 62, y0 + 30]], 5, 1.5); root([[R - 4, y0 + 40], [R + 14, y0 + 66], [R + 12, base + 1]], 5, 3);
    // vines hanging, and weeds at the foot of the wall
    for (let k = 0; k < 16; k++) { const X = round(x + (k < 9 ? 6 + rnd(k) * 70 : W - 90 + rnd(k) * 80)), from = y0 - 6 + round(rnd(k + 5) * 6), len = 10 + rnd(k + 9) * (k < 9 ? 44 : 30); for (let j = 0; j < len; j++) { const sx = X + round(sin(j / 5 + k) * 1.6); S.px(sx, from + j, P.moss[1]); if (j % 4 === 1) { S.rect(sx + 1, from + j, 2, 2, P.moss[3]); } if (j % 4 === 3) S.rect(sx - 2, from + j, 2, 2, P.moss[2]); } }
    for (let k = 0; k < 46; k++) { const X = round(x + rnd(k * 3 + 1) * W); if (abs(X - door) < 34) continue; const hh = 3 + round(rnd(k) * 7); for (let j = 0; j < hh; j++) { S.px(X + (j > hh / 2 ? (k & 1 ? 1 : -1) : 0), base - j, P.moss[j > hh - 3 ? 3 : 2]); S.px(X + 2, base - round(j * .6), P.moss[1]); } }
  } };
}
