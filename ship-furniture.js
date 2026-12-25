// Mare dei Sogni: furniture for the ship. One line for each piece: what it is, how many tiles it takes, what it costs, and how it is drawn.
// A piece is drawn with boxes, drums and balls placed on its own little floor: x to the right, y toward you, z up, in pixels (a tile is 16). So it can be turned in four directions, take any wood and any cloth, and still be flat pixel art with the light of Sabaody.
// add(id, name, cat, w, h, cost, draw, more). more: solid (false: you can walk over it), wall (it hangs on the back wall), rug, rooms (only there), deck (also on the open deck), use (what happens when you use it), fixed (it can be moved, never taken away), need, wood / cloth (its first colours), noturn
'use strict';
window.SHIPF = (() => {
  const { floor, ceil, round, max, min, sin, cos, hypot, abs, PI, sqrt } = Math, K = SHIP.K, TS = 16, DB = {}, LIST = [];
  const CATS = { beds: 'Beds', tables: 'Tables', seats: 'Seats', shelves: 'Shelves and cabinets', boxes: 'Containers', lights: 'Lighting', rugs: 'Rugs', walls: 'On the wall', plants: 'Plants', decor: 'Decorations', trophies: 'Trophies', work: 'Workbenches and equipment' };
  function add(id, name, cat, w, h, cost, draw, more = {}) { if (DB[id]) throw new Error('Two pieces called ' + id); DB[id] = { id, name, cat, w, h, cost: K(cost), draw, solid: cat !== 'rugs' && cat !== 'walls', wall: cat === 'walls', rug: cat === 'rugs', wood: 'oak', cloth: 'teal', ...more }; LIST.push(DB[id]); }

  // ================= the little workshop where a piece is drawn =================
  let A = null, R0 = null; const pal = () => { if (R0) return R0; A = window.SABAODYART; const t = A.tones; R0 = { iron: t('#5f6c84', '#1c2238', '#dce8f8'), steel: t('#a8b6c8', '#3a4460', '#ffffff'), brass: t('#e0aa44', '#6a3f34', '#fff2c0'), copper: t('#d8804a', '#5a2a34', '#ffd8b0'), stone: t('#b8c0c8', '#4a5674', '#ffffff'), paper: t('#f2e8cc', '#9a8468', '#fffef6'), white: t('#eef2f6', '#7a8cac', '#ffffff'), glass: t('#a8e0ee', '#3a7098', '#ffffff'), leaf: A.P.leaf, moss: A.P.moss, dark: t('#3a3850', '#1a1828', '#8a88b0'), bone: t('#ece2cc', '#8a7a6a', '#fffdf6'), earth: t('#7a4e38', '#3a2430', '#b07a50'), red: A.P.red, gold: A.P.gold, sky: A.P.sky, plum: A.P.plum, rose: A.P.rose, green: A.P.green, teal: A.P.teal, flame: t('#ffb040', '#d8482a', '#fff8d0'), scale: t('#4a9ab0', '#1f4060', '#b8f0f4'), clay: t('#c87a50', '#5a2c3a', '#f0b890'), hide: t('#a8683c', '#4a2a30', '#e0a870') }; return R0; };
  const TONES = new Map(), tone = (hex) => { pal(); if (!TONES.has(hex)) TONES.set(hex, A.tones(hex, '#33284a')); return TONES.get(hex); }, LINE = [46, 32, 50];
  const woodOf = (k) => tone((SHIP.WOODS[k] || SHIP.WOODS.oak)[1]), clothOf = (k) => tone((SHIP.PAINTS[k] || SHIP.PAINTS.teal)[1]);

  // B: the bench. Every call leaves a part on a list; at the end they are turned, put in order (behind and below come first) and painted
  function bench(F, r, wood, cloth, f = 0) {
    const Q = pal(), W = F.w * TS, D = F.h * TS, L = [], G = [], turn = (x, y, w, d) => (r === 1 ? [y, W - x - w, d, w] : r === 2 ? [W - x - w, D - y - d, w, d] : r === 3 ? [D - y - d, x, d, w] : [x, y, w, d]);
    const B = { ...Q, r, f, W: woodOf(wood), C: clothOf(cloth), face: ['front', 'left', 'back', 'right'][r], front: r === 0,
      // a box. o: v light, top another colour for the top, grain lines along it, soft rounded, deco(S, x, y, w, h) paints on the side you see when the piece looks at you, side(S, x, y, w, h) on the others
      box(x, y, z, w, d, h, R, o = {}) { const [X, Y, w2, d2] = turn(x, y, w, d); L.push({ X, Y, w: w2, d: d2, z, h, t: 'box', R, o }); return B; },
      // a drum. r2 = radius at the top. top = colour of the top
      cyl(x, y, z, r1, h, R, o = {}) { const [X, Y] = turn(x, y, 0, 0); L.push({ X: X - r1, Y: Y - r1 * .62, w: r1 * 2, d: r1 * 1.24, z, h, t: 'cyl', R, o, r1, cx: X, cy: Y }); return B; },
      ball(x, y, z, r1, R, o = {}) { const [X, Y] = turn(x, y, 0, 0); L.push({ X: X - r1, Y: Y - 1, w: r1 * 2, d: 2, z, h: r1 * 2, t: 'ball', R, o, r1, cx: X, cy: Y }); return B; },
      // free hand: f(S, sx, sy) with the point on the screen
      at(x, y, z, f, d = 2, h = 6, c = 0) { const [X, Y] = turn(x + c, y, 0, 0); L.push({ X: X - 4, Y: Y - d / 2, w: 8, d, z, h, t: 'free', f, cx: X - c, cy: Y }); return B; }, // c = half as wide as what is drawn, when it is drawn from its left end: so it stays on the table when the table turns
      legs(x, y, w, d, h, R, t = 3) { for (const a of [x, x + w - t]) for (const b of [y, y + d - t]) B.box(a, b, 0, t, t, h, R, { v: .5 }); return B; },
      light(x, y, z, k = 1) { const [X, Y] = turn(x, y, 0, 0); G.push([X, Y - z, k]); return B; } };
    return { B, L, G, W: r & 1 ? D : W, D: r & 1 ? W : D };
  }
  // a comes before b when it is behind it, or below it
  const before = (a, b) => (a.z + a.h <= b.z + .01 ? true : b.z + b.h <= a.z + .01 ? false : a.Y + a.d <= b.Y + b.d);
  function sorted(L) { const out = [], left = [...L]; while (left.length) { let i = left.findIndex((a) => left.every((b) => a === b || !(before(b, a) && !before(a, b)))); if (i < 0) i = 0; out.push(left.splice(i, 1)[0]); } return out; }
  function put(S, q, oy, B) {
    const { R, o } = q, clamp = A.clamp; if (q.t === 'free') { q.f(S, round(q.cx) + 3, round(q.cy - q.z) + oy); return; }
    if (q.t === 'box') { const x0 = round(q.X) + 3, y1 = round(q.Y + q.d - q.z) + oy, yT = y1 - round(q.d) - round(q.h), w = round(q.w), d = round(q.d), h = round(q.h), T = o.top || R, v = o.v ?? .62, s = o.soft ? 1 : 0;
      if (!o.bare) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { if (s && ((j === 0 || (j === d - 1 && !h)) && (i === 0 || i === w - 1))) continue; let k = v + .24 - j / max(1, d) * .05 - i / w * .05 + (j === 0 ? .06 : 0); if (o.grain === 1 && j % 4 === 3) k -= .13; if (o.grain === 2 && i % 5 === 4) k -= .12; S.tone(x0 + i, yT + j, T, k); }
      if (!o.bare) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (s && j === h - 1 && (i === 0 || i === w - 1)) continue; let k = v - .1 - j / max(6, h) * .16 - i / w * .08 + (j === 0 ? .12 : 0); if (o.planks && i % o.planks === 0) k -= .16; S.tone(x0 + i, yT + d + j, R, k); }
      const g = B.front ? o.deco : B.face === 'back' ? o.back : o.side; if (g && h > 1) g(S, x0, yT + d, w, h); if (o.up) o.up(S, x0, yT, w, d); return; }
    const cx = round(q.cx) + 3, cy = round(q.cy - q.z) + oy;
    if (q.t === 'ball') { for (let y = -q.r1; y <= q.r1; y++) for (let x = -q.r1; x <= q.r1; x++) { const k = hypot(x, y) / (q.r1 + .3); if (k <= 1) S.tone(cx + x, cy - q.r1 + y, R, (o.v ?? .72) - x / q.r1 * .16 - y / q.r1 * .2 - (k > .85 ? .08 : 0)); } return; }
    const r2 = o.r2 ?? q.r1, h = round(q.h), F2 = .56; for (let j = 0; j <= h; j++) { const t = j / max(1, h), rr = q.r1 + (r2 - q.r1) * t + (o.belly ? sin(t * PI) * o.belly : 0), M = o.rings && (j === round(h * .22) || j === round(h * .78)) ? o.rings : R; for (let i = -floor(rr); i <= rr; i++) { const u = i / (rr + .5); S.tone(cx + i, cy - j + round(F2 * rr * sqrt(1 - u * u)), M, (o.v ?? .6) - .28 * u - .22 * u * u + (j === h ? .1 : 0) + (M !== R ? .1 : 0)); } }
    const T = o.top || R; for (let y = -floor(r2 * F2); y <= r2 * F2; y++) for (let x = -floor(r2); x <= r2; x++) { const k = hypot(x / (r2 + .3), y / (r2 * F2 + .3)); if (k > 1) continue; S.tone(cx + x, cy - h + y, k > .82 && o.rim ? o.rim : T, (o.tv ?? .84) - x / max(1, r2) * .08 - (k > .82 && !o.rim ? .1 : 0)); }
  }
  // the picture of a piece: { c, ox, oy, w, d, lights }. Kept, so the same chair is painted once
  const KEPT = new Map();
  function picture(id, r = 0, wood = null, cloth = null, f = 0) {
    const F = DB[id]; if (!F) return null; if (F.noturn || F.wall) r = 0; const key = [id, r, wood || F.wood, cloth || F.cloth, f].join(); if (KEPT.has(key)) return KEPT.get(key);
    const { B, L, G, W, D } = bench(F, r, wood || F.wood, cloth || F.cloth, f); F.draw(B); const up = max(4, ...L.map((q) => q.z + q.h - q.Y)) + 3, S = new A.Sheet(W + 6, D + ceil(up) + 4), oy = ceil(up); for (const q of sorted(L)) put(S, q, oy, B); if (!F.rug) S.line(LINE);
    const o = { c: S.canvas(), ox: 3, oy, w: W, d: D, lights: G.map(([x, y, k]) => [x, y, k]) }; KEPT.set(key, o); if (KEPT.size > 700) KEPT.delete(KEPT.keys().next().value); return o;
  }

  // ================= small things that many pieces share =================
  const row = (S, x, y, w, h, C, n = 0) => { for (let i = 0; i < w; ) { const q = (i * 7 + n * 5 + x) % 5, b = 2 + (q & 1), t = min(h, h - (q > 2 ? 2 : 0)), k = C[(i + n) % C.length]; if (i + b > w) break; S.rect(x + i, y + h - t, b, t, k[3]); S.rect(x + i, y + h - t, 1, t, k[4]); S.rect(x + i, y + h - t + 2, b, 1, k[1]); i += b; } };
  const books = (B) => [B.red, B.teal, B.gold, B.plum, B.green, B.paper, B.C], knob = (S, x, y, R) => { S.rect(x, y, 2, 2, R[4]); S.px(x, y, R[5]); S.px(x + 1, y + 1, R[2]); };
  const drawers = (R, n = 2, cols = 1, B = null) => (S, x, y, w, h) => { const cw = w / cols, ch = h / n; for (let c = 0; c < cols; c++) for (let k = 0; k < n; k++) { const a = round(x + c * cw) + 1, b = round(y + k * ch) + 1, e = round(cw) - 2, d = round(ch) - 2; for (let i = 0; i < e; i++) { S.tone(a + i, b, R, .74); S.tone(a + i, b + d - 1, R, .28); } for (let j = 0; j < d; j++) { S.tone(a, b + j, R, .7); S.tone(a + e - 1, b + j, R, .3); } knob(S, a + (e >> 1) - 1, b + (d >> 1) - 1, B ? B.brass : R0.brass); } };
  const doors = (R, n = 2) => (S, x, y, w, h) => { const cw = w / n; for (let c = 0; c < n; c++) { const a = round(x + c * cw) + 1, e = round(cw) - 2; for (let j = 1; j < h - 1; j++) { S.tone(a, y + j, R, .74); S.tone(a + e - 1, y + j, R, .28); } for (let i = 0; i < e; i++) { S.tone(a + i, y + 1, R, .76); S.tone(a + i, y + h - 2, R, .26); } if (e > 7 && h > 12) for (let j = 4; j < h - 4; j++) { S.tone(a + 2, y + j, R, .34); S.tone(a + e - 3, y + j, R, .72); } knob(S, c < n / 2 ? a + e - 3 : a + 1, y + (h >> 1), R0.brass); } };
  // an open front: shelves with something on them. fill(S, x, y, w, h, k) paints shelf k
  const open = (R, n, fill) => (S, x, y, w, h) => { S.rect(x + 2, y + 2, w - 4, h - 4, R0.dark[1]); const sh = (h - 3) / n; for (let k = 0; k < n; k++) { const b = round(y + 2 + (k + 1) * sh) - 1; for (let i = 0; i < w - 4; i++) { S.tone(x + 2 + i, b, R, .82); S.tone(x + 2 + i, b + 1, R, .4); } fill(S, x + 3, round(y + 2 + k * sh) + 1, w - 6, b - round(y + 2 + k * sh) - 1, k); } };
  const jars = (B, n = 0) => (S, x, y, w, h, k) => { for (let i = 0; i + 4 <= w; i += 5) { const C = [B.red, B.green, B.gold, B.sky, B.rose, B.white][(i * 3 + k * 2 + n) % 6], t = min(h - 1, 5 + ((i + k) % 3)); S.rect(x + i, y + h - t, 4, t, C[3]); S.rect(x + i, y + h - t, 1, t, C[5]); S.rect(x + i + 1, y + h - t - 1, 2, 1, B.brass[2]); } };
  const mug = (B, x, y, z, R = B.white) => B.at(x, y, z, (S, a, b) => { S.rect(a, b - 4, 4, 4, R[4]); S.rect(a, b - 4, 1, 4, R[5]); S.rect(a + 4, b - 3, 1, 2, R[2]); S.rect(a + 1, b - 4, 2, 1, B.earth[1]); }, 2, 4, 2), plate = (B, x, y, z, C = B.hide) => B.at(x, y, z, (S, a, b) => { S.rect(a - 1, b - 2, 9, 3, B.white[4]); S.rect(a, b - 3, 7, 1, B.white[5]); S.rect(a + 2, b - 3, 4, 2, C[3]); S.px(a + 2, b - 3, C[5]); }, 3, 3, 4), scroll = (B, x, y, z) => B.at(x, y, z, (S, a, b) => { S.rect(a - 1, b - 3, 11, 4, B.paper[4]); S.rect(a - 1, b - 3, 11, 1, B.paper[5]); S.rect(a + 1, b - 1, 6, 1, B.paper[1]); S.rect(a + 1, b, 4, 1, B.red[3]); }, 4, 2, 5), pile = (B, x, y, z, n = 3) => B.at(x, y, z, (S, a, b) => { const C = books(B); for (let k = 0; k < n; k++) { S.rect(a + (k & 1), b - 2 - k * 3, 9, 3, C[(k * 3 + 1) % 7][3]); S.rect(a + (k & 1), b - 2 - k * 3, 9, 1, C[(k * 3 + 1) % 7][4]); S.rect(a + 7 + (k & 1), b - 1 - k * 3, 2, 1, B.paper[4]); } }, 4, n * 3, 5);
  const candle = (B, x, y, z) => B.at(x, y, z, (S, a, b) => { S.rect(a, b - 1, 5, 2, B.brass[3]); S.rect(a + 1, b - 6, 3, 5, B.paper[5]); S.rect(a + 2, b - 9 - (B.f & 1), 1, 3, B.flame[4]); S.px(a + 2, b - 8, B.flame[5]); }, 2, 8, 2).light(x + 2, y, z + 8, .55), leaves = (B, x, y, z, r, n, R = B.leaf, seed = 3) => B.at(x, y, z, (S, a, b) => { for (let i = 0; i < n; i++) { const t = A.rnd(seed + i) * 6.28, d = sqrt(A.rnd(seed + i * 3.1)) * r, px = a + cos(t) * d, py = b + sin(t) * d * .72; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if (hypot(j, k) < 2.5) S.tone(round(px + j), round(py + k), R, .55 - (py - b) / r * .24 - j * .06 - k * .07 + A.rnd(seed + i * 7) * .22); } }, r * 2, r);

  return { DB, LIST, CATS, add, picture, bench, woodOf, clothOf, tone, pal, TS, kit: { row, books, knob, drawers, doors, open, jars, mug, plate, scroll, pile, candle, leaves }, get A() { pal(); return A; } };
})();
