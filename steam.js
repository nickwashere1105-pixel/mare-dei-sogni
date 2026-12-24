// Mare dei Sogni — steam of Gear 2. Every puff is a small pixel cloud with its own position, speed, life and frames:
// it grows, rises, drifts and breaks up into holes. The clouds are painted once at start; playing them costs one drawImage each.
'use strict';
window.STEAM = (() => {
  const MAX = 130, POOL = Array.from({ length: MAX }, () => ({ on: false })), rnd = (a, b) => a + Math.random() * (b - a);
  const INK = [['#ffffff', '#ead6de', '#b58c9c'], ['#ffe9e4', '#eea39a', '#b4504a'], ['#e6dcc0', '#bcab84', '#84704c']]; // white steam, red steam, dust of the ground: light, shade, line
  const FRAMES = 6, KINDS = 4, SHEET = {};
  // one cloud: a few overlapping circles, shaded below, with a curl inside the bigger ones; the last frames are eaten from the middle
  function paint(size, kind, f, ink) {
    const n = size + 6, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = []; let s = kind * 7919 + size * 31 + 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), grow = [.55, .8, 1, 1, .95, .8][f], B = [];
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = i ? size * .27 * r() + size * .08 : 0; B.push([n / 2 + Math.cos(a) * d * grow, n / 2 + Math.sin(a) * d * .8 * grow, size * (i ? .17 + r() * .12 : .29) * grow]); }
    const holes = f < 4 ? [] : [0, 1, 2].map(() => [n / 2 + (r() - .5) * size * .7, n / 2 + (r() - .5) * size * .6, size * (.07 + (f - 3) * .07)]);
    const inside = (px, py) => B.some((b) => Math.hypot(px + .5 - b[0], py + .5 - b[1]) < b[2]) && !holes.some((h) => Math.hypot(px + .5 - h[0], py + .5 - h[1]) < h[2]);
    for (let y = 0; y < n; y++) for (let X = 0; X < n; X++) g[y * n + X] = inside(X, y);
    const at = (X, y) => X >= 0 && y >= 0 && X < n && y < n && g[y * n + X];
    for (let y = 0; y < n; y++) for (let X = 0; X < n; X++) { if (at(X, y)) { x.fillStyle = !at(X, y + 1) || !at(X + 1, y + 1) || (size > 9 && !at(X + 1, y + 2)) ? ink[1] : ink[0]; x.fillRect(X, y, 1, 1); } else if (size > 8 && (at(X - 1, y) || at(X + 1, y) || at(X, y - 1) || at(X, y + 1))) { x.fillStyle = ink[2]; x.fillRect(X, y, 1, 1); } }
    if (size > 10 && f > 0 && f < 4) { x.fillStyle = ink[2]; const q = Math.round(n / 2), d = kind % 2 ? 1 : -1; for (const [a, b] of [[0, 0], [1, 0], [2, 1], [2, 2], [1, 3], [0, 3], [-1, 2]]) if (at(q + a * d, q + b - 1)) x.fillRect(q + a * d, q + b - 1, 1, 1); }
    return c;
  }
  const SIZES = [6, 9, 13, 18]; for (const z of SIZES) for (let k = 0; k < KINDS; k++) for (let f = 0; f < FRAMES; f++) for (let i = 0; i < 3; i++) SHEET[`${z}.${k}.${f}.${i}`] = paint(z, k, f, INK[i]);

  let next = 0, count = 0;
  // z = height above the ground; front = drawn over the pirate
  function puff(x, y, z, o = {}) { let q = null; for (let i = 0; i < MAX; i++) { const c = POOL[(next + i) % MAX]; if (!c.on) { q = c; next = (next + i + 1) % MAX; break; } } if (!q) return; count++; Object.assign(q, { on: true, x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz ?? rnd(14, 26), t: 0, life: o.life || rnd(.55, .95), size: o.size || 9, kind: Math.floor(Math.random() * KINDS), red: o.dust ? 2 : o.red ? 1 : 0, front: o.front ? 1 : 0, w: rnd(0, 6.28), a: o.a || .92 }); }
  // a burst: a ring of clouds running outward
  function burst(x, y, z, n = 12, power = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.25, .25), v = rnd(38, 74) * power; puff(x + Math.cos(a) * 5, y + Math.sin(a) * 3, z + rnd(-6, 8), { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, vz: rnd(6, 30) * power, size: SIZES[1 + Math.floor(Math.random() * 3)], red: i % 3 === 0, front: Math.sin(a) > .5 && z < 22, life: rnd(.4, .75) }); } }
  // dust rolling away on the ground, and a jet of air
  function dust(x, y, n = 8, power = 1, behind = false) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.3, .3), v = rnd(30, 70) * power; puff(x + Math.cos(a) * 5, y + Math.sin(a) * 3, 3, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: rnd(4, 15), size: SIZES[1 + Math.floor(Math.random() * 3)], dust: 1, front: !behind && Math.sin(a) > .2, life: rnd(.4, .8) }); } }
  function air(x, y, z, a, n = 5) { for (let i = 0; i < n; i++) puff(x, y, z, { vx: Math.cos(a + rnd(-.5, .5)) * rnd(40, 95), vy: Math.sin(a) * 20, vz: rnd(-12, 24), size: SIZES[Math.floor(Math.random() * 2)], life: rnd(.25, .5) }); }
  // a ring of white steam, without the red of Gear 2
  function whiff(x, y, z, n = 8, power = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.3, .3), v = rnd(34, 70) * power; puff(x + Math.cos(a) * 9, y + Math.sin(a) * 4, z + rnd(-8, 8), { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: rnd(2, 24), size: SIZES[1 + Math.floor(Math.random() * 3)], front: Math.sin(a) > .4, life: rnd(.35, .7) }); } }
  // where a body steams: shoulders, neck, forearms, back. rate = clouds per second
  const SPOTS = [[-6, 27], [6, 27], [0, 35], [-9, 19], [9, 19], [0, 22]];
  function emit(p, S, dt, rate, white) { p.steam = (p.steam || 0) + dt * rate * (.6 + Math.random() * .8); while (p.steam > 1) { p.steam -= 1; const [sx, sz] = SPOTS[Math.floor(Math.random() * SPOTS.length)], big = Math.random(), over = sz < 25 && sx && rate < 30 && Math.random() < .4; puff(p.x + (sx + rnd(-2, 2)) * S, p.y + rnd(-1, 1), (sz + rnd(-2, 3)) * S, { vx: sx * rnd(.6, 1.8) - (p.vx || 0) * .22, vy: -(p.vy || 0) * .22, size: big > .82 ? 13 : big > .4 ? 9 : 6, red: !white && Math.random() < .3, front: over, a: .85, vz: over ? 9 : undefined, life: over ? .42 : undefined }); } }
  function tick(dt) { if (!count) return; for (const q of POOL) { if (!q.on) continue; q.t += dt; if (q.t >= q.life) { q.on = false; count--; continue; } const d = Math.exp(-dt * 2.6); q.vx *= d; q.vy *= d; q.x += (q.vx + Math.sin(q.t * 5 + q.w) * 5) * dt; q.y += q.vy * dt; q.z += q.vz * dt; } }
  function draw(g, front) { if (!count) return; for (const q of POOL) { if (!q.on || q.front !== front) continue; const k = q.t / q.life, c = SHEET[`${q.size}.${q.kind}.${Math.min(FRAMES - 1, Math.floor(k * FRAMES))}.${q.red}`]; g.globalAlpha = q.a * (k < .6 ? 1 : k < .8 ? .75 : .45) * (front ? .8 : 1); g.drawImage(c, Math.round(q.x - c.width / 2), Math.round(q.y - q.z - c.height / 2)); } g.globalAlpha = 1; }
  return { puff, whiff, burst, dust, air, emit, tick, draw, clear: () => { for (const q of POOL) q.on = false; count = 0; }, get count() { return count; } };
})();
