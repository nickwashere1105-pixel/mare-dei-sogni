// Mare dei Sogni: other builds for the crew's ship, each with a shape of its own. ship-side.js paints the classic one; when the record says look.build is one of these, it asks here for the layers instead.
// Same sheet (520 x 344), same waterline, same choices of paint, stripe, sails, emblem, flag and mast wood. A build is a list of small paintings, one for each step, so that she can be painted while somebody plays.
'use strict';
window.SHIPBUILDS = (() => {
  const A = SABAODYART, X = SABPARTS, { Sheet, P, rnd } = A, { beam, ell } = X, V = SHIPSIDE, q = () => SHIPF.pal(), wood = (k) => SHIPF.woodOf(k), paint = (k) => SHIPF.clothOf(k), tone = (h) => SHIPF.tone(h);
  const { floor, ceil, round, sin, cos, abs, hypot, min, max, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), W = 520, H = 344, WL = V.WL, LINE = [30, 20, 40];
  // smooth curve through points [x,y], sorted by x
  const curve = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; if (x <= c) { const p = pts[i - 1] || pts[i], n = pts[i + 2] || pts[i + 1], t = (x - a) / (c - a), m1 = (d - p[1]) / (c - p[0]) * (c - a), m2 = (n[1] - b) / (n[0] - a) * (c - a), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * d + (t3 - t2) * m2; } } return pts[pts.length - 1][1]; };
  const layer = (g, f, line = LINE) => g.push(() => { const S = new Sheet(W, H); f(S); if (line) S.line(line); return S.canvas(); });

  // ---- hull: everything between the deck line top(x) and the keel, from the stem (left) to the stern (right)
  function hull(S, o) {
    const { top, stem, stern, body, under, band, trim, wales = [14, 40], y0 = 120 } = o;
    for (let y = y0; y <= WL + 4; y++) { const a = round(stem(y)), b = round(stern(y)); for (let x = a; x <= b; x++) { const t = round(top(x)), k = y - t; if (k < 0) continue;
      const u = (x - a) / max(1, b - a), depth = clamp((y - 210) / 100, 0, 1), round_ = clamp((x - a) / 46, 0, 1) * clamp((b - x) / 30, 0, 1);
      let v = .86 - depth * .46 - (1 - round_) * .2 - u * .1, R = body; const seam = k % 9 === 0, joint = (x + floor(k / 9) * 29) % 46 === 0;
      v += seam ? -.2 : k % 9 === 1 ? .08 : 0; v += joint ? -.16 : 0; v += (rnd(floor(k / 9) * 13 + floor((x + floor(k / 9) * 29) / 46) * 7) - .5) * .12;
      if (k > 56 && under) R = under;
      for (const w of wales) { if (k >= w && k < w + 8) { R = band; v = .84 - (k - w) * .07 - depth * .25 - (1 - round_) * .15; } if (k === w + 8 || k === w + 9) v -= .26; }
      if (k < 7) { R = trim; v = .95 - k * .11 - (1 - round_) * .1; }
      if (y > WL - 8) { R = tone('#2f5a66'); v = .6 - (y - WL + 8) * .03; }
      S.tone(x, y, R, v); } }
  }
  function rail(S, top, x0, x1, R, h = 14) { for (let x = x0; x <= x1; x++) { const t = round(top(x)); S.tone(x, t - h, R, .95); S.tone(x, t - h + 1, R, .75); S.tone(x, t - h + 2, R, .45); if ((x - x0) % 10 < 4) for (let j = 3; j < h; j++) S.tone(x, t - h + j, R, .8 - ((x - x0) % 10) * .14); } }
  function port(S, cx, cy, trim, gun, lid) { for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const e = max(abs(i), abs(j)); S.tone(cx + i, cy + j, e > 6 ? trim : q().dark, e > 6 ? .9 - (i + j) * .025 : .1); } for (let i = -8; i <= 8; i++) for (let j = 0; j < 6; j++) S.tone(cx + i, cy - 15 + j, lid, .85 - j * .09); ell(S, cx - 2, cy + 1, 6, 6, gun, 0, (a, b, e) => (e > .6 ? .8 - (a + b) * .05 : .05)); }
  function window_(S, cx, cy, w, h, trim, L) { const c = (SHIP.LIGHTS[L.glow]||SHIP.LIGHTS.amber)[1].split(",").map(Number); for (let j = -h - w - 2; j <= h + 2; j++) for (let i = -w - 2; i <= w + 2; i++) { const inn = (a, b) => (b < -h + w ? hypot(a, b + h - w) <= w : abs(a) <= w && b <= h); if (inn(i, j)) S.px(cx + i, cy + j, i === 0 || j === 0 ? trim[1] : [min(255, c[0] + (j < 0 ? 0 : -20)), c[1] + (j < 0 ? 25 : -25), c[2] + (j < 0 ? 30 : -30)]); else if (inn(i - 2, j) || inn(i + 2, j) || inn(i, j - 2) || inn(i, j + 2)) S.tone(cx + i, cy + j, trim, .9 - (i + j) * .02); } }
  function thick(S, pts, R, v = .75) { for (let i = 0; i < pts.length - 1; i++) { const [a, b, r] = pts[i], [c, d, r2] = pts[i + 1], n = ceil(hypot(c - a, d - b)); for (let t = 0; t <= n; t++) { const u = t / n; ell(S, a + (c - a) * u, b + (d - b) * u, r + (r2 - r) * u, r + (r2 - r) * u, R, v); } } }

  const mast = (g, x, y0, y1, r, L) => layer(g, (S) => { for (let y = y0; y <= y1; y++) { const w = r * (.55 + .45 * (y - y0) / (y1 - y0)); for (let i = -w; i <= w; i++) S.tone(round(x + i), y, wood(L.mast), .75 - i / w * .28); } });
  const ropes = (g, list, L) => layer(g, (S) => { const R = V.ropeOf(L); for (const [a, b, c, d] of list) beam(S, a, b, c, d, 2, R, .35); }, null);
  const flag = (g, x, y, L, w, h) => layer(g, (S) => V.flag(S, x, y, w, h, L, 1.4));
  // ribbed sail hanging from a slanted yard, billowing: corners [tl,tr,br,bl], b = belly toward the bow
  function quad(S, c, L, { belly = 20, emblem = 0, ribs = 9, col } = {}) {
    const R1 = paint(col || L.sail), [tl, tr, br, bl] = c, mark = new Set(), my = (tl[1] + tr[1] + br[1] + bl[1]) / 4, mx = (tl[0] + tr[0] + br[0] + bl[0]) / 4;
    if (emblem) V.sign((a, b) => mark.add(round(a) + ',' + round(b)), round(mx - belly), round(my), emblem, L);
    for (let i = 0; i <= 420; i++) { const t = i / 420, bul = sin(t * PI * .88) * belly, lx = tl[0] + (bl[0] - tl[0]) * t - bul, ly = tl[1] + (bl[1] - tl[1]) * t, rx = tr[0] + (br[0] - tr[0]) * t - bul * .6, ry = tr[1] + (br[1] - tr[1]) * t;
      const n = ceil(hypot(rx - lx, ry - ly)); for (let j = 0; j <= n; j++) { const u = j / n, x = round(lx + (rx - lx) * u), y = round(ly + (ry - ly) * u + sin(u * PI) * t * 14); const w = u * 2 - 1;
        let v = .72 - w * .22 - .18 * w * w + .2 * sin(t * PI) * (1 - abs(w + .3)) - (t < .08 ? .25 : 0) - max(0, t - .72) * .5; if ((t * ribs) % 1 < .1) v -= .22; S.tone(x, y, mark.has(x + ',' + y) ? paint(L.ink) : R1, v); } } }
  const yard = (S, a, b, L, r = 4) => thick(S, [[a[0], a[1], r], [b[0], b[1], r]], wood(L.mast), .75);
  function shrouds(g, x, y0, y1) { layer(g, (S) => { const R = q().dark; for (const s of [-1, 1]) { beam(S, x, y0, x + s * 30, y1, 2, R, .5); beam(S, x, y0, x + s * 18, y1, 2, R, .5); for (let k = 1; k < 12; k++) { const t = k / 12, y = y0 + (y1 - y0) * t; beam(S, x + s * 18 * t, y, x + s * 30 * t, y, 1, R, .5); } } }, null); }

  // ================= 1: the serpent ship: a long low hull, two necks, a palace on deck =================
  function serpent(g, d) {
    const L = d.look, body = L.paint === 'none' ? wood(L.wood) : paint(L.paint), band = paint(L.band), gold = P.gold, scale = tone('#4f9a58'), belly = tone('#e8d890'), mane = tone('#4a2458');
    const top = curve([[96, 236], [150, 252], [240, 260], [350, 254], [420, 232], [470, 202], [506, 156]]);
    const stem = curve([[200, 92], [250, 96], [290, 116], [320, 146]]), stern = curve([[150, 512], [200, 502], [250, 484], [290, 456], [320, 426]]);
    mast(g, 244, 14, 250, 8, L); mast(g, 388, 36, 240, 7, L); shrouds(g, 388, 110, 232);
    layer(g, (S) => { quad(S, [[292, 52], [446, 34], [470, 124], [300, 150]], L, { belly: 22 }); yard(S, [284, 54], [456, 32], L); });
    layer(g, (S) => { quad(S, [[196, 30], [304, 22], [312, 70], [200, 80]], L, { belly: 14, ribs: 4 }); yard(S, [190, 32], [312, 21], L); });
    layer(g, (S) => { quad(S, [[152, 90], [340, 74], [354, 178], [166, 192]], L, { belly: 36, emblem: 34, ribs: 10 }); yard(S, [142, 92], [352, 71], L, 5); });
    flag(g, 388, 22, L, 32, 14);
    // the palace
    layer(g, (S) => { const red = paint(L.sail), house = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) S.tone(x, y, red, .66 - (x - x0) / (x1 - x0) * .2 - ((x - x0) % 16 < 3 ? -.18 : 0)); for (let x = x0 + 9; x < x1 - 6; x += 16) window_(S, x, round((y0 + y1) / 2) + 3, 4, 5, gold, L); for (let x = x0 - 10; x <= x1 + 10; x++) for (let j = 0; j < 10; j++) { const e = max(0, x0 - x, x - x1); if (j >= e * .7) S.tone(x, y0 - 10 + j + ((j > 6 && (x % 8) < 3) ? 1 : 0), tone('#8a2a3a'), .9 - j * .06 - (x % 8 < 2 ? .2 : 0)); } for (let x = x0 - 10; x <= x1 + 10; x++) S.tone(x, y0 - 11, gold, .9); }; house(214, 394, 226, 262); house(246, 362, 190, 214); });
    layer(g, (S) => { hull(S, { top, stem, stern, body, under: body, band, trim: gold, wales: [12, 34], y0: 140 });
      for (let x = 160; x <= 420; x += 24) { const y = round(top(x)) + 24; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const e = hypot(i, j); if (e < 5) S.tone(x + i, y + j, e > 2.6 ? gold : q().dark, e > 2.6 ? .9 - (i + j) * .04 : .1); } }
      // curled tail at the stern
      thick(S, [[488, 182, 12], [508, 146, 9], [506, 114, 7], [486, 104, 5], [476, 118, 4], [486, 128, 3]], body, .7); thick(S, [[490, 180, 3], [510, 144, 2.5], [508, 112, 2]], gold, .85); });
    // paddle wheel
    layer(g, (S) => { const cx = 412, cy = 284, r = 30; for (let a = 0; a < 10; a++) { const t = a * PI / 5; thick(S, [[cx, cy, 2.5], [cx + cos(t) * r, cy + sin(t) * r, 2.5]], band, .7); thick(S, [[cx + cos(t) * r - sin(t) * 5, cy + sin(t) * r + cos(t) * 5, 2], [cx + cos(t) * r + sin(t) * 5, cy + sin(t) * r - cos(t) * 5, 2]], wood('oak'), .8); } for (let t = 0; t < 200; t++) S.rect(round(cx + cos(t * .0316) * 22), round(cy + sin(t * .0316) * 22), 3, 3, q().dark[3]); ell(S, cx, cy, 8, 8, gold, .85); });
    // two serpents rear up at the bow
    const snake = (dx, dy, far) => layer(g, (S) => { const R = far ? tone('#386e46') : scale, pts = [[128 + dx, 300, 20], [96 + dx, 270 + dy, 18], [88 + dx, 226 + dy, 15], [104 + dx, 188 + dy, 13], [102 + dx, 150 + dy, 12], [86 + dx, 128 + dy, 12]];
      thick(S, [[110 + dx, 138 + dy, 14], [120 + dx, 168 + dy, 12], [114 + dx, 196 + dy, 8]], mane, .6); for (let i = 0; i < 14; i++) { const a = i * .42 - 2.2; thick(S, [[94 + dx, 128 + dy, 5], [94 + dx + cos(a) * 30, 128 + dy + sin(a) * 26, .8]], mane, .55); }
      thick(S, pts, R, .68); thick(S, pts.map(([x, y, r]) => [x - r * .55, y, r * .42]), belly, .8); for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 5; k++) { const [a, b, r] = pts[i], [c, dd, r2] = pts[i + 1], u = k / 5, x = a + (c - a) * u, y = b + (dd - b) * u, rr = r + (r2 - r) * u; S.rect(round(x - rr), round(y), round(rr * .9), 2, belly[1]); }
      for (const y of [262, 200]) thick(S, [[(y > 230 ? 76 : 86) + dx, y + dy, 4], [(y > 230 ? 112 : 118) + dx, y + dy + 4, 4]], gold, .85);
      // head
      thick(S, [[92 + dx, 126 + dy, 16], [62 + dx, 122 + dy, 12], [40 + dx, 124 + dy, 7]], R, .76); thick(S, [[88 + dx, 142 + dy, 7], [50 + dx, 144 + dy, 4]], R, .55); thick(S, [[78 + dx, 135 + dy, 3], [44 + dx, 135 + dy, 2]], tone('#701828'), .4);
      for (let i = 0; i < 4; i++) thick(S, [[48 + dx + i * 10, 129 + dy, 2.4], [49 + dx + i * 10, 137 + dy, .6]], q().bone, .95);
      ell(S, 82 + dx, 117 + dy, 5, 4.4, gold, .95); S.rect(81 + dx, 114 + dy, 2, 7, [30, 20, 40]); thick(S, [[88 + dx, 108 + dy, 4], [112 + dx, 90 + dy, 2.5], [128 + dx, 90 + dy, .8]], q().bone, .85); thick(S, [[70 + dx, 112 + dy, 3], [94 + dx, 108 + dy, 4]], R, .9); });
    snake(30, -18, true); snake(-6, 10, false);
  }

  // ================= 2: the bone ship: a great skull for a bow, ribs along her sides, forts on the masts =================
  function bone(g, d) {
    const L = d.look, body = L.paint === 'none' ? wood(L.wood) : paint(L.paint), band = paint(L.band), ivory = tone('#e8c870'), stone = tone('#8f8a80'), moss = tone('#5f7436'), iron = q().iron;
    const top = curve([[140, 244], [220, 254], [320, 246], [360, 212], [430, 206], [500, 186]]);
    const stem = curve([[200, 140], [320, 150]]), stern = curve([[150, 514], [210, 496], [260, 500], [320, 466]]);
    mast(g, 250, 14, 250, 11, L); mast(g, 418, 58, 220, 9, L); shrouds(g, 250, 90, 240); shrouds(g, 418, 120, 204);
    const furled = (x0, x1, y, col) => layer(g, (S) => { const R = paint(col); yard(S, [x0 - 8, y], [x1 + 8, y], L, 4); const n = 3; for (let i = 0; i < n; i++) { const a = x0 + i * (x1 - x0) / n, b = a + (x1 - x0) / n; for (let x = round(a); x < b; x++) { const u = (x - a) / (b - a), dep = 8 + sin(u * PI) * 16; for (let j = 3; j < dep; j++) S.tone(x, y + j, R, .85 - j / dep * .5 - u * .15 - ((x + j) % 9 === 0 ? .15 : 0)); } thick(S, [[a, y - 3, 2.5], [a, y + 12, 2.5]], q().hide, .7); } });
    furled(196, 310, 44, L.sail); furled(372, 468, 92, L.sail);
    layer(g, (S) => { quad(S, [[176, 124], [330, 112], [322, 176], [190, 188]], L, { belly: 26, emblem: 24, ribs: 3 }); yard(S, [164, 124], [342, 111], L, 6); });
    furled(354, 488, 150, L.sail);
    const fort = (cx, y, w) => layer(g, (S) => { for (let j = 0; j < 30; j++) for (let i = -w; i <= w; i++) { const seam = j % 8 === 0 || (i + (floor(j / 8) & 1) * 6 + 200) % 12 === 0; S.tone(cx + i, y + j, stone, .8 - i / w * .24 - (seam ? .25 : 0)); } for (let i = -w + 4; i < w - 4; i += 12) S.rect(cx + i, y + 10, 5, 8, [30, 20, 40]); for (let j = 0; j < 18; j++) { const ww = (w + 7) * (.45 + .55 * j / 17); for (let i = -ww; i <= ww; i++) S.tone(round(cx + i), y - 18 + j, moss, .85 - i / ww * .2 - (j % 5 === 0 ? .2 : 0)); } for (let i = -w - 6; i <= w + 6; i += 9) thick(S, [[cx + i, y, 3], [cx + i + 1, y + 7, .8]], moss, .6); });
    fort(250, 76, 30); fort(418, 180, 40);
    flag(g, 418, 46, L, 34, 16);
    layer(g, (S) => { hull(S, { top, stem, stern, body, under: paint(L.sail2), band, trim: iron, wales: [20], y0: 150 });
      for (let x = 384; x <= 470; x += 30) port(S, x, round(top(x)) + 44, iron, iron, band); });
    layer(g, (S) => rail(S, top, 160, 344, ivory, 10));
    // the ribs
    layer(g, (S) => { for (let i = 0; i < 7; i++) { const x = 190 + i * 34; thick(S, [[x - 16, 308, 9], [x + 2, 286, 8.5], [x + 8, 258, 6], [x + 4, 234 - (i < 5 ? 4 : 24), 1]], ivory, .76); } });
    // the skull
    layer(g, (S) => { const cut = (cx, cy, rx, ry) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if (hypot(i / rx, j / ry) <= 1) S.px(round(cx + i), round(cy + j), j < -ry * .5 ? [20, 10, 20] : [44, 26, 34]); };
      thick(S, [[170, 270, 30], [130, 296, 16], [60, 298, 12], [28, 292, 7]], ivory, .6);           // jaw
      for (let j = 252; j < 290; j++) for (let x = 34; x < 160; x++) if (j < 290 - max(0, 60 - x) * .3) S.px(x, j, [50, 22, 32]);
      thick(S, [[150, 226, 40], [116, 218, 36], [80, 230, 24], [46, 238, 17], [26, 244, 9]], ivory, .78);
      thick(S, [[158, 232, 34], [166, 268, 22]], ivory, .66);
      for (let x = 30; x < 150; x += 13) { const y = round(244 + (x - 26) * .1); thick(S, [[x, y + 8, 6], [x + 3, y + 28, .8]], q().bone, .98); }
      for (let x = 44; x < 140; x += 13) thick(S, [[x, 290, 5], [x + 1, 270, .8]], q().bone, .86);
      cut(112, 212, 13, 16); cut(146, 216, 11, 14); cut(48, 232, 5, 4);
      thick(S, [[96, 190, 6], [136, 184, 8], [166, 194, 6]], ivory, .92);
      for (let i = 0; i < 4; i++) thick(S, [[128 + i * 16, 192 + i * 5, 5], [146 + i * 19, 166 + i * 8, .8]], q().bone, .8); });
  }

  // ================= 3: the titan ship: a neck taller than her lower sails, a tower amidships, canvas wider than the hull =================
  function titan(g, d) {
    const L = d.look, hullR = L.paint === 'none' ? wood(L.wood) : paint(L.paint), band = paint(L.band), cream = tone('#f0e2b8'), iron = q().iron, tower = tone('#c4ccd8'), neck = tone('#e8a840'), spikes = paint(L.sail2);
    const top = curve([[60, 222], [120, 236], [240, 238], [380, 232], [420, 210], [500, 200]]);
    const stem = curve([[190, 58], [250, 78], [290, 112], [320, 150]]), stern = curve([[180, 508], [240, 512], [290, 486], [320, 440]]);
    mast(g, 280, 8, 236, 9, L); mast(g, 434, 50, 220, 7, L); shrouds(g, 434, 90, 214);
    const bulge = (x0, x1, y, h, col, emblem, b) => layer(g, (S) => { const R = paint(col), mark = new Set(), cx = (x0 + x1) / 2, hw = (x1 - x0) / 2, arc = (u) => -(1 - u * u) * b; if (emblem) V.sign((a, c) => mark.add(round(a) + ',' + round(c)), round(cx), round(y + h * .5 - b * .6), emblem, L);
      for (let x = x0; x <= x1; x++) { const u = (x - cx) / hw, yt = y + arc(u), hh = h * (1 + .14 * u * u) - (abs(u) > .9 ? 0 : 0) - abs(sin(u * PI * 5)) * 5; for (let j = 0; j <= hh; j++) { const t = j / hh; let v = .72 - u * .2 - .25 * u * u + .2 * sin(t * PI) - (t < .1 ? .2 : 0) - max(0, t - .75) * .6; if ((x - x0) % 26 < 2) v -= .18; const Y = round(yt + j); S.tone(x, Y, mark.has(x + ',' + Y) ? paint(L.ink) : R, v); } }
      let prev = null; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1, p = [cx + u * (hw + 10), y + arc(u) - 3, 4.5]; if (prev) thick(S, [prev, p], neck, .75); prev = p; } });
    bulge(374, 500, 90, 70, L.sail2, 0, 16); bulge(186, 378, 34, 54, L.sail2, 0, 18); bulge(128, 470, 108, 76, L.sail, 34, 24);
    flag(g, 434, 40, L, 36, 16);
    layer(g, (S) => { const box = (x0, x1, y0, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const u = (x - x0) / (x1 - x0); S.tone(x, y, tower, .9 - u * .45 - ((y - y0) % 12 === 0 ? .2 : 0)); } for (let x = x0 - 4; x <= x1 + 4; x++) for (let j = 0; j < 5; j++) S.tone(x, y0 - 4 + j, iron, .9 - j * .12); for (let x = x0 + 6; x < x1 - 5; x += 12) S.rect(x, y0 + 7, 6, 7, [40, 60, 90]); };
      box(252, 314, 198, 240); box(262, 304, 172, 196); box(272, 294, 146, 170); for (const x of [318, 340]) { box(x, x + 16, 216, 240); }
      for (const [x, y] of [[246, 202], [322, 180]]) thick(S, [[x, y, 7], [x - 34, y - 8, 5]], iron, .7); });
    layer(g, (S) => { hull(S, { top, stem, stern, body: hullR, under: hullR, band, trim: cream, wales: [30], y0: 170 });
      for (let x = 160; x <= 440; x += 47) port(S, x, round(top(x)) + 52, iron, q().brass, band);
});
    layer(g, (S) => rail(S, top, 84, 500, cream, 12));
    // the neck
    layer(g, (S) => { const pts = [[112, 306, 24], [82, 262, 19], [66, 200, 14], [60, 130, 11], [68, 76, 10], [70, 56, 11]]; thick(S, pts, neck, .72); thick(S, pts.map(([x, y, r]) => [x - r * .5, y, r * .4]), cream, .85);
      for (let y = 90; y < 270; y += 18) S.rect(round(64 + max(0, y - 180) * .4), y, 10, 4, neck[1]);
      thick(S, [[72, 52, 19], [48, 58, 14], [30, 66, 10]], neck, .8); thick(S, [[70, 70, 7], [36, 78, 4]], neck, .55); ell(S, 62, 44, 6, 6, q().bone, .95); S.rect(58, 42, 4, 5, [30, 20, 40]); ell(S, 30, 62, 2, 2, q().dark, .2);
      for (let i = 0; i < 6; i++) thick(S, [[80 + i * 2, 50 + i * 24, 4], [96 + i * 5, 40 + i * 26, .8]], spikes, .75); });
  }

  // flag = where the great flag of the crew flies · small = where a little one would · board = the middle of the name · lamps = what shines at night
  const DB = {
    serpent: { paint: serpent, flag: [244, 14], small: [388, 22], board: [318, 292], lamps: [[240, 204], [360, 204]] },
    bone: { paint: bone, flag: [250, 14], small: [418, 46], board: [424, 262], lamps: [[250, 90], [418, 194]] },
    titan: { paint: titan, flag: [280, 10], small: [434, 40], board: [300, 290], lamps: [[283, 182], [460, 210]] },
  };
  const layers = (id, d) => { const out = []; DB[id].paint(out, d); return out; };
  return { DB, layers };
})();
