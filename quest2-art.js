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
// What can be looked at or changes in the rooms beneath the theatre, drawn over their floors by quest2.js.
window.QUEST2ART = (() => {
  const { floor, round, sin, cos, min, max, PI } = Math, TS = 16;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,12,28,.3)', x - w, y - 2, w * 2, 4); R(g, 'rgba(20,12,28,.3)', x - w + 4, y - 4, w * 2 - 8, 8); };
  // an iron gate with brass knobs: across a passage (w tiles wide), or seen on edge in a side passage
  function gate(g, q) {
    const across = q.y0 === q.y1 && q.x1 > q.x0;
    if (across) { const x0 = q.x0 * TS, w = (q.x1 - q.x0 + 1) * TS, y = (q.y0 + 1) * TS; shadow(g, x0 + w / 2, y - 2, w / 2);
      for (let x = x0 + 2; x < x0 + w - 2; x += 8) { R(g, '#14101c', x, y - 40, 6, 40); R(g, '#6a6a86', x + 2, y - 38, 2, 36); R(g, '#c89a48', x, y - 44, 6, 6); R(g, '#f4cc64', x + 2, y - 44, 2, 2); }
      for (const h of [32, 10]) { R(g, '#14101c', x0, y - h - 2, w, 8); R(g, '#8a8aa6', x0, y - h, w, 2); } }
    else { const x = q.x0 * TS + 4, y0 = q.y0 * TS, y1 = (q.y1 + 1) * TS;
      for (let y = y0 + 2; y <= y1; y += 10) { R(g, '#14101c', x, y - 34, 6, 34); R(g, '#6a6a86', x + 2, y - 32, 2, 30); R(g, '#c89a48', x, y - 38, 6, 6); }
      R(g, '#14101c', x + 2, y0 - 30, 4, y1 - y0 + 4); R(g, '#8a8aa6', x + 2, y0 - 28, 2, y1 - y0); }
  }
  const glint = (g, x, y, now, k = 0) => { if (floor(now / 320 + k) % 4 === 0) { R(g, '#fff4c8', x, y - 2, 2, 6); R(g, '#fff4c8', x - 2, y, 6, 2); } };
  // a standing mirror, turned: o = 0 lying flat · 1 leaning like a slash · 2 upright · 3 leaning the other way
  const TURN = [1, 2, 3, 0]; // S.turns → the picture, so that the chalk on the wall reads: flat, upright, falling
  function mirror(g, x, y, o) {
    shadow(g, x, y, 16); R(g, '#2a1a1e', x - 4, y - 12, 8, 12); R(g, '#8a5a3a', x - 10, y - 4, 20, 4);
    const cy = y - 28, A = [PI * 0, -PI / 4, PI / 2, PI / 4][o];
    for (let d = -18; d <= 18; d += 2) { const X = round((x + cos(A) * d) / 2) * 2, Y = round((cy + sin(A) * d) / 2) * 2; R(g, '#2a1a1e', X - 5, Y - 5, 10, 10); }
    for (let d = -16; d <= 16; d += 2) { const X = round((x + cos(A) * d) / 2) * 2, Y = round((cy + sin(A) * d) / 2) * 2; R(g, '#c89a48', X - 3, Y - 3, 6, 6); }
    for (let d = -14; d <= 14; d += 2) { const X = round((x + cos(A) * d) / 2) * 2, Y = round((cy + sin(A) * d) / 2) * 2; R(g, d % 8 === 0 ? '#e8f4ff' : '#8ab0d8', X - 1, Y - 1, 3, 3); }
  }
  function beamLine(g, x0, x1, y, now) { for (let x = x0; x < x1; x += 2) { const a = .5 + .25 * sin(now / 120 + x / 9); R(g, `rgba(255,236,170,${a.toFixed(2)})`, x, y - 2, 2, 4); R(g, `rgba(255,210,120,${(a * .35).toFixed(2)})`, x, y - 6, 2, 12); } }
  function weight(g, x, y, notches, down, jam) {
    const lift = down ? 6 : 40, top = y - lift - 22;
    for (let h = y - 92; h < top; h += 6) { R(g, '#3a3a4a', x - 2, h, 4, 4); R(g, '#8a8a9a', x - 2, h, 2, 4); }
    shadow(g, x, y, down ? 18 : 12);
    R(g, '#14101c', x - 16, top, 32, 24); R(g, '#4a4a62', x - 14, top + 2, 28, 20); R(g, '#6a6a86', x - 14, top + 2, 28, 4); R(g, '#2e2e42', x - 14, top + 18, 28, 4); R(g, '#8a8aa6', x - 4, top - 4, 8, 4);
    for (let k = 0; k < notches; k++) R(g, '#e8d8a0', x - (notches - 1) * 4 + k * 8 - 1, top + 8, 3, 8);
    if (jam && !down) { R(g, '#5a3626', x + 10, top - 2, 10, 4); R(g, '#8a5a3a', x + 12, top - 4, 10, 4); }
  }
  // S = the quest's record · past(step) · got(id)
  function thing(g, id, x, y, now, S, step, past, got) {
    if (id === 'balcony') { if (!S.flags.BALCONY) glint(g, x, y - 34, now); return; }
    if (id === 'ladder' || id === 'climb' || id === 'up') { R(g, '#0c0812', x - 14, y - 62, 28, 6); for (const d of [-9, 7]) { R(g, '#2a1a1e', x + d - 1, y - 60, 5, 60); R(g, '#8a5a3a', x + d, y - 60, 3, 60); } for (let k = 6; k < 58; k += 9) { R(g, '#2a1a1e', x - 8, y - k - 1, 16, 4); R(g, '#b07a4a', x - 8, y - k, 16, 2); } return; }
    if (id === 'lift') { if (!S.flags.POSTER) { R(g, '#8a5a3a', x - 10, y - 34, 20, 26); R(g, '#efdcae', x - 8, y - 32, 16, 22); R(g, '#a8324a', x - 4, y - 28, 8, 8); R(g, '#3a2430', x - 6, y - 16, 12, 2); } R(g, '#14101c', x + 14, y - 8, 30, 10); R(g, '#8a5a3a', x + 16, y - 10, 26, 8); R(g, '#c89a48', x + 20, y - 40, 2, 32); R(g, '#c89a48', x + 34, y - 26, 2, 18); return; }
    if (id === 'oddmirror') { mirror(g, x, y, 3); if (!S.flags.ROOM_MIRROR) glint(g, x + 8, y - 36, now, 1); return; }
    if (id === 'slate') { if (past('operators') && !S.flags.SLATE) { R(g, '#14101c', x - 9, y - 10, 18, 12); R(g, '#4a5a6a', x - 7, y - 8, 14, 8); R(g, '#d8e4f0', x - 5, y - 6, 8, 2); R(g, '#d8e4f0', x - 5, y - 3, 5, 2); glint(g, x + 6, y - 14, now); } return; }
    if (id === 'sketch') { R(g, '#14101c', x - 24, y - 44, 48, 24); R(g, '#2a3a3a', x - 22, y - 42, 44, 20); R(g, '#e8e8d8', x - 18, y - 33, 10, 2); R(g, '#e8e8d8', x - 1, y - 38, 2, 12); for (let k = 0; k < 6; k++) R(g, '#e8e8d8', x + 8 + k * 2, y - 37 + k * 2, 2, 2); return; }
    if (id === 'm0' || id === 'm1' || id === 'm2') {
      const i = +id[1], want = QUEST2_DATA.PUZZLES.mirrors.turns, done = past('gallery'), ok = (k) => done || S.turns[k] === want[k];
      if (step === 'gallery' || done) { if (i === 0 && ok(0)) beamLine(g, x - 72, x - 4, y - 28, now); if (i > 0 && [...Array(i + 1).keys()].every(ok)) beamLine(g, x - 52, x - 4, y - 28, now); }
      mirror(g, x, y, TURN[done ? want[i] : S.turns[i]]); return; }
    if (id === 'jam' || id === 'one' || id === 'two' || id === 'three') { const order = QUEST2_DATA.PUZZLES.weights.order, i = order.indexOf(id), down = past('weights') || (step === 'weights' && S.k > i); weight(g, x, y, i, down, id === 'jam'); return; }
    if (id === 'costume' || id === 'dressing') { shadow(g, x, y, 24); R(g, '#2a1a1e', x - 24, y - 46, 4, 46); R(g, '#2a1a1e', x + 20, y - 46, 4, 46); R(g, '#8a5a3a', x - 24, y - 48, 48, 4); for (const [d, c, h] of [[-16, '#6a3a9a', 30], [-4, '#a8324a', 34], [8, '#2a7a6a', 26]]) { R(g, '#14101c', x + d - 1, y - 44, 11, h + 2); R(g, c, x + d, y - 43, 9, h); R(g, 'rgba(255,255,255,.18)', x + d + 2, y - 40, 2, h - 8); } return; }
    if (id === 'coat') { shadow(g, x, y, 14); R(g, '#8a5a3a', x - 2, y - 46, 4, 46); R(g, '#14101c', x - 13, y - 42, 26, 36); R(g, '#eeeaf2', x - 11, y - 40, 22, 32); R(g, '#6a3a9a', x - 2, y - 40, 4, 32); R(g, '#c8c0d8', x - 11, y - 12, 22, 4); R(g, '#8fc4ee', x + 6, y - 52, 4, 10); R(g, '#e4f4ff', x + 8, y - 50, 2, 6); if (!S.flags.COAT) glint(g, x + 8, y - 30, now); return; }
    if (id === 'chair') { shadow(g, x, y, 12); R(g, '#2a1a1e', x - 12, y - 14, 24, 6); R(g, '#8a5a3a', x - 10, y - 14, 20, 4); R(g, '#5a3626', x - 10, y - 8, 4, 8); R(g, '#5a3626', x + 6, y - 8, 4, 8); R(g, '#5a3626', x - 10, y - 34, 4, 20); R(g, '#8a5a3a', x - 8, y - 30, 8, 4); R(g, '#8a5a3a', x + 8, y - 4, 16, 4); R(g, '#f8f4ea', x - 6, y - 34, 2, 2); return; }
    if (id === 'snail') { shadow(g, x, y, 12); R(g, '#2a1a1e', x - 10, y - 10, 20, 8); R(g, '#d8b890', x - 8, y - 9, 16, 6); R(g, '#2a1a1e', x - 2, y - 22, 14, 14); R(g, '#7a7a8a', x, y - 20, 10, 10); R(g, '#2a1a1e', x - 9, y - 18, 2, 8); R(g, '#f8f4ea', x - 10, y - 20, 4, 4); return; }
    if (id === 'stairs') { R(g, '#0c0812', x - 22, y - 18, 44, 26); for (let k = 0; k < 4; k++) { R(g, '#5a3626', x - 20 + k * 2, y - 16 + k * 6, 40 - k * 4, 4); R(g, '#b07a4a', x - 20 + k * 2, y - 16 + k * 6, 40 - k * 4, 2); } if (!past('weights')) { R(g, '#14101c', x - 24, y - 20, 48, 30); R(g, '#6a4a3a', x - 22, y - 18, 44, 26); for (let k = 0; k < 4; k++) R(g, '#4a3028', x - 22, y - 12 + k * 6, 44, 2); R(g, '#c89a48', x - 4, y - 8, 8, 8); } return; }
    if (id === 'drop') { R(g, '#14101c', x - 20, y - 2, 40, 6); for (const d of [-20, -12, 12, 18]) { R(g, '#8a5a3a', x + d, y - 16, 4, 16); R(g, '#c89a48', x + d, y - 18, 4, 3); } const b = floor(now / 300) % 2 * 2; R(g, '#f4cc64', x - 2, y - 14 + b, 4, 6); R(g, '#f4cc64', x - 6, y - 8 + b, 12, 2); R(g, '#f4cc64', x - 4, y - 6 + b, 8, 2); R(g, '#f4cc64', x - 2, y - 4 + b, 4, 2); return; }
    if (id === 'lever') { const down = S.flags.SHORTCUT_GATE; shadow(g, x, y, 12); R(g, '#14101c', x - 10, y - 12, 20, 12); R(g, '#4a4a62', x - 8, y - 10, 16, 8); for (let k = 0; k < 10; k++) { const X = x + (down ? k : -k), Y = y - 12 - k * 2; R(g, '#8a8aa6', X - 2, Y, 4, 3); } R(g, '#c84a3a', x + (down ? 8 : -14), y - 36, 7, 7); return; }
    if (id === 'pin') { const done = past('bell') || (step === 'bell' && S.k > 0); R(g, '#14101c', x - 26, y - 14, 52, 8); R(g, '#8a8aa6', x - 24, y - 12, 48, 4); R(g, '#c89a48', x - 4 + (done ? 14 : -14), y - 24, 8, 16); R(g, '#f4cc64', x - 4 + (done ? 14 : -14), y - 24, 8, 4); return; }
    if (id === 'counterweight') { const down = past('bell') || (step === 'bell' && S.k > 1); weight(g, x, y, 0, down, false); return; }
    if (id === 'striker') { const done = past('bell'); // the striker, and the great bell beside it
      const bx = x - 24, by = y - 62, s = done ? round(sin(now / 160) * 2) : 0; for (const d of [-26, 24]) { R(g, '#2a1a1e', bx + d, by - 18, 6, 80); R(g, '#8a5a3a', bx + d + 2, by - 18, 2, 80); } R(g, '#5a3626', bx - 26, by - 22, 56, 6);
      for (const [w, dy, h] of [[16, -14, 8], [24, -6, 12], [30, 6, 14], [40, 20, 6]]) { R(g, '#4a2a18', bx - w / 2 + s - 1, by + dy, w + 2, h); R(g, '#c89a48', bx - w / 2 + s, by + dy, w, h - 1); R(g, '#f4cc64', bx - w / 2 + 3 + s, by + dy, 4, h - 1); } R(g, '#2a1a1e', bx - 3 + s * 2, by + 26, 6, 8);
      shadow(g, x + 8, y, 8); R(g, '#8a5a3a', x + 6, y - 30, 4, 30); R(g, '#14101c', x - 2, y - 40, 20, 14); R(g, '#6a6a86', x, y - 38, 16, 10); return; }
    if (id === 'bellsign') { R(g, '#14101c', x - 16, y - 30, 32, 18); R(g, '#8a5a3a', x - 14, y - 28, 28, 14); R(g, '#efdcae', x - 10, y - 24, 2, 8); R(g, '#efdcae', x - 2, y - 22, 6, 6); R(g, '#efdcae', x + 8, y - 25, 6, 3); R(g, '#efdcae', x + 10, y - 22, 2, 6); return; }
    if (id === 'rdoor') { R(g, '#2a1a1e', x - 26, y - 46, 52, 6); R(g, '#c89a48', x - 24, y - 44, 48, 2); for (const d of [-26, 20]) { R(g, '#2a1a1e', x + d, y - 46, 6, 46); R(g, '#8a5a3a', x + d + 2, y - 44, 2, 44); } return; }
    if (id === 'recorder') { shadow(g, x, y, 16); R(g, '#5a3626', x - 14, y - 14, 28, 14); R(g, '#8a5a3a', x - 14, y - 16, 28, 4); R(g, '#2a1a1e', x - 12, y - 28, 24, 12); R(g, '#d8b890', x - 10, y - 26, 14, 8); R(g, '#2a1a1e', x - 1, y - 38, 14, 18); R(g, '#8a5aa8', x + 1, y - 36, 10, 14); R(g, '#f8f4ea', x - 11, y - 34, 4, 4); R(g, '#2a1a1e', x - 9, y - 32, 2, 2); if (step === 'rehearsal') glint(g, x + 8, y - 40, now); return; }
    if (id === 'measure') { if (past('after') && !past('plate')) { R(g, '#14101c', x - 14, y - 10, 28, 16); R(g, '#8a8aa6', x - 12, y - 8, 24, 12); R(g, '#d8d8e8', x - 12, y - 8, 24, 2); for (const d of [-7, -1, 5]) R(g, '#2e2e42', x + d, y - 4, 3, 7); glint(g, x + 10, y - 12, now); } return; }
  }
  return { gate, thing };
})();
