// Mare dei Sogni — what an ordinary blow leaves in the air: the cut of a blade, the push of a thrust, a ball, sparks and dust, the mark on whoever you are watching.
// Solid cells of 2x2 pixels, in a few tones. Something that goes away gets smaller, thinner or full of holes: it never becomes see-through (see ART-STYLE.md). Nothing here decides what is hit.
'use strict';
window.STRIKE = (() => {
  const R = Math.round, F = Math.floor, { sin, cos, max, min, abs, PI } = Math, MIX = new Map(), WHITE = '#fffff0', INK = '#08060a';
  const mix = (a, b, k) => { const n = a + b + k; let c = MIX.get(n); if (!c) { if (a[0] !== '#' || a.length !== 7) return a; if (MIX.size > 800) MIX.clear(); MIX.set(n, c = WEAR.mix(a, b, k)); } return c; };
  const cell = (g, x, y, c, w = 1, h = w) => { g.fillStyle = c; g.fillRect(F(x / 2) * 2, F(y / 2) * 2, w * 2, h * 2); };
  // the way of a blade from a0 to a1. The tail is thin, the head thick; when it fades the tail runs after the head. Seen from above, so it is a little flat
  function cut(g, x, y, r, a0, a1, dirn, blunt, col, fade) {
    const n = max(4, F(abs(a1 - a0) * r / 1.2)), T = blunt ? 4 : 5, dark = mix(col, '#1c1650', .55), from = (1 - fade) * .92; g.globalAlpha = 1;
    for (let i = 0; i <= n; i++) { const th = i / n; if (th < from) continue; const v = (th - from) / max(.05, 1 - from), a = dirn > 0 ? a0 + (a1 - a0) * th : a1 - (a1 - a0) * th, w = max(1, R(T * v ** .8 * (th > .93 ? .6 : 1) * (.45 + .55 * fade))), c = cos(a), s = sin(a) * .78;
      for (let d = 0; d < w; d++) { const q = r - d * 2; cell(g, x + c * q, y + s * q, d === 0 ? (v < .3 ? dark : WHITE) : d < w - 1 && v > .45 ? col : d === w - 1 ? dark : col); } }
    if (fade === 1) { const a = dirn > 0 ? a1 : a0, c = cos(a), s = sin(a) * .78; cell(g, x + c * r, y + s * r - 2, WHITE, 1, 3); cell(g, x + c * r - 2, y + s * r, WHITE, 3, 1); }
  }
  // straight ahead: a wedge of air from d0 to d1
  function thrust(g, x, y, a, d0, d1, blunt, col, fade) {
    const c = cos(a), s = sin(a), dark = mix(col, '#1c1650', .5), W = blunt ? 3 : 2, a0 = d0 + (d1 - d0) * (1 - fade) * .8; g.globalAlpha = 1;
    for (let d = a0; d <= d1; d += 1) { const k = (d - a0) / max(1, d1 - a0), w = W * k * fade; for (let e = -w; e <= w; e += .5) { const m = abs(e) > w - .8; cell(g, x + c * d - s * e * 2, y + s * d + c * e * 2, m && w > 1 ? dark : abs(e) < 1 && k > .4 ? WHITE : col); } if (w < .5) cell(g, x + c * d, y + s * d, dark); }
    if (fade === 1) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const d = d1 - 4 - i * 2.4, w = W + 2 + i * .8; cell(g, x + c * d - s * e * w * 2, y + s * d + c * e * w * 2, i ? col : WHITE); }
  }
  // sparks, blood, crumbs and smoke. They come from everywhere with { x, y, c, t, life, smoke }
  function bit(g, q) {
    const k = q.t / q.life; if (k >= 1) return; g.globalAlpha = 1; let c = q.c; if (c[0] === 'r') c = solid(c);
    if (q.smoke) { const w = max(1, R((3 + q.t * 4) * (k < .6 ? 1 : (1 - k) / .4))); cell(g, q.x - w, q.y - w + 2, c, w, max(1, w - 1)); if (w > 2) { cell(g, q.x - w + 2, q.y - w, c, w - 2, 1); cell(g, q.x - w + 2, q.y - w + 2, mix(c, '#fffff0', .35), max(1, w - 3), 1); cell(g, q.x - w + 2, q.y + w - 2, mix(c, '#40305a', .3), w - 2, 1); } return; }
    if (k > .75 && F(q.t * 60) % 2) return; cell(g, q.x, q.y, k < .25 ? mix(c, '#fffff0', .5) : c); const v = abs(q.vx || 0) + abs(q.vy || 0); if (k < .5 && v > 45) { const n = 2 / Math.hypot(q.vx, q.vy); cell(g, q.x - q.vx * n, q.y - q.vy * n, c); }
  }
  const FULL = new Map(), solid = (c) => { let q = FULL.get(c); if (!q) { const v = c.match(/[\d.]+/g).map(Number); q = '#' + v.slice(0, 3).map((n) => min(255, R(n)).toString(16).padStart(2, '0')).join(''); if (FULL.size > 200) FULL.clear(); FULL.set(c, q); } return q; };
  // the ball of a pistol, a rifle or a slingshot
  function ball(g, pr) { const v = Math.hypot(pr.vx, pr.vy) || 1, c = pr.vx / v, s = pr.vy / v, stone = pr.kind === 'slingshot'; g.globalAlpha = 1; if (stone) { cell(g, pr.x - 2, pr.y, '#4a4652', 3, 1); cell(g, pr.x, pr.y - 2, '#4a4652', 1, 3); cell(g, pr.x, pr.y, '#c8c4cc'); return; } for (let i = 1; i < 6; i++) cell(g, pr.x - c * i * 3, pr.y - s * i * 3, i < 2 ? '#fff0a0' : i < 4 ? '#f8b040' : '#c86428'); cell(g, pr.x, pr.y, WHITE); cell(g, pr.x + c * 2, pr.y + s * 2, '#fff0a0'); }
  // a circle that opens. It is full at first, then it breaks
  function ring(g, x, y, r, flat, c, k) { if (r < 2) return; if (c[0] === 'r') c = solid(c); const n = R(r * 3.4), w = k < .35 ? 3 : k < .7 ? 2 : 1, hi = mix(c, '#fffff0', .5); for (let i = 0; i < n; i++) { if (k > .6 && i % 9 > 9 * (1.25 - k) + 1) continue; const a = i / n * PI * 2; for (let d = 0; d < w; d++) cell(g, x + cos(a) * (r - d * 2), y + sin(a) * (r - d * 2) * flat, d ? c : hi); } }
  // four corners around the one you are watching
  function aim(g, x, y, now) { const k = 14 + (F(now / 260) % 2) * 2; g.globalAlpha = 1; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = F(x / 2) * 2 + a * k, Y = F(y / 2) * 2 + b * k; g.fillStyle = INK; g.fillRect(X - 2 + (a < 0 ? 0 : -4), Y - 2, 10, 6); g.fillRect(X - 2, Y - 2 + (b < 0 ? 0 : -4), 6, 10); g.fillStyle = '#f8d048'; g.fillRect(X + (a < 0 ? 0 : -4), Y, 6, 2); g.fillRect(X, Y + (b < 0 ? 0 : -4), 2, 6); } }
  return { cut, thrust, bit, ball, ring, aim, cell, mix, solid };
})();
