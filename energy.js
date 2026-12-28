// Mare dei Sogni: energy in the world's own big pixels, for attack effects. Fire, lightning, Haki, light: ragged bodies in flat
// banded colours, no glows and no see-through. Taken from the Azure Dragon's effects (azure.js, dragon.js), which Nick holds up as the standard.
// How: field(cam, x0, y0, x1, y1, t) opens a patch of the world, blob() and arc() pour heat into it, paint(g, palette) lays it down.
'use strict';
window.ENERGY = (() => {
  const { sin: S_, cos: C_, floor, ceil, round, sqrt, hypot, abs, max, min, PI } = Math, TAU = PI * 2, lerp = (a, b, k) => a + (b - a) * k;
  const rnd = (n) => { const v = S_(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  function pfill(g, pts, col) { let lo = 1e9, hi = -1e9; for (const q of pts) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); } g.fillStyle = col; for (let y = 2 * Math.round(lo / 2); y <= hi; y += 2) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + 1) !== (b[1] <= y + 1)) xs.push(a[0] + (b[0] - a[0]) * (y + 1 - a[1]) / (b[1] - a[1])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(2 * Math.round(xs[i] / 2), y, Math.max(2, 2 * Math.round((xs[i + 1] - xs[i]) / 2)), 2); } }
  // ----- fire in the world's own big pixels: heat is painted into a small picture (one cell = one big pixel), then banded into flat colours. No glows, no see-through -----
  const fb = document.createElement('canvas'), F32 = (c) => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0, HOT = ['#5a0f08', '#c22f10', '#ff7a1a', '#ffc83c', '#fff3b0', '#fffbe6'].map(F32), SOOT = ['#1c0e0c', '#2a1a18', '#4c322c', '#70503f'].map(F32), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const NT = Float32Array.from({ length: 4096 }, (_, i) => rnd(i * 1.37 + 11.7));
  const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, a = NT[(Y & 63) * 64 + (X & 63)], b = NT[(Y & 63) * 64 + (X + 1 & 63)], c = NT[(Y + 1 & 63) * 64 + (X & 63)], d = NT[(Y + 1 & 63) * 64 + (X + 1 & 63)]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const FD = { x: 0, y: 0, w: 0, h: 0, heat: null, soot: null, n: null };
  // the part of the world between these corners that is on the screen
  function field(cam, x0, y0, x1, y1, t) { x0 = Math.floor(Math.max(x0, cam[0] - 8) / 2); y0 = Math.floor(Math.max(y0, cam[1] - 8) / 2); x1 = Math.ceil(Math.min(x1, cam[0] + 648) / 2); y1 = Math.ceil(Math.min(y1, cam[1] + 368) / 2); const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return false; FD.x = x0; FD.y = y0; FD.w = w; FD.h = h; const N = w * h; if (!FD.heat || FD.heat.length < N) { FD.heat = new Float32Array(N); FD.soot = new Uint8Array(N); FD.n = new Float32Array(N); } FD.heat.fill(0, 0, N); FD.soot.fill(0, 0, N);
    // one boil for the whole picture, climbing
    const s = t * 9; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x0 + i, Y = y0 + j; FD.n[j * w + i] = vn(X * .13, Y * .13 + s) * .65 + vn(X * .34 + 9, Y * .34 + s * 1.9) * .35 - .5; } return true; }
  // a ragged lump of fire (soot = 0) or of smoke (soot = 1-4)
  function blob(x, y, rx, ry, heat, wob = 1.3, soot = 0, thin = 0) { if (rx < 2 || ry < 2 || (!soot && heat <= .05)) return; const cx = x / 2 - FD.x, cy = y / 2 - FD.y, a = rx / 2, b = ry / 2, g = 1 + wob * .5, x0 = Math.max(0, Math.floor(cx - a * g)), x1 = Math.min(FD.w - 1, Math.ceil(cx + a * g)), y0 = Math.max(0, Math.floor(cy - b * g)), y1 = Math.min(FD.h - 1, Math.ceil(cy + b * g));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const k = j * FD.w + i, u = (i + .5 - cx) / a, v = (j + .5 - cy) / b, q = 1 - Math.sqrt(u * u + v * v) + FD.n[k] * wob; if (q <= 0) continue; if (soot) { if (FD.n[k] + .5 > thin) FD.soot[k] = q < .12 ? 1 : soot; } else { const H = heat * (q > .7 ? 1 : .3 + q); if (H > FD.heat[k]) FD.heat[k] = H; } } }
  function paint(g, hot = HOT) { const { w, h } = FD; if (fb.width < w || fb.height < h) { fb.width = Math.max(fb.width, w); fb.height = Math.max(fb.height, h); } const c = fb.getContext('2d'), im = c.createImageData(w, h), px = new Uint32Array(im.data.buffer);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, H = FD.heat[k]; if (H > 0) { const v = H + (BAY[((j + FD.y) & 3) * 4 + ((i + FD.x) & 3)] / 16 - .47) * .07; if (v > .1) { px[k] = hot[v > .9 ? 5 : v > .74 ? 4 : v > .57 ? 3 : v > .4 ? 2 : v > .23 ? 1 : 0]; continue; } } if (FD.soot[k]) px[k] = SOOT[FD.soot[k] - 1]; }
    c.putImageData(im, 0, 0); const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(fb, 0, 0, w, h, FD.x * 2, FD.y * 2, w * 2, h * 2); g.imageSmoothingEnabled = sm; }
  // the flash of a blow drawn like a page of the comic: jagged rays out of the point
  function burst(g, x, y, bg, ray, W, H, seed) { g.fillStyle = bg; g.fillRect(W - 20, H - 20, 680, 400); for (let i = 0; i < 26; i++) { const a = (i + rnd(seed + i) * .7) / 26 * TAU, w = .025 + .05 * rnd(seed + i + 40), r = 34 + 60 * rnd(seed + i + 80); pfill(g, [[x + C_(a) * r, y + S_(a) * r], [x + C_(a - w) * 520, y + S_(a - w) * 520], [x + C_(a + w) * 520, y + S_(a + w) * 520]], ray); } }
  // six colours from the ragged edge of a body to its heart
  const palette = (list) => list.map(F32);
  // a stroke of lightning through the points [x, y, thickness]: a chain of lumps, so it melts into whatever it touches
  function arc(pts, heat) { for (let i = 1; i < pts.length; i++) { const [x0, y0, r0] = pts[i - 1], [x1, y1, r1] = pts[i], m = ceil(hypot(x1 - x0, y1 - y0) / 4) || 1; for (let q = 0; q <= m; q++) { const X = lerp(x0, x1, q / m), Y = lerp(y0, y1, q / m), r = max(2.4, lerp(r0, r1, q / m)); blob(X, Y, r * 1.7, r * 1.7, .55 * heat, .7); blob(X, Y, r, r, .84 * heat, .4); if (r > 4) blob(X, Y, r * .5, r * .5, 1.12 * heat, .25); } } }
  // a jagged path from a to b that writhes without jumping, r0 thick at a, r1 at b
  const tri = (v) => abs((((v % 1) + 1) % 1) * 4 - 2) - 1;
  function bolt(a, b, T, seed, amp, r0, r1) { const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, cx = (b[0] - a[0]) / L, cy = (b[1] - a[1]) / L, n = max(3, round(L / 9)), pts = []; for (let i = 0; i <= n; i++) { const u = i / n, f = L * u, s = (tri(f / 52 - T * 3 + seed) + tri(f / 23 - T * 7 + seed * 3) * .45) * amp * S_(PI * min(.97, .03 + u * .94)); pts.push([a[0] + cx * f - cy * s, a[1] + cy * f + cx * s, lerp(r0, r1, u)]); } return pts; }
  return { field, blob, paint, burst, pfill, palette, arc, bolt };
})();
