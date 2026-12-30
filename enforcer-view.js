// The Salvage Enforcer's fight: what you see. His body and axes, the warnings on the ground, the blows, the bar, the scenes. It only reads ENFORCER.S and never decides anything.
// The language of the warnings, as with the Admiral: fan = a swing · circle = something comes down · road = he, an axe or a crate comes along it · broken ring = a shock wave will run that far.
'use strict';
window.ENFORCER_VIEW = (() => {
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI } = Math, TAU = PI * 2, F = () => ENFORCER_FRAMES; let G = null; const S = () => ENFORCER.S;
  const even = (v) => round(v / 2) * 2, sq = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  const pics = {}; const pic = (n) => { if (!pics[n]) { pics[n] = new Image(); pics[n].src = 'art/story/' + n + '.png'; } return pics[n]; };

  // ---------- his figure ----------
  // every pixel of the sheets is one pixel of the world: drawn at whole, even places and never resized, so that nothing blurs
  const tinted = typeof document === 'undefined' ? null : document.createElement('canvas');
  function frame(g, i, x, y, left, o = {}) {
    let [sx, sy, w, h, ax, ay] = F().rects[i], img = pic('enforcer'); if (!img.complete || !img.width) return;
    if (o.tint && tinted) { tinted.width = w; tinted.height = h; const t = tinted.getContext('2d'); t.drawImage(img, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.fillStyle = o.tint; t.fillRect(0, 0, w, h); img = tinted; sx = sy = 0; }
    g.save(); g.imageSmoothingEnabled = false; if (o.alpha != null) g.globalAlpha = o.alpha; g.translate(even(x), even(y)); if (left) g.scale(-1, 1); g.drawImage(img, sx, sy, w, h, -ax, -ay, w, h);
    if (window.CHUNK) CHUNK.sharp(g, pic('enforcer'), F().rects[i][0], F().rects[i][1], w, h, -ax, -ay); // the game halves the finished picture into big pixels: he keeps every one of his, like Kizaru
    g.restore();
  }
  const anim = (n) => F().anims[n] || F().anims.idle;
  // which drawing of a movement: played once over b.pd seconds, or round and round
  const at = (b) => { const L = anim(b.pose); return L[b.pd > 0 ? min(L.length - 1, floor(b.pt / b.pd * L.length)) : floor(b.pt * (b.pose === 'idle' ? 5 : b.pose === 'walk' ? 11 : 14)) % L.length]; };
  function show(g, e, now) {
    const b = e.b; if (!b || !e.alive) return; const x = e.x, y = e.y, z = b.z || 0; // beaten, he is gone: the story draws the axes he left
    if (b.pose === 'gone') { fallen(g, x, y); return; }
    if (b.pose === 'vanish') { // he comes apart into dust, and the axes drop out of it
      const k = min(1, b.pt / max(.1, b.pd)); fallen(g, x, y); frame(g, anim('down')[0], x, y, b.left, { alpha: max(0, 1 - k * 1.15), tint: `rgba(236,214,180,${min(.85, k)})` });
      for (let i = 0; i < 26; i++) { const u = k * 1.5 - h1(i) * .5; if (u <= 0 || u >= 1) continue; puff(g, x + (h1(i + 40) - .5) * 70 + sin(u * 5 + i) * 6, y - 8 - h1(i + 80) * 46 - u * 46, 4 + h1(i + 7) * 7, 1 - u); } return; }
    { g.fillStyle = `rgba(14,8,24,${.4 - min(.24, z / 500)})`; g.beginPath(); g.ellipse(even(x), even(y), max(8, 24 - z / 16), max(4, 8 - z / 40), 0, 0, TAU); g.fill(); }
    frame(g, at(b), x, y - z, b.left, { tint: e.flash > 0 ? 'rgba(255,255,255,.85)' : e.state === 'parried' || e.state === 'stagger' ? 'rgba(255,220,120,.22)' : null });
    if (b.guard && ENCOUNTER.on && !S().cine) for (let i = 0; i < 26; i++) { const a = now / 320 + i / 26 * TAU; sq(g, i & 1 ? '#8ef0b0' : '#e8fff0', x + cos(a) * 36, y - 40 + sin(a) * 48, 2, 4); }
    if (e.state === 'stagger' || e.state === 'parried') for (let i = 0; i < 4; i++) { const a = now / 180 + i * TAU / 4; sq(g, '#ffe070', x + cos(a) * 18, y - 90 + sin(a) * 6, 4, 4); }
  }
  // his axes where he let go of them, after the fight
  const fallen = (g, x, y) => { g.fillStyle = 'rgba(14,8,24,.35)'; g.fillRect(even(x) - 30, even(y) - 2, 60, 8); thing(g, 'axe', x - 16, y - 8, 0, false); thing(g, 'axe', x + 18, y - 4, 1, false); };
  // an axe or a knife in the air
  const thing = (g, name, x, y, k, left) => { const L = anim(name); frame(g, L[k % L.length], x, y, left); };

  // ---------- the stuff the moves are made of: dust, splinters, cracks, crates, steel. All on the grid of the art pixels ----------
  const h1 = (n) => { const v = sin(n * 127.1 + 31.7) * 43758.5453; return v - floor(v); };
  // a billow of dust or splinter smoke: three lumps, dark underneath and lit on top
  const DUST = ['#4a3434', '#8a6a58', '#c4a284', '#ecd9b8'];
  function puff(g, x, y, r, a, C = DUST) {
    if (a <= .02 || r < 1) return; g.globalAlpha = min(1, a);
    const lumps = [[0, 0, r], [-r * .8, r * .25, r * .65], [r * .75, r * .2, r * .7]];
    for (const [c, grow, dx, dy] of [[C[0], 2, 0, 0], [C[1], 0, 0, 0], [C[2], -r * .22, -1, -r * .2], [C[3], -r * .55, -2, -r * .36]]) { g.fillStyle = c; for (const [lx, ly, lr] of lumps) { const R = lr + grow; if (R < 1) continue; for (let j = -R; j <= R; j += 2) { const w = Math.sqrt(max(0, R * R - j * j)); g.fillRect(even(x + lx + dx - w), even(y + ly + dy + j), even(w * 2) + 2, 2); } } }
    g.globalAlpha = 1;
  }
  // a chipped splinter of plank, turned to a: a dark edge under it, a lit face, a pale broken end
  function shard(g, x, y, a, len, al = 1) {
    if (al <= .02) return; g.globalAlpha = min(1, al); const c = cos(a), d = sin(a);
    for (let k = -len / 2; k <= len / 2; k += 2) { sq(g, '#2a161c', x + c * k, y + d * k + 2, 4, 2); sq(g, '#9a6438', x + c * k, y + d * k, 4, 2); if (k < len / 4) sq(g, '#d8a466', x + c * k, y + d * k - 2, 2, 2); }
    sq(g, '#f6dcae', x + c * len / 2, y + d * len / 2, 2, 2); g.globalAlpha = 1;
  }
  // splinters thrown out from a point: they fly, tumble and fall
  function spray(g, x, y, t, n, far, high, seed = 0) { if (t >= 1) return; for (let i = 0; i < n; i++) { const v = h1(seed + i) * TAU, d = (.3 + h1(seed + i + 9) * .7) * far * (1 - (1 - t) ** 2), hop = sin(min(1, t * 1.25) * PI) * high * (.4 + h1(seed + i + 3)); shard(g, x + cos(v) * d, y + sin(v) * d * .7 - hop, v + t * (i & 1 ? 9 : -9), 6 + (i % 3) * 4, (1 - t) * 2.5); } }
  // split planking: crooked cracks running out, forking, with a lifted pale lip
  function cracks(g, x, y, R, al, seed = 0, grow = 1) {
    if (al <= .02) return; g.globalAlpha = min(1, al);
    const run = (x0, y0, a, len, w, n) => { let px = x0, py = y0; for (let d = 0; d < len; d += 4) { if (!(d % 12)) a += (h1(n + d) - .5) * 1.1; px += cos(a) * 4; py += sin(a) * 2.8; const W = d < len * .45 ? w : 2; sq(g, '#1c0e14', px, py, W + 2, W); sq(g, '#e8c48c', px, py + W, W, 2); if (w > 2 && d === 16) run(px, py, a + (h1(n) < .5 ? .9 : -.9), len * .4, 2, n + 77); } };
    for (let i = 0; i < 7; i++) run(x, y, i / 7 * TAU + h1(seed + i) * .7, R * grow * (.55 + h1(seed + i + 4) * .45), 4, seed + i * 13);
    g.globalAlpha = 1;
  }
  // a wooden crate with iron corners, painted once, in the big pixels the game shows: a dark edge, a lit lid, a braced front
  let box = null;
  function crate(g, x, y, turn = 0, size = 1) {
    if (!box) { box = document.createElement('canvas'); box.width = 36; box.height = 38; const c = box.getContext('2d'), r = (k, x0, y0, w, h) => { c.fillStyle = k; c.fillRect(x0 * 2, y0 * 2, w * 2, h * 2); };
      r('#24101a', 0, 0, 18, 19); r('#e6b06a', 1, 1, 16, 5); r('#f8d494', 1, 1, 16, 1); for (const i of [5, 9, 13]) r('#a86c3c', i, 2, 1, 4); r('#5c3224', 1, 6, 16, 1);
      r('#b8763e', 1, 7, 16, 11); r('#d89a58', 2, 8, 14, 1); r('#7c4628', 3, 9, 12, 7); for (let i = 0; i < 12; i++) { const h = 15 - round(i * 6 / 11); r('#e0a860', 3 + i, h - 1, 1, 2); r('#4a2620', 3 + i, h + 1, 1, 1); }
      r('#7c4628', 1, 17, 16, 1); for (const [i, j] of [[1, 1], [14, 1], [1, 15], [14, 15]]) { r('#3c3848', i, j, 3, 3); r('#a8aabc', i + 1, j + 1, 1, 1); } }
    g.save(); g.imageSmoothingEnabled = false; g.translate(even(x), even(y)); if (turn) g.rotate(turn * PI / 2); const w = even(36 * size), h = even(38 * size); g.drawImage(box, -w / 2, -h / 2, w, h); g.restore();
  }
  const shadow = (g, x, y, r, a = .35) => { g.fillStyle = `rgba(14,8,24,${a})`; for (let j = -r / 2; j <= r / 2; j += 2) { const w = r * Math.sqrt(max(0, 1 - (j / (r / 2)) ** 2)); g.fillRect(even(x - w), even(y + j), even(w * 2), 2); } };
  // the path of an edge through the air: a crescent, thin at its tail and full at its head, white along the cutting side
  function crescent(g, x, y, r, a0, a1, thick, al) {
    if (al <= .02 || a1 - a0 === 0) return; const step = 2.2 / r, n = max(2, floor(abs(a1 - a0) / step));
    for (let i = 0; i <= n; i++) { const u = i / n, v = a0 + (a1 - a0) * u, w = max(2, thick * Math.pow(u, 1.6) * min(1, (1 - u) * 9 + .25)); for (let d = 0; d < w; d += 2) { const k = d / w; g.globalAlpha = al * min(1, u * 1.8) * (k > .8 ? .55 : 1); sq(g, d === 0 ? '#1f1216' : d < 4 ? '#ffffff' : k < .4 ? '#fff0c0' : k < .65 ? '#f0b050' : k < .85 ? '#b86830' : '#5a2c28', x + cos(v) * (r + 2 - d), y + sin(v) * (r + 2 - d) * .82, 3, 3); } }
    g.globalAlpha = 1;
  }
  const glint = (g, x, y, r, al) => { if (al <= .02) return; g.globalAlpha = min(1, al); for (let d = -r; d <= r; d += 2) { sq(g, abs(d) < r / 3 ? '#ffffff' : '#ffd878', x + d, y, 2, 2); sq(g, abs(d) < r / 3 ? '#ffffff' : '#ffd878', x, y + d * .8, 2, 2); } g.globalAlpha = 1; };
  // wind torn by something fast, behind (x, y) going toward angle f
  function streaks(g, x, y, f, len, spread, al, now) { for (let i = 0; i < 9; i++) { const j = (i / 8 - .5) * spread, L = len * (.4 + h1(i) * .6), s = (now / 3 + i * 29) % 26; for (let d = s; d < L; d += 4) { g.globalAlpha = al * (1 - d / L); sq(g, i % 3 ? '#e8d4ac' : '#ffffff', x - cos(f) * d - sin(f) * j, y - sin(f) * d + cos(f) * j, 4, 2); } } g.globalAlpha = 1; }
  const along = (q) => { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), u = max(0, min(1, (q.t - q.wu) / q.act)); return { f, L, u, x: q.x + (q.x2 - q.x) * u, y: q.y + (q.y2 - q.y) * u }; };

  // ---------- on the floor ----------
  const HOT = '255,120,50';
  function warnOf(g, q, now) {
    const k = min(1, q.t / q.wu), left = q.wu - q.t, blink = left < .16 && floor(now / 45) % 2;
    const fill = blink ? 'rgba(255,250,225,.55)' : `rgba(${HOT},${.08 + .14 * k})`, edge = blink ? '#fff8e8' : '#ffb050'; g.save(); g.lineWidth = 2; g.strokeStyle = edge;
    if (q.look === 'grave') { // the whole floor, but for the shade of the crates
      const P = S().crates, B = ENCOUNTER.arena().box; g.beginPath(); g.rect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); for (const o of P) { const a = atan2(o.y - q.y, o.x - q.x), d = hypot(o.x - q.x, o.y - q.y), w = Math.asin(min(.9, (o.r + 3) / d)); g.moveTo(q.x + cos(a - w) * d, q.y + sin(a - w) * d); g.lineTo(q.x + cos(a - w) * 900, q.y + sin(a - w) * 900); g.lineTo(q.x + cos(a + w) * 900, q.y + sin(a + w) * 900); g.lineTo(q.x + cos(a + w) * d, q.y + sin(a + w) * d); g.closePath(); }
      g.fillStyle = `rgba(255,90,40,${.1 + .24 * k})`; g.fill('evenodd'); g.stroke(); cracks(g, q.x, q.y, 300, .9 * k, 5, k);
    } else if (q.s === 'circle') { g.fillStyle = fill; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = `rgba(255,206,110,${.1 + .18 * k})`; g.beginPath(); g.arc(q.x, q.y, max(1, q.r * k), 0, TAU); g.fill(); if (q.look === 'cargo') shadow(g, q.x, q.y, 8 + 14 * k, .2 + .3 * k); }
    else if (q.s === 'ring') { g.fillStyle = `rgba(${HOT},${.03 + .05 * k})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); g.setLineDash([9, 7]); g.lineDashOffset = -now / 40; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.stroke(); g.setLineDash([]); }
    else if (q.s === 'arc') { for (const [r, c] of [[q.r, fill], [q.r * k, `rgba(255,206,110,${.1 + .18 * k})`]]) { g.fillStyle = c; g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, max(1, r), q.f - q.h, q.f + q.h); g.fill(); } g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, q.r, q.f - q.h, q.f + q.h); g.closePath(); g.stroke(); }
    else { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), nx = -sin(f), ny = cos(f), band = (w) => { g.beginPath(); g.moveTo(q.x + nx * w, q.y + ny * w); g.lineTo(q.x2 + nx * w, q.y2 + ny * w); g.lineTo(q.x2 - nx * w, q.y2 - ny * w); g.lineTo(q.x - nx * w, q.y - ny * w); g.closePath(); }; band(q.half); g.fillStyle = fill; g.fill(); g.stroke(); band(max(.5, q.half * k)); g.fillStyle = `rgba(${HOT},${.1 + .16 * k})`; g.fill(); if (q.ring) { g.beginPath(); g.arc(q.x2, q.y2, q.ring, 0, TAU); g.fillStyle = fill; g.fill(); g.stroke(); }
      for (let u = (now / 12) % 34; u < L - 8; u += 34) for (let j = -3; j <= 3; j++) sq(g, `rgba(255,232,170,${.2 + .5 * k})`, q.x + cos(f) * (u - abs(j) * 2) + nx * j * q.half / 5, q.y + sin(f) * (u - abs(j) * 2) + ny * j * q.half / 5, 2, 2); // which way it comes
      if (q.look === 'punt') { shadow(g, q.x, q.y + 12, 18); crate(g, q.x + (left < .25 ? sin(now / 18) * 2 : 0), q.y - 6); } }
    g.restore();
  }
  function ground(g, now) {
    const s = S();
    for (const q of s.strikes) if (q.t >= q.wu) { const t = q.t - q.wu; if (q.look === 'drop') cracks(g, q.x, q.y, 76, 1.4 - t * 2.4, q.i, min(1, t * 9)); if (q.look === 'burst' || q.look === 'cargo') cracks(g, q.x, q.y, 36, 1.2 - t * 2.2, q.i, min(1, t * 9)); }
    for (const q of s.fx) { if (q.f === 'quake') cracks(g, q.x, q.y, 120, (1.1 - q.t) * 2, 3, min(1, q.t * 8)); }
    for (const q of s.strikes) if (q.t < q.wu) warnOf(g, q, now);
    for (const c of s.crates) { shadow(g, c.x + 4, c.y + 8, 24); crate(g, c.x, c.y - 8); }
  }

  // ---------- over the bodies ----------
  function blow(g, q, t, now) {
    const a = 1 - t, since = q.t - q.wu;
    if (q.s === 'arc') { const head = min(1, since / .11), tail = max(0, (since - .09) / .2), v0 = q.f - q.h, span = q.h * 2, hv = v0 + span * head;
      crescent(g, q.x, q.y - 18, q.r - 8, v0 + span * min(head, tail), hv, 26, 1.5 - since * 4); crescent(g, q.x, q.y - 12, q.r - 34, v0 + span * min(head, tail * 1.2), v0 + span * head * .9, 10, 1 - since * 4);
      if (since < .2) glint(g, q.x + cos(hv) * (q.r - 8), q.y - 18 + sin(hv) * (q.r - 8) * .82, 10, 1 - since * 4);
      for (let i = 0; i < 6; i++) { const v = v0 + span * (i + .5) / 6; if (i / 6 < head) puff(g, q.x + cos(v) * (q.r - 14 + since * 60), q.y + sin(v) * (q.r - 14 + since * 60) * .82, 3 + since * 12, .8 - since * 2.4); } }
    else if (q.look === 'ring') { const r = ENFORCER.reachOf(q); if (q.t < q.wu + q.act && r > 14) { const n = floor(r / 9) + 10, al = min(1, (q.wu + q.act - q.t) * 3);
        for (let i = 0; i < n; i++) { const v = i / n * TAU + h1(i) * .12, lift = abs(sin(now / 90 + i * 2.4)); puff(g, q.x + cos(v) * (r - 4), q.y + sin(v) * (r - 4), 4 + h1(i + 5) * 3 + lift * 2, al * .92); shard(g, q.x + cos(v + .06) * (r + 5), q.y + sin(v + .06) * (r + 5) - 6 - lift * 12, v + now / 80 * (i & 1 ? 1 : -1), 8 + (i % 3) * 2, al); } } }
    else if (q.look === 'slide' || q.look === 'punt') { const m = along(q); if (since <= q.act) { const punt = q.look === 'punt', hop = punt ? abs(sin(m.u * PI * 3)) * 18 : 0, lift = punt ? 8 : 6;
          for (let i = 1; i < 7; i++) { const d = i * (punt ? 15 : 22); if (d < m.L * m.u) puff(g, m.x - cos(m.f) * d, m.y - sin(m.f) * d + 8 - i, 8 - i * .6 + (i & 1) * 2, .85 - i * .11); }
          streaks(g, m.x - cos(m.f) * 20, m.y - 8, m.f, 70, 30, .9, now); shadow(g, m.x, m.y + 10, 20);
          crate(g, m.x, m.y - lift - hop, punt ? floor(m.u * 9) % 4 : 0);
          for (let i = 0; i < 5; i++) shard(g, m.x - cos(m.f) * (18 + i * 13), m.y + (h1(i + q.i) - .5) * 30 - abs(sin(now / 70 + i)) * 10, now / 60 + i, 8, .9); } }
    else if (q.look === 'burst' || q.look === 'cargo') { for (let i = 0; i < 9; i++) { const v = i / 9 * TAU + h1(q.i + i); puff(g, q.x + cos(v) * (8 + t * (q.look === 'burst' ? 44 : 26)), q.y + sin(v) * (5 + t * 22) - 4 - t * 8, 6 + t * 7, a * .9); } spray(g, q.x, q.y - 6, t, 14, q.look === 'burst' ? 66 : 44, 34, q.i); if (t < .14) glint(g, q.x, q.y - 10, 26, 1 - t * 6); }
    else if (q.look === 'shot' || q.look === 'snap') { const m = along(q); if (since <= q.act) { const x = m.x, y = m.y - 22, k = floor(now / 45), turn = now / 38; crescent(g, x, y, 22, turn - 2.4, turn, 11, .9); crescent(g, x, y, 22, turn + PI - 2.4, turn + PI, 11, .9); streaks(g, x, y, m.f, 74, 20, .8, now); if (k % 2) thing(g, 'spin', x, y, 0, false); else thing(g, 'axe', x, y, k >> 1, k % 4 > 1); } }
    else if (q.look === 'harpoon') { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), u = min(1, since / .12), x = q.x + cos(f) * L * u, y = q.y - 18 + sin(f) * L * u; streaks(g, x, y, f, 90, 6, 1 - since * 3, now); if (since < .2) { g.save(); g.translate(even(x), even(y)); g.rotate(f + PI); frame(g, anim('blade')[0], 0, 0, false); g.restore(); glint(g, x + cos(f) * 14, y + sin(f) * 14, 6, 1 - since * 5); } }
    else if (q.look === 'charge' || q.look === 'reel') { const m = along(q), reel = q.look === 'reel';
      for (let i = 0; i < 12; i++) { const u = i / 12; if (u > m.u) break; puff(g, q.x + (q.x2 - q.x) * u + (h1(i) - .5) * 24, q.y + (q.y2 - q.y) * u + (h1(i + 3) - .5) * 14, 5 + since * 14 + (i % 3) * 2, a * (.5 + u * .4)); }
      if (since <= q.act) streaks(g, m.x, m.y - 24, m.f, 110, 52, 1, now);
      if (reel) for (const side of [-1, 1]) for (let d = 0; d < m.L * m.u; d += 2) { const u = d / m.L, w = sin(u * PI) * 7 * a; for (let j = 0; j < w; j += 2) { g.globalAlpha = a; sq(g, j < 2 ? '#ffffff' : j < 4 ? '#ffe090' : '#c87830', q.x + cos(m.f) * d - sin(m.f) * side * (10 + j), q.y - 20 + sin(m.f) * d + cos(m.f) * side * (10 + j), 3, 3); } } g.globalAlpha = 1;
      if (since > q.act * .9) { spray(g, q.x2, q.y2, min(1, (since - q.act * .9) / .45), 12, 48, 30, q.i); if (reel) glint(g, q.x2, q.y2 - 20, 22, 1 - (since - q.act) * 5); } }
    else if (q.look === 'drop') { for (let i = 0; i < 16; i++) { const v = i / 16 * TAU; puff(g, q.x + cos(v) * (16 + t * 70), q.y + sin(v) * (10 + t * 46), 5 + t * 9 + (i % 3) * 2, a); } spray(g, q.x, q.y, t, 16, 92, 46, q.i); if (t < .16) glint(g, q.x, q.y - 8, 40, 1 - t * 5); }
    if (q.look === 'shot' && since > q.act * .8) spray(g, q.x2, q.y2 - 8, min(1, (since - q.act * .8) / .4), 8, 34, 20, q.i);
    if (q.look === 'grave') { g.fillStyle = `rgba(255,240,205,${max(0, .75 - since * 2.4)})`; const B = ENCOUNTER.arena().box; g.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); for (let i = 0; i < 46; i++) { const v = i / 46 * TAU, d = 30 + min(1, since / .45) * (150 + h1(i) * 190); puff(g, q.x + cos(v) * d, q.y + sin(v) * d * .72 - t * 16, 8 + t * 10 + (i % 4) * 2, a); } spray(g, q.x, q.y, t, 40, 300, 90, 11); }
  }
  function top(g, now) {
    const s = S(), me = window.__game && window.__game.player;
    for (const c of s.crates) if (me && c.y > me.y && abs(c.x - me.x) < 30 && c.y - me.y < 34) crate(g, c.x, c.y - 8); // standing behind a crate: it hides your legs
    for (const q of s.strikes) { if (q.look === 'cargo' && q.t < q.wu && q.t > q.wu - .34) { const u = (q.t - q.wu + .34) / .34, y = q.y - 12 - (1 - u * u) * 230; streaks(g, q.x, y - 10, PI / 2, 60, 26, u, now); crate(g, q.x, y); } if (q.t >= q.wu) blow(g, q, min(1, (q.t - q.wu) / .45), now); }
    for (const q of s.fx) {
      if (q.f === 'burst') { const t = min(1, q.t / .7); for (let i = 0; i < 8; i++) { const v = i / 8 * TAU; puff(g, q.x + cos(v) * (8 + t * 36), q.y + sin(v) * (5 + t * 20) - t * 10, 6 + t * 7, 1 - t); } spray(g, q.x, q.y - 6, t, 14, 62, 36, 21); }
      if (q.f === 'quake') { const t = min(1, q.t / .8); for (let i = 0; i < 28; i++) { const v = i / 28 * TAU; puff(g, q.x + cos(v) * (20 + t * 150), q.y + sin(v) * (12 + t * 96), 6 + t * 10 + (i % 3) * 2, 1 - t); } spray(g, q.x, q.y, t, 22, 130, 60, 33); }
      if (q.f === 'dust') { for (let i = 0; i < 7; i++) puff(g, q.x + cos(i * 2.4) * (8 + q.t * 30), q.y - 2 + sin(i * 2.4) * 8 - q.t * 14, 4 + q.t * 6, .85 - q.t); }
      if (q.f === 'gone') { const t = min(1, q.t / 1.5); for (let i = 0; i < 16; i++) { const v = i * 2.399; puff(g, q.x + cos(v) * (6 + t * 44), q.y - 22 + sin(v) * (6 + t * 26) - t * 38, 7 + t * 9, min(1, q.t * 4) * (1 - t)); } }
      if (q.f === 'swell') { const k = min(1, q.t / q.d); for (let i = 0; i < 44; i++) { const u = (q.t * .7 + h1(i)) % 1, v = i * 2.399, R = 40 + 250 * (1 - u); shard(g, q.x + cos(v + u) * R, q.y - 14 - u * 26 + sin(v + u) * R * .66, v + q.t * 7, 6 + (i % 3) * 3, u * k * 1.4); if (i % 3 === 0) puff(g, q.x + cos(v + u) * (R + 14), q.y + sin(v + u) * (R + 14) * .66, 3 + (1 - u) * 6, u * k * .7); } }
      if (q.f === 'parry') { const t = min(1, q.t / .4); glint(g, q.x, q.y, 20 + t * 14, 1.4 - t * 1.4); for (let i = 0; i < 12; i++) { const v = i / 12 * TAU + .2; for (let j = 0; j < 4; j++) { g.globalAlpha = 1 - t; sq(g, j < 2 ? '#ffffff' : '#ffc850', q.x + cos(v) * (10 + t * 34 + j * 3), q.y + sin(v) * (8 + t * 26 + j * 2), 2, 2); } } g.globalAlpha = 1; }
    }
  }

  // ---------- the whole screen ----------
  let px = 0, py = 0, on = 0;
  function lens(x, y) { const s = S(), c = s.cam; if (!ENFORCER.here) { on = 0; return null; } if (!c && on < .01) { on = 0; px = 0; return null; } on += ((c && s.cine ? 1 : 0) - on) * PX.ease(.07); if (c) { if (!px) { px = x; py = y; } px += (c.x - px) * PX.ease(.08); py += (c.y - py) * PX.ease(.08); } if (on < .01) { px = 0; return null; } return [x + (px - x) * on, y + (py - y) * on]; }
  function screen() { hud(ENFORCER.here); } // the picture is never stretched for a scene: that would blur it

  // ---------- the bar, the words, the card ----------
  const css = `#enf{position:absolute;left:50%;bottom:122px;width:600px;transform:translateX(-50%);opacity:0;transition:opacity .5s}#enf.on{opacity:1}#enf::before{content:"";position:absolute;z-index:-1;inset:-20px -80px -12px;background:radial-gradient(ellipse 50% 50% at center,rgba(14,13,14,.86) 35%,transparent)}
#enf .a{display:flex;justify-content:space-between;align-items:flex-end;text-shadow:0 2px 0 #0b0a0b,0 0 6px #0b0a0b}#enf .n{font-family:var(--head);font-size:29px;line-height:26px;color:#e8fcf8;white-space:nowrap}#enf .n small{font-family:var(--body);font-size:16px;color:#7ad8c8;margin-left:10px}#enf .h{font-size:16px;color:#d8e4e0;white-space:nowrap}
#enf .d{margin-left:16px;color:#ffb0a0}#enf .d b{display:inline-block;width:9px;height:9px;margin-left:5px;border:2px solid #e2705a;background:#1c1714}#enf .d b.o{background:#ff5a42}#enf .d.last{color:#fff;background:#b0321e;padding:0 8px}
#enf .b{position:relative;height:15px;margin:6px 0 5px;background:#1c1714;border:2px solid #d8a244;box-shadow:0 0 0 2px #120c10,0 0 14px rgba(110,220,200,.3)}#enf .b i,#enf .b b{position:absolute;left:0;top:0;bottom:0;width:100%}#enf .b b{background:#e8c890}#enf .b i{background:linear-gradient(#ff9a7a,#d03c34 45%,#8a1e28)}#enf .b s{position:absolute;top:-5px;bottom:-5px;width:3px;background:#fff8dc;box-shadow:0 0 0 1px #3a2a1a}#enf .b div{position:absolute;left:0;bottom:-6px;height:3px;background:#fff}
#enfw{position:absolute;left:50%;bottom:200px;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .2s;text-shadow:0 2px 0 #0b0a0b,0 0 8px #0b0a0b;white-space:nowrap}#enfw.on{opacity:1}#enfw b{display:block;font-weight:400;font-size:28px;line-height:27px;color:#8ef0dc}#enfw span{font-size:18px;color:#fff}#enfw.big{bottom:330px}#enfw.big b{font-size:56px;line-height:54px;color:#fff}#enfw.big span{font-size:24px;color:#ffb060}
#enfsay{position:absolute;left:50%;top:54px;transform:translateX(-50%);width:max-content;max-width:620px;padding:7px 22px;font-size:22px;line-height:1.15;text-align:center;color:#fff6dc;background:linear-gradient(90deg,transparent,rgba(18,14,16,.9) 16%,rgba(18,14,16,.9) 84%,transparent);opacity:0;transition:opacity .25s}#enfsay.on{opacity:1}#enfsay small{display:block;font-size:14px;color:#7ad8c8}#enfsay.low{top:auto;bottom:88px;font-size:26px}
#enfbars{position:absolute;inset:0;opacity:0;transition:opacity .5s}#enfbars.on{opacity:1}#enfbars::before,#enfbars::after{content:"";position:absolute;left:0;right:0;height:70px;background:#07060a}#enfbars::before{top:0}#enfbars::after{bottom:0}#enfbars span{position:absolute;right:24px;bottom:22px;z-index:1;font-size:17px;color:#b8aa8c}
#enfcard{position:absolute;left:0;right:0;top:56%;text-align:center;opacity:0;transition:opacity .5s;text-shadow:0 3px 0 #0b0a0b,0 0 22px #0b0a0b}#enfcard.on{opacity:1}#enfcard b{display:block;font-family:var(--head);font-weight:400;font-size:66px;line-height:66px;color:#e8fcf8}#enfcard i{font-style:normal;display:block;font-size:26px;color:#7ad8c8}#enfcard.lost b{color:#ff8a72}#enfcard.lost i{color:#e8b0a0}#enfcard.end{top:22%;padding:14px 0;background:linear-gradient(90deg,transparent,rgba(14,12,16,.82) 25%,rgba(14,12,16,.82) 75%,transparent)}
#enfcard table{margin:8px auto 0;border-spacing:18px 1px;font-size:21px;color:#e8d9b6}#enfcard td{text-align:left}#enfcard td+td{text-align:right}#enfcard tr.me td{color:#ffe08a}
#hud.enfcine>:not(#enfbars):not(#enfsay):not(#enfcard){visibility:hidden}#hud.enf #boss,#hud.enf #quest{display:none}#hud.enf #prompts{opacity:.4}`;
  let el = null; const keys = {}; const put = (k, node, v) => { if (keys[k] !== v) { keys[k] = v; node.innerHTML = v; } }, esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const cls = (n, c, v) => { if (n.classList.contains(c) !== !!v) n.classList.toggle(c, !!v); }, wid = (n, v) => { v = v.toFixed(2) + '%'; if (n.style.width !== v) n.style.width = v; };
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); const h = document.getElementById('hud'), mk = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; h.appendChild(d); return d; };
    el = { h, bars: mk('enfbars', '<span></span>'), box: mk('enf', `<div class="a"><div class="n">Salvage Enforcer<small>Keeper of the hidden hold</small></div><div class="h"><span class="hp"></span><span class="d"></span></div></div><div class="b"><b></b><i></i><s style="left:${ENFORCER.CFG.last * 100}%"></s><div></div></div>`), w: mk('enfw'), say: mk('enfsay'), card: mk('enfcard') };
    el.hp = el.box.querySelector('.hp'); el.falls = el.box.querySelector('.d'); el.lag = el.box.querySelector('.b b'); el.i = el.box.querySelector('.b i'); el.po = el.box.querySelector('.b div');
  }
  const table = (L) => `<table>${L.map((q, i) => `<tr class="${q[3] ? 'me' : ''}"><td>${i + 1}. ${esc(q[0])}</td><td>${q[4].toLocaleString('en')} damage</td><td>${q[1]}%</td><td>${q[2]} parried</td></tr>`).join('')}</table>`;
  function hud(here) {
    if (!el) { if (!here) return; build(); } const s = S(), e = here ? ENFORCER.boss() : null, cine = here && !!s.cine, card = here && (s.card || s.result), fight = here && ENCOUNTER.on;
    cls(el.h, 'enfcine', cine); cls(el.h, 'enf', fight); cls(el.bars, 'on', cine); if (cine) put('skip', el.bars.firstChild, G.skipKey() + ' to skip'); cls(el.box, 'on', e && fight && !cine);
    if (e && fight) { wid(el.i, 100 * max(0, e.hp) / e.maxHp); wid(el.lag, 100 * max(e.hp / e.maxHp, s.shown)); wid(el.po, 100 * max(0, min(1, e.poise / ENFORCER.CFG.poise))); put('hp', el.hp, `${max(0, Math.ceil(e.hp)).toLocaleString('en')} / ${e.maxHp.toLocaleString('en')}`); const F0 = ENFORCER.CFG.falls, f = min(F0, s.falls || 0); put('falls', el.falls, `Crew deaths ${f}/${F0}` + Array.from({ length: F0 }, (_, i) => `<b class="${i < f ? 'o' : ''}"></b>`).join('')); cls(el.falls, 'last', f === F0 - 1); }
    cls(el.w, 'on', here && s.warn && !cine); if (here && s.warn) { put('w', el.w, `<b>${esc(s.warn.name)}</b><span>${esc(s.warn.t)}</span>`); cls(el.w, 'big', s.warn.big); } cls(el.say, 'on', here && s.say); cls(el.say, 'low', cine); if (here && s.say) put('say', el.say, `<small>Salvage Enforcer</small>${esc(s.say.t)}`);
    cls(el.card, 'on', card); cls(el.card, 'end', here && !!s.result); cls(el.card, 'lost', here && !s.result && s.card && s.card.lost);
    if (card) put('card', el.card, s.result ? `<b>Enforcer defeated</b><i>Who did what</i>${table(s.result.crew)}` : s.card.lost ? '<b>Buried in the hold</b><i>The crew has fallen three times</i>' : '<b>Salvage Enforcer</b><i>Keeper of the hidden hold</i>');
  }
  const load = () => { pic('enforcer'); };
  // the face in the talk window
  function portrait() { const [sx, sy, w, h] = F().rects[anim('idle')[0]], c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const img = pic('enforcer'), paint = () => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, w, h, 0, 0, w * 3, h * 3); }; if (img.complete && img.width) paint(); else img.addEventListener('load', paint, { once: true }); return c; }
  return { init(g) { G = g; load(); }, show, ground, top, lens, screen, portrait, fallen };
})();
