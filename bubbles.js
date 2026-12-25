// Bubbles. A fixed pool, so there are never more than MAX: they leave the roots and the water, rise, drift, wobble and burst.
// Every picture is painted once, pixel by pixel, and reused. Only something to look at: no collision, nothing that counts for the game.
'use strict';
window.BUBBLES = (() => {
  const { sin, cos, hypot, atan2, floor, round, min, max, PI } = Math, MAX = 84, SIZES = [2, 3, 5, 8, 12, 18, 27, 40, 58], ART = new Map();
  const FILM = ['#c4fbff', '#bfe0ff', '#cfc8ff', '#f1c6ff', '#ffc9e2', '#fff0c0', '#cdffdf', '#b8fff2'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  // r = size, v = 0-2 a different film, f = 0-2 the shape while it wobbles (round, wide, tall)
  function art(r, v = 0, f = 0) {
    const key = r * 100 + v * 10 + f; let c = ART.get(key); if (c) return c; const R = r + 2, S = R * 2 + 1; c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), I = g.createImageData(S, S), D = I.data, q = r > 7 ? max(1, r * .035) : 0, rx = r + (f === 1 ? q : f === 2 ? -q : 0), ry = r - (f === 1 ? q : f === 2 ? -q : 0);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = ((x | 1) - R) / rx, Y = ((y | 1) - R) / ry, d = hypot(X, Y); if (d > 1) continue; const a = atan2(Y, X), edge = 1 - r ** -1 * (r > 7 ? 2 : 1.15), swirl = sin(X * 3.1 + v * 2 + sin(Y * 4 + v) * 1.3) * cos(Y * 2.6 - v);
      let h = floor(((a / PI + 1) * 3 + d * 2.4 + swirl * 1.5 + v * 2.7 + 16) % 8), al = .05 + .1 * d, C = FILM[h];
      if (r > 4) { al += max(0, (d - .55) / .45) ** 1.7 * .72; const low = max(0, X * .5 + Y * .75) * max(0, d - .25); al += low * .6; if (swirl > .45 && d < .85) al += .1; }
      if (d > edge) { al = r < 4 ? .72 : .8; if (X + Y < -.3) C = [255, 255, 255]; }
      if (r > 4) { const t = hypot(X + .42, Y + .46), u = abs2(a + 2.3); if (d > .6 && d < .8 && u < .34) { al = .95; C = [255, 255, 255]; } if (t < .1) { al = .95; C = [255, 255, 255]; } if (d > .7 && d < .82 && abs2(a - .85) < .2) { al = .7; C = [255, 255, 255]; } } else if (r > 2 && X < 0 && Y < 0 && d < .75 && d > .3) { al = .9; C = [255, 255, 255]; }
      const i = (y * S + x) * 4; D[i] = C[0]; D[i + 1] = C[1]; D[i + 2] = C[2]; D[i + 3] = round(min(1, al) * 10) / 10 * 255;
    }
    g.putImageData(I, 0, 0); ART.set(key, c); return c;
  }
  const abs2 = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return Math.abs(a); };
  // big ones breathe slowly, small ones do not change
  const shape = (r, t) => (r < 8 ? 0 : [0, 1, 0, 2][floor(t * (r > 20 ? 1.7 : 2.6)) & 3]);
  function put(g, x, y, r, v, t, alpha = 1) { const c = art(r, v, shape(r, t)); if (alpha < 1) g.globalAlpha = alpha; g.drawImage(c, round((x - r) / 2) * 2 - 2, round((y - r) / 2) * 2 - 2); if (alpha < 1) g.globalAlpha = 1; }

  const POOL = Array.from({ length: MAX }, () => ({ on: false })), NEAR = [0, 1, 2].map((i) => ({ x: i * 331 + 90, y: i * 197 + 60, r: [40, 58, 27][i], v: i, sp: 5 + i * 2 })); let last = 0, wait = 0, live = 0, pops = 0;
  const reset = () => { for (const b of POOL) b.on = false; live = 0; last = 0; };
  function born(x, y, r, z = 0) { const b = POOL.find((q) => !q.on); if (!b) return null; Object.assign(b, { on: true, x, y, z, r, v: floor(Math.random() * 3), t: Math.random() * 6, age: 0, life: 4 + Math.random() * 6 + r * .12, up: 26 - min(18, r * .55) + Math.random() * 8, sway: 3 + Math.random() * 7, w: .5 + Math.random() * .9, dx: (Math.random() - .5) * 7, pop: 0, hit: 0 }); live++; return b; }
  // springs = where they are born: [[x, y, biggest size]]. bodies = who can touch them
  function tick(now, cx, cy, VW, VH, springs, bodies) {
    const dt = min(.05, last ? (now - last) / 1000 : 0); last = now; wait -= dt;
    if (wait <= 0 && springs.length) { wait = .09; for (let k = 0; k < 6; k++) { const s = springs[floor(Math.random() * springs.length)]; if (s[0] < cx - 70 || s[0] > cx + VW + 70 || s[1] < cy - 40 || s[1] > cy + VH + 130) continue; const u = Math.random(), top = SIZES.findIndex((q) => q >= s[2]); born(s[0] + (Math.random() - .5) * 26, s[1] + (Math.random() - .5) * 12, SIZES[floor(u * u * u * (top + 1))]); break; } }
    for (const b of POOL) { if (!b.on) continue; if (b.pop) { b.pop += dt; if (b.pop > .28) { b.on = false; live--; } continue; } b.age += dt; b.t += dt; b.z += b.up * dt * min(1, b.age * 1.5); b.x += b.dx * dt; b.hit = max(0, b.hit - dt);
      if (b.age > b.life || b.x < cx - 160 || b.x > cx + VW + 160 || b.z > 420) { b.pop = .001; continue; }
      for (const p of bodies) { const X = b.x + sin(b.t * b.w) * b.sway, d = hypot(X - p.x, b.y - b.z - (p.y - 22)); if (d < b.r + 11 && Math.abs(b.y - p.y) < 26 + b.r) { if (b.r < 12) { b.pop = .001; pops++; } else { b.dx += (X - p.x) * .7; b.dx = max(-30, min(30, b.dx)); b.hit = .4; } } } }
  }
  // back = those born behind the line of the pirate's feet are drawn with the scenery by game.js; here all of them, after the bodies: they are glass, everything shows through
  function draw(g, cx, cy, VW, VH) {
    for (const b of POOL) { if (!b.on) continue; const x = b.x + sin(b.t * b.w) * b.sway, y = b.y - b.z; if (x < cx - 60 || x > cx + VW + 60 || y < cy - 60 || y > cy + VH + 60) continue;
      if (b.pop) { const k = b.pop / .28, n = b.r > 6 ? 8 : 5; g.globalAlpha = 1 - k; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + b.v, l = b.r * (.9 + k * .7) + 1; g.fillStyle = i % 2 ? '#ffffff' : '#c8f4ff'; g.fillRect(round((x + cos(a) * l) / 2) * 2, round((y + sin(a) * l) / 2) * 2, 2, 2); } g.globalAlpha = 1; continue; }
      put(g, x, y, b.r, b.v, b.hit > 0 ? b.t * 5 : b.t, min(1, b.age * 3) * (b.r > 20 ? .7 : .9)); }
  }
  // the closest ones, between you and the camera: they slide faster than the ground and vanish near the middle, where the fight is
  function front(g, cx, cy, VW, VH, now) { for (const b of NEAR) { const W = VW + 260, H = VH + 260, x = (((b.x - cx * 1.3 + sin(now / 1900 + b.v) * 14) % W) + W) % W - 130, y = (((b.y - cy * 1.3 - now / 1000 * b.sp) % H) + H) % H - 130, d = hypot((x - VW / 2) / 1.5, y - VH / 2), a = min(.42, max(0, (d - 125) / 150)); if (a > .03) put(g, x, y, b.r, b.v, now / 1000 + b.v, a); } }
  return { MAX, SIZES, art, put, born, tick, draw, front, reset, get live() { return live; }, get pops() { return pops; } };
})();
