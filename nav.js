// Mare dei Sogni: how enemies find their way. Works on any place of places.js; it knows nothing about combat.
// One field answers for everybody: for a goal (a pirate, a spot where somebody was seen, a home) it holds the distance of every tile, walking around walls,
// roots, water, ledges and objects. Each enemy only looks which tile near it is closer. Fields are kept and shared until the goal changes tile or the place changes.
'use strict';
window.NAV = (() => {
  const TS = 16, R = 7.4, FAR = 65535, SIDE = 10, DIAG = 14, NEARWALL = 7, KEEP = 14, LONG = 900; // R = the body the paths are made for · NEARWALL = extra cost next to something solid · LONG = the longest road worth walking (10 = one tile)
  const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const { floor, hypot, min, max } = Math;
  let G = null, fields = null; const GRIDS = [null, null], stats = { grids: 0, fields: 0, steps: 0, ms: 0 };

  // the ground as a walker sees it. links = one bit for each of the eight ways out of a tile
  // big = for bodies wider than R (captains, giants): passages of a single tile are closed to them
  function build(P, obstacles, big) {
    const { w, h } = P, n = w * h, ok = new Uint8Array(n), links = new Uint8Array(n), rim = new Uint8Array(n), mid = (i) => [(i % w) * TS + 8, floor(i / w) * TS + 8];
    for (let i = 0; i < n; i++) { const [x, y] = mid(i); ok[i] = big ? [0, -.8, .8].reduce((b, s, j) => b | (PLACES.body(P, x + s, y, x + s, y, 8.05) ? 1 << j : 0), 0) : PLACES.body(P, x, y, x, y, R) ? 1 : 0; } // big: the bits say if it stands in the middle, a hair to the left, a hair to the right
    for (const o of obstacles) { const q = o.r + R, x0 = max(0, floor((o.x - q) / TS)), x1 = min(w - 1, floor((o.x + q) / TS)), y0 = max(0, floor((o.y - q) / TS)), y1 = min(h - 1, floor((o.y + q) / TS)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (hypot(x * TS + 8 - o.x, (y * TS + 8 - o.y) * 1.4) < q) ok[y * w + x] = 0; }
    const can = (i, x, y, k) => { const X = x + D8[k][0], Y = y + D8[k][1]; if (X < 0 || Y < 0 || X >= w || Y >= h || !ok[Y * w + X] || (big && !D8[k][0] && !(ok[i] & ok[Y * w + X]))) return false; return PLACES.join(P, x * TS + 8, y * TS + 8, X * TS + 8, Y * TS + 8); };
    for (let i = 0; i < n; i++) { if (!ok[i]) continue; const x = i % w, y = floor(i / w); let b = 0; for (let k = 0; k < 8; k += 2) if (can(i, x, y, k)) b |= 1 << k; links[i] = b; }
    for (let i = 0; i < n; i++) { if (!ok[i]) continue; let b = links[i]; if ((b & 85) !== 85) rim[i] = 1; for (let k = 1; k < 8; k += 2) { const a = k - 1, c = (k + 1) & 7, [ax, ay] = D8[a], [cx, cy] = D8[c]; if (b & (1 << a) && b & (1 << c) && links[i + ay * w + ax] & (1 << c) && links[i + cy * w + cx] & (1 << a)) b |= 1 << k; } links[i] = b; } // a corner is cut only when both ways around it are free
    stats.grids++; return { P, w, h, n, ok, links, rim, count: obstacles.length, obstacles, fields: new Map() };
  }
  function use(P, obstacles, r = R) { const k = r > 7.5 ? 1 : 0, g = GRIDS[k]; if (!g || g.P !== P || g.count !== obstacles.length || g.obstacles !== obstacles) GRIDS[k] = build(P, obstacles, k); G = GRIDS[k]; fields = G.fields; return G; } // something broke or grew back: the ground is read again
  const tileOf = (x, y) => { const X = floor(x / TS), Y = floor(y / TS); return X < 0 || Y < 0 || X >= G.w || Y >= G.h ? -1 : Y * G.w + X; };
  // the walkable tile a body belongs to: its own, or the closest one it can step onto
  function snap(x, y) { const i = tileOf(x, y); if (i >= 0 && G.ok[i]) return i; let best = -1, bd = 1e9; const X = floor(x / TS), Y = floor(y / TS); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = X + a, v = Y + b; if (u < 0 || v < 0 || u >= G.w || v >= G.h || !G.ok[v * G.w + u]) continue; const d = hypot(u * TS + 8 - x, v * TS + 8 - y); if (d < bd && PLACES.reach(G.P, x, y, u * TS + 8, v * TS + 8, true) === 1) { bd = d; best = v * G.w + u; } } return best; }

  // Dijkstra with small whole numbers: tiles wait in 32 baskets, one for each distance, so nothing has to be sorted
  const baskets = Array.from({ length: 32 }, () => []);
  function field(goal) {
    let F = fields.get(goal); if (F) { fields.delete(goal); fields.set(goal, F); return F; } const t0 = performance.now(), { w, links, rim, n } = G;
    if (fields.size >= KEEP) { const old = fields.keys().next().value; F = fields.get(old); fields.delete(old); } F = F && F.length === n ? F : new Uint16Array(n); F.fill(FAR); F[goal] = 0; for (const b of baskets) b.length = 0; baskets[0].push(goal);
    for (let d = 0, idle = 0; idle < 32 && d <= LONG; d++) { const B = baskets[d & 31]; if (!B.length) { idle++; continue; } idle = 0; while (B.length) { const i = B.pop(); if (F[i] !== d) continue; const b = links[i]; for (let k = 0; k < 8; k++) if (b & (1 << k)) { const j = i + D8[k][1] * w + D8[k][0], c = d + (k & 1 ? DIAG : SIDE) + (rim[j] ? NEARWALL : 0); if (c < F[j]) { F[j] = c; baskets[c & 31].push(j); } } } }
    fields.set(goal, F); stats.fields++; stats.ms += performance.now() - t0; return F;
  }
  // can a body walk straight from a to b? Two parallel lines as wide as its shoulders, and no object in between
  function wide(ax, ay, bx, by, r = R) {
    const d = hypot(bx - ax, by - ay); if (d < 1) return true; const nx = -(by - ay) / d * (r + .05), ny = (bx - ax) / d * (r + .05);
    for (const s of [0, 1, -1]) if (PLACES.reach(G.P, ax + nx * s, ay + ny * s, bx + nx * s, by + ny * s) < 1) return false;
    for (const o of G.obstacles) { const u = max(0, min(1, ((o.x - ax) * (bx - ax) + (o.y - ay) * (by - ay)) / (d * d))); if (hypot(ax + (bx - ax) * u - o.x, (ay + (by - ay) * u - o.y) * 1.4) < o.r + r - 1) return false; } return true;
  }
  // how far it is on foot, in pixels. Infinity = there is no road
  function road(x, y, gx, gy) { const a = snap(x, y), g = snap(gx, gy); if (a < 0 || g < 0) return Infinity; const v = field(g)[a]; return v === FAR ? Infinity : v / SIDE * TS; }
  // the point of a tile to aim at: its middle, a hair away from what is solid beside it for bodies wider than the paths
  function spot(i, r = R) { const b = G.links[i], m = r > R ? r - R + .3 : 0; return { x: (i % G.w) * TS + 8 - (b & 1 ? 0 : m) + (b & 16 ? 0 : m), y: floor(i / G.w) * TS + 8 }; }
  // where to walk now to get from (x, y) to (gx, gy): a point in a free straight line, or null when there is no road. plain = one tile at a time, for whoever got stuck
  function next(x, y, gx, gy, r, plain) {
    stats.steps++; if (!plain && wide(x, y, gx, gy, r)) return { x: gx, y: gy, straight: true };
    const a = snap(x, y), g = snap(gx, gy); if (a < 0 || g < 0) return null; const F = field(g), { w, links } = G; if (F[a] === FAR) return null; if (a === g) return { x: gx, y: gy, straight: true };
    let i = a, best = null; for (let s = 0; s < (plain ? 1 : 9) && i !== g; s++) { let k0 = -1, v = F[i]; for (let k = 0; k < 8; k++) if (links[i] & (1 << k)) { const q = F[i + D8[k][1] * w + D8[k][0]]; if (q < v) { v = q; k0 = k; } } if (k0 < 0) break; i += D8[k0][1] * w + D8[k0][0]; const p = spot(i, r); if (!best || wide(x, y, p.x, p.y, r)) best = p; else break; }
    return best && { ...best, straight: false };
  }
  return { use, forget: () => { GRIDS[0] = GRIDS[1] = null; } /* something has been moved: same number of things, another map */, next, road, wide, snap, field, stats, FAR, get grid() { return G; }, get kept() { return GRIDS.reduce((n, g) => n + (g ? g.fields.size : 0), 0); } };
})();
