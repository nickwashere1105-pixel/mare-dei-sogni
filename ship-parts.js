// Mare dei Sogni: the parts of the ship that change her shape: the frame of the hull, the great figureheads, the sterns, what stands on deck and what runs along her sides.
// Every part has its own slot in the record (look.frame, look.head, look.stern, look.house, look.sides), so any one goes with any other. ship-side.js paints her and asks here for these.
'use strict';
window.SHIPPARTS = (() => {
  const A = SABAODYART, X = SABPARTS, { P } = A, { ell } = X, V = SHIPSIDE, q = () => SHIPF.pal(), wood = (k) => SHIPF.woodOf(k), paint = (k) => SHIPF.clothOf(k), tone = (h) => SHIPF.tone(h);
  const { floor, ceil, round, sin, cos, abs, hypot, min, max, PI, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), WL = V.WL, DARK = [30, 20, 40];
  // smooth curve through points [x, y]
  const curve = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; if (x <= c) { const p = pts[i - 1] || pts[i], n = pts[i + 2] || pts[i + 1], t = (x - a) / (c - a), m1 = (d - p[1]) / (c - p[0] || 1) * (c - a), m2 = (n[1] - b) / (n[0] - a || 1) * (c - a), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * d + (t3 - t2) * m2; } } return pts[pts.length - 1][1]; };
  // a thick line with round ends, through [x, y, radius]
  function thick(S, pts, R, v = .75) { for (let i = 0; i < pts.length - 1; i++) { const [a, b, r] = pts[i], [c, d, r2] = pts[i + 1], n = ceil(hypot(c - a, d - b)); for (let t = 0; t <= n; t++) { const u = t / n; ell(S, a + (c - a) * u, b + (d - b) * u, r + (r2 - r) * u, r + (r2 - r) * u, R, v); } } }

  // ================= frames: the line of the deck, the stem and the stern. The caravel is the one of ship-side.js =================
  const frame = (top, stem, stern) => ({ top: curve(top), xl: curve(stem), xr: curve(stern) });
  const FRAMES = {
    galleon: frame([[44, 196], [100, 214], [170, 238], [260, 244], [330, 236], [352, 202], [404, 196], [420, 166], [470, 150]], [[190, 46], [230, 54], [280, 68], [310, 84]], [[150, 472], [220, 460], [270, 466], [310, 444]]),
    longship: frame([[46, 172], [64, 208], [100, 238], [170, 252], [300, 254], [370, 246], [420, 224], [450, 196], [466, 156]], [[150, 40], [200, 52], [250, 68], [290, 94], [310, 120]], [[150, 472], [210, 470], [260, 454], [310, 404]]),
    raider: frame([[28, 224], [90, 240], [180, 252], [300, 252], [372, 236], [430, 218], [480, 192]], [[220, 22], [250, 60], [290, 100], [310, 132]], [[150, 484], [230, 468], [270, 470], [310, 448]]),
    tub: frame([[56, 210], [110, 220], [200, 228], [300, 228], [370, 218], [450, 196]], [[190, 66], [225, 46], [265, 44], [295, 58], [310, 82]], [[190, 450], [230, 474], [270, 476], [295, 462], [310, 436]]),
  };

  // ================= great figureheads. o(u, v, r): a point of the drawing, brought where the head stands and at its size =================
  const HEADS = {
    serpents(S, o, H, H2) {
      const mane = tone('#4a2458'), far = tone('#386e46');
      const one = (dx, dy, R) => { const T = (pts, C, v) => thick(S, pts.map(([x, y, r]) => o(x + dx, y + dy, r)), C, v), pts = [[128, 300, 20], [96, 270, 18], [88, 226, 15], [104, 188, 13], [102, 150, 12], [86, 128, 12]];
        T([[110, 138, 14], [120, 168, 12], [114, 196, 8]], mane, .6); for (let i = 0; i < 14; i++) { const a = i * .42 - 2.2; T([[94, 128, 5], [94 + cos(a) * 30, 128 + sin(a) * 26, .8]], mane, .55); }
        T(pts, R, .68); T(pts.map(([x, y, r]) => [x - r * .55, y, r * .42]), H2, .8); for (const [a, y] of [[76, 262], [86, 200]]) T([[a, y, 4], [a + 34, y + 4, 4]], P.gold, .85);
        T([[92, 126, 16], [62, 122, 12], [40, 124, 7]], R, .76); T([[88, 142, 7], [50, 144, 4]], R, .55); T([[78, 135, 3], [44, 135, 2]], tone('#701828'), .4);
        for (let i = 0; i < 4; i++) T([[48 + i * 10, 129, 2.4], [49 + i * 10, 137, .6]], q().bone, .95);
        T([[82, 117, 5]].concat([[82, 117, 5]]), P.gold, .95); T([[82, 114, 1.4], [82, 120, 1.4]], q().dark, .1); T([[88, 108, 4], [112, 90, 2.5], [128, 90, .8]], q().bone, .85); T([[70, 112, 3], [94, 108, 4]], R, .9); };
      one(30, -18, far); one(-6, 10, H);
    },
    skull(S, o, H, H2) {
      const T = (pts, C, v) => thick(S, pts.map(([x, y, r]) => o(x, y, r)), C, v), hole = (x, y, rx, ry) => { const [cx, cy] = o(x, y, 1), [, , k] = o(0, 0, 1); for (let j = -ceil(ry * k); j <= ry * k; j++) for (let i = -ceil(rx * k); i <= rx * k; i++) if (hypot(i / (rx * k), j / (ry * k)) <= 1) S.px(round(cx + i), round(cy + j), j < -ry * k * .5 ? [20, 10, 20] : [44, 26, 34]); };
      T([[170, 270, 30], [130, 296, 16], [60, 298, 12], [28, 292, 7]], H, .6);
      for (let x = 40; x < 156; x += 4) T([[x, 258, 4], [x, 288 - max(0, 60 - x) * .3, 4]], tone('#32162a'), .3);
      T([[150, 226, 40], [116, 218, 36], [80, 230, 24], [46, 238, 17], [26, 244, 9]], H, .78); T([[158, 232, 34], [166, 268, 22]], H, .66);
      for (let x = 30; x < 150; x += 13) { const y = 244 + (x - 26) * .1; T([[x, y + 8, 6], [x + 3, y + 28, .8]], H2, .98); }
      for (let x = 44; x < 140; x += 13) T([[x, 290, 5], [x + 1, 270, .8]], H2, .86);
      hole(112, 212, 13, 16); hole(146, 216, 11, 14); hole(48, 232, 5, 4);
      T([[96, 190, 6], [136, 184, 8], [166, 194, 6]], H, .92); for (let i = 0; i < 4; i++) T([[128 + i * 16, 192 + i * 5, 5], [146 + i * 19, 166 + i * 8, .8]], H2, .8);
    },
    longneck(S, o, H, H2) {
      const T = (pts, C, v) => thick(S, pts.map(([x, y, r]) => o(x, y, r)), C, v), spikes = tone('#7a4ea0'), pts = [[112, 306, 24], [82, 262, 19], [66, 200, 14], [60, 130, 11], [68, 76, 10], [70, 56, 11]];
      for (let i = 0; i < 6; i++) T([[74 + i * 2, 50 + i * 24, 4], [96 + i * 5, 40 + i * 26, .8]], spikes, .75);
      T(pts, H, .72); T(pts.map(([x, y, r]) => [x - r * .5, y, r * .4]), H2, .85);
      for (let y = 90; y < 270; y += 18) { const x = 64 + max(0, y - 180) * .4; T([[x, y, 2], [x + 9, y + 1, 2]], H, .2); }
      T([[72, 52, 19], [48, 58, 14], [30, 66, 10]], H, .8); T([[70, 70, 7], [36, 78, 4]], H, .55); T([[62, 44, 6], [62, 44, 6]], q().bone, .95); T([[60, 43, 2.4], [60, 46, 2.4]], q().dark, .1); T([[30, 62, 2], [30, 62, 2]], q().dark, .2);
    },
  };
  // where each one stands on the side view, and the point of it that goes on the bow of the deck when seen from above
  const AT = { serpents: [110, 250], skull: [110, 250], longneck: [96, 230] };
  // k = 1: on the side view, at its full size. Otherwise a small one with (x, y) where it meets the bow, as the other figureheads
  function head(S, x, y, L, k, H, H2, full) {
    const f = HEADS[L.head]; if (!f) return false; const [ax, ay] = AT[L.head], s = full ? 1 : .3 * k;
    f(S, full ? (u, v, r) => [u, v, r] : (u, v, r) => [x + (u - ax) * s, y - 6 * k + (v - ay) * s, max(.7, (r === undefined ? 1 : r) * s)], H, H2); return true;
  }

  // ================= sterns =================
  function stern(S, d, top) {
    const L = d.look, T = V.trimOf(L), body = L.paint === 'none' ? wood(L.wood) : paint(L.paint), y = round(top(444));
    if (L.stern === 'curl') { const dy = y - 196; thick(S, [[444, 214 + dy, 13], [470, 184 + dy, 11], [486, 146 + dy, 8], [482, 114 + dy, 6], [462, 104 + dy, 5], [454, 118 + dy, 3.5], [466, 128 + dy, 2.5]], body, .7); thick(S, [[448, 210 + dy, 3], [478, 168 + dy, 2.5], [488, 128 + dy, 2]], T, .85); return true; }
    if (L.stern === 'tail') { const dy = y - 196; thick(S, [[430, 224 + dy, 22], [468, 196 + dy, 16], [490, 154 + dy, 12], [482, 118 + dy, 8], [458, 110 + dy, 5]], body, .66); for (const [a, b, i, j] of [[482, 206, 22, 4], [500, 164, 14, -8], [496, 118, 6, -22], [468, 104, -10, -20]]) thick(S, [[a - 6, b + dy, 6], [a + i * .7, b + dy + j, 1]], q().bone, .88); return true; }
    if (L.stern === 'castle') { const box = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let v = y0; v <= y1; v++) S.tone(x, v, body, .72 - (x - x0) / (x1 - x0) * .25 - ((x - x0) % 14 < 2 ? .2 : 0)); for (let x = x0 - 6; x <= x1 + 6; x++) for (let j = 0; j < 7; j++) S.tone(x, y0 - 6 + j, T, .92 - j * .1); const c = (SHIP.LIGHTS[L.glow] || SHIP.LIGHTS.amber)[1].split(',').map(Number); for (let x = x0 + 9; x < x1 - 7; x += 17) { S.rect(x - 1, y0 + 8, 9, 13, T[1]); S.rect(x, y0 + 9, 7, 11, c); S.rect(x + 3, y0 + 9, 1, 11, T[1]); } };
      const dy = y - 196; box(384, 474, 166 + dy, 212 + dy); box(402, 468, 130 + dy, 162 + dy); for (let j = 0; j < 26; j++) for (let x = 396 + j; x <= 474 - j; x++) S.tone(x, 122 + dy - j, tone('#8a2a3a'), .9 - (x - 396) / 200 - (j % 6 === 0 ? .2 : 0)); ell(S, 435, 94 + dy, 5, 5, P.gold, .9); return true; }
    return false;
  }

  // ================= what stands on deck, behind the sails =================
  function house(S, d, top) {
    const L = d.look, kind = L.house; if (kind === 'none' || !kind) return; const T = V.trimOf(L), foot = round(top(300)) + 6, c = (SHIP.LIGHTS[L.glow] || SHIP.LIGHTS.amber)[1].split(',').map(Number);
    const windows = (x0, x1, y, h, step) => { for (let x = x0; x < x1; x += step) { S.rect(x - 1, y - 1, 8, h + 2, T[1]); S.rect(x, y, 6, h, c); } };
    if (kind === 'palace') { const red = paint(L.band), floor1 = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) S.tone(x, y, red, .68 - (x - x0) / (x1 - x0) * .22 + ((x - x0) % 16 < 3 ? .18 : 0)); windows(x0 + 8, x1 - 8, y0 + 8, 11, 16); for (let x = x0 - 10; x <= x1 + 10; x++) { const e = max(0, x0 - x, x - x1); for (let j = 0; j < 10; j++) if (j >= e * .7) S.tone(x, y0 - 10 + j, tone('#8a2a3a'), .9 - j * .06 - (x % 8 < 2 ? .2 : 0)); S.tone(x, y0 - 11, P.gold, .9); } }; floor1(216, 394, foot - 40, foot + 8); floor1(246, 362, foot - 76, foot - 51); }
    if (kind === 'tower') { const R = tone('#c4ccd8'), iron = q().iron, box = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) S.tone(x, y, R, .9 - (x - x0) / (x1 - x0) * .45 - ((y - y0) % 12 === 0 ? .2 : 0)); for (let x = x0 - 4; x <= x1 + 4; x++) for (let j = 0; j < 5; j++) S.tone(x, y0 - 4 + j, iron, .9 - j * .12); windows(x0 + 6, x1 - 6, y0 + 7, 7, 12); }; thick(S, [[324, foot - 74, 6], [372, foot - 86, 4.5]], iron, .7); thick(S, [[304, foot - 42, 7], [250, foot - 52, 5]], iron, .7); box(298, 364, foot - 48, foot + 8); box(308, 354, foot - 84, foot - 53); box(318, 344, foot - 116, foot - 89); }
    if (kind === 'cabin') { const R = wood(L.mast); for (let x = 296; x <= 372; x++) for (let y = foot - 34; y <= foot + 8; y++) S.tone(x, y, R, .66 - (x - 296) / 300 - ((x - 296) % 9 === 0 ? .18 : 0)); windows(308, 362, foot - 24, 10, 20); for (let j = 0; j < 22; j++) for (let x = 286 + j * 1.6; x <= 382 - j * 1.6; x++) S.tone(round(x), foot - 34 - j, paint(L.sail2), .88 - (x - 286) / 260 - (j % 6 === 0 ? .2 : 0)); }
  }

  // ================= along her sides =================
  function sides(S, d, top, xl, xr) {
    const L = d.look;
    if (L.sides === 'ribs') for (let i = 0; i < 8; i++) { const x = 138 + i * 40, h = round(top(x)) - 8; thick(S, [[x - 16, WL + 2, 8], [x + 1, WL - 20, 7.5], [x + 7, (WL + h) / 2, 6], [x + 3, h, 1]], tone('#e8c870'), .76); }
    if (L.sides === 'wheel') { const cx = 392, cy = WL - 22, r = 34, band = paint(L.band); for (let a = 0; a < 10; a++) { const t = a * PI / 5; thick(S, [[cx, cy, 2.5], [cx + cos(t) * r, cy + sin(t) * r, 2.5]], band, .7); thick(S, [[cx + cos(t) * r - sin(t) * 5, cy + sin(t) * r + cos(t) * 5, 2], [cx + cos(t) * r + sin(t) * 5, cy + sin(t) * r - cos(t) * 5, 2]], wood('oak'), .8); } for (let t = 0; t < 200; t++) S.rect(round(cx + cos(t * .0316) * 24), round(cy + sin(t * .0316) * 24), 3, 3, q().dark[3]); ell(S, cx, cy, 9, 9, P.gold, .85); }
  }
  return { FRAMES, HEADS, curve, thick, head, stern, house, sides };
})();
