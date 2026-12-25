// Mare dei Sogni: the people of the streets. Where each one is, and what they do when somebody fights near them.
// They are only pictures: nobody can hit them, they stop nobody, enemies and paths ignore them. Every player sees their fears on their own screen.
// Calm people walk by the clock, so everybody in a room sees them in the same spot. Scared people leave their walk, and come back to it by the way they ran.
'use strict';
window.FOLK = (() => {
  const { hypot, atan2, cos, sin, min, max, PI } = Math;
  // close = everybody gets away from here · near = the fearful run, the others are startled · far = the curious turn to look
  // calm = seconds without danger before they relax · hide = seconds they stay indoors at least · door = how far they can see an open door · think = seconds between two looks around
  const CONFIG = { close: 52, near: 112, far: 190, calm: 3.2, hide: 5, door: 150, think: .25, run: 78, back: 44, most: 230 };
  // what each one is like: always the same person. 0 brave, 1 curious, 2 fearful
  const nerve = (f) => (f.keeper ? 0 : [2, 1, 0, 2, 1][(f.id * 7 + f.id % 3) % 5]);
  const stats = { looks: 0, running: 0, hidden: 0 };

  // the walk: back and forth between two points, by the clock
  function walk(f, now = Date.now()) {
    const L = hypot(f.b.x - f.a.x, f.b.y - f.a.y), T = now / 1000 + f.id * 7.3; let x = f.a.x, y = f.a.y, a = f.id % 3 ? PI / 2 : f.id % 2 ? 0 : PI, on = false; if (f.keeper) a = f.turn ?? PI / 2;
    if (L > 8) { const go = L / f.pace, rest = 2 + f.id % 4, C = T % (2 * (go + rest)), out = C < go + rest, u = out ? C : C - go - rest; on = u < go; const k = min(1, u / go), q = out ? k : 1 - k; x += (f.b.x - f.a.x) * q; y += (f.b.y - f.a.y) * q; if (on) a = atan2(f.b.y - f.a.y, f.b.x - f.a.x) + (out ? 0 : PI); }
    return { x, y, a, walk: on, t: on ? T * 700 : T * 1000 };
  }

  // ================= fear =================
  // f.m = null while calm, otherwise { s: look | run | hide | back, x, y, a, t, safe, trail, door }
  const free = (P, ax, ay, x, y) => PLACES.body(P, ax, ay, x, y, 6) && P.obstacles.every((o) => o.gone || hypot(x - o.x, (y - o.y) * 1.4) > o.r + 6);
  // danger = [{ x, y, k }], k = how loud it is (1 = an ordinary fight). The nearest one that this person can see; what is very loud is heard through walls
  function threat(P, m, D) { let b = null, bd = 1e9; for (const d of D) { const r = hypot(d.x - m.x, d.y - m.y) / d.k; if (r < CONFIG.far && r < bd && (d.k > 1.4 || PLACES.clear(P, m.x, m.y, d.x, d.y))) { bd = r; b = d; } } return b && { d: b, r: bd }; }
  // the best of eight ways out: away from the danger, on free ground
  function way(P, m, d, doors) {
    for (const q of doors) { const L = hypot(q.x - m.x, q.y - m.y); if (L < CONFIG.door && hypot(q.x - d.x, q.y - d.y) > hypot(m.x - d.x, m.y - d.y) * .8 && PLACES.body(P, m.x, m.y, q.x, q.y, 6)) return { a: atan2(q.y - m.y, q.x - m.x), door: q }; }
    const a0 = atan2(m.y - d.y, m.x - d.x); for (const k of [0, .55, -.55, 1.1, -1.1, 1.65, -1.65]) { const a = a0 + (m.id % 2 ? k : -k); if (free(P, m.x, m.y, m.x + cos(a) * 26, m.y + sin(a) * 26)) return { a, door: null }; } return null;
  }
  function start(f, s) { const w = walk(f); f.m = { s, id: f.id, x: w.x, y: w.y, a: w.a, t: 0, safe: 0, wait: (f.id % 5) * .05, trail: [[w.x, w.y]], ran: 0, door: null, bang: 0, k: 0 }; return f.m; }
  function step(P, m, a, v, dt) { const x = m.x + cos(a) * v * dt, y = m.y + sin(a) * v * dt; if (!free(P, m.x, m.y, x, y)) return false; m.x = x; m.y = y; m.k += v * dt; const [lx, ly] = m.trail[m.trail.length - 1]; if (hypot(x - lx, y - ly) > 7) m.trail.push([x, y]); return true; }

  // one step for everybody. P = the place, doors = [{x, y}] fronts of houses, danger as above
  function tick(P, dt, danger, doors) {
    stats.running = stats.hidden = 0; const L = P.folk || []; if (!L.length) return;
    for (const f of L) {
      let m = f.m; if (!m && !danger.length) continue; f.w = (f.w ?? (f.id % 7) * .03) - dt; const look = f.w <= 0; if (look) f.w = CONFIG.think;
      if (!m) { if (!look) continue; const w = walk(f), T = threat(P, w, danger); stats.looks++; if (!T) continue; const n = nerve(f); if (T.r < CONFIG.close || (n === 2 && T.r < CONFIG.near)) m = start(f, f.keeper ? 'look' : 'run'); else if (T.r < CONFIG.near || n === 1) m = start(f, 'look'); else continue; m.a = atan2(T.d.y - m.y, T.d.x - m.x); m.bang = T.r < CONFIG.near ? .9 : 0; m.d = T.d; if (m.s === 'run') m.t = -.18 - (f.id % 4) * .06; } // first the fright, then the legs
      m.t += dt; m.bang = max(0, m.bang - dt); let T = null; if (look && danger.length) { stats.looks++; T = threat(P, m, danger); if (T) { m.d = T.d; m.r = T.r; m.safe = 0; } else m.r = 1e9; } m.safe += dt;
      if (m.s === 'look') { if (T) { m.a = atan2(m.d.y - m.y, m.d.x - m.x); if (!f.keeper && T.r < CONFIG.close) { m.s = 'run'; m.t = 0; m.bang = .7; } } if (m.safe > CONFIG.calm * .6) m.s = 'back'; }
      else if (m.s === 'run') {
        if (m.t < 0) continue; stats.running++; if (look || m.go == null) { const q = way(P, m, m.d, doors); m.go = q ? q.a : null; m.door = q && q.door; }
        if (m.door && hypot(m.door.x - m.x, m.door.y - m.y) < 7) { m.s = 'hide'; m.t = 0; continue; }
        if (m.safe > .5 || m.ran > CONFIG.most || (m.r || 0) > CONFIG.near * 1.35) { if (m.safe > CONFIG.calm) m.s = 'back'; else { m.a = atan2(m.d.y - m.y, m.d.x - m.x); m.stand = true; } if (m.stand && T && T.r < CONFIG.close) m.ran = 0; continue; } m.stand = false;
        if (m.go != null) { m.a = m.go; if (step(P, m, m.go, CONFIG.run, dt)) m.ran += CONFIG.run * dt; else m.go = null; } else m.stand = true;
      } else if (m.s === 'hide') { stats.hidden++; if (T && T.r < CONFIG.far) m.t = min(m.t, CONFIG.hide - CONFIG.calm); if (m.t > CONFIG.hide) m.s = 'back'; }
      else { // back: the way they came, then along their own walk until they catch up with the clock
        if (T && T.r < CONFIG.near) { m.s = nerve(f) === 2 || T.r < CONFIG.close ? 'run' : 'look'; m.t = 0; m.ran = 0; if (m.home) { m.trail = [[m.x, m.y]]; m.home = false; } continue; } const g = m.trail.length > 1 || !m.home ? m.trail[m.trail.length - 1] : null, w = g ? { x: g[0], y: g[1] } : walk(f), q = hypot(w.x - m.x, w.y - m.y), v = CONFIG.back * dt;
        if (q <= v + .3) { m.x = w.x; m.y = w.y; if (!g) { f.m = null; continue; } if (m.trail.length > 1) m.trail.pop(); else m.home = true; } else { m.a = atan2(w.y - m.y, w.x - m.x); m.x += cos(m.a) * v; m.y += sin(m.a) * v; m.k += v; }
      }
    }
  }
  // where to draw one: null = indoors. who = the pirates nearby: people make room for them
  function at(f, who) {
    const m = f.m; let o; if (m) { if (m.s === 'hide') return null; const moves = (m.s === 'run' && m.t >= 0 && !m.stand) || m.s === 'back'; o = { x: m.x, y: m.y, a: m.a, walk: moves, t: moves ? m.k * (m.s === 'run' ? 26 : 32) : Date.now(), bang: m.bang > 0, fast: m.s === 'run' }; } else o = walk(f);
    if (!m) for (const p of who) { const dx = o.x - p.x, dy = o.y - p.y, d = hypot(dx, dy); if (d < 18 && d > .1) { o.x += dx / d * (18 - d) * .7; o.y += dy / d * (18 - d) * .7; if (!o.walk) o.a = atan2(-dy, -dx); } }
    return o;
  }
  const reset = (P) => { for (const f of (P && P.folk) || []) f.m = null; };
  return { CONFIG, walk, tick, at, reset, nerve, stats };
})();
