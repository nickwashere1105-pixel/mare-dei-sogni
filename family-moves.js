// Mare dei Sogni — the moves a weapon family earns by mastery (families.js). They are sword moves like the named ones (SWORDS.add), so every screen sees them.
// katfin, katana mastery rank 3: finish the combo and press heavy. A dash straight through along one long thin cut (Nick's pick, "Straight dash line").
// It deals what the katana's heavy blow deals: mastery adds no damage.
'use strict';
(() => {
  const { min, max, cos, sin, hypot } = Math;
  // dash = px the pirate goes · from / to = where the line starts and ends, from where the dash began · half = how wide it cuts
  const M = { name: 'Line Cut', m: 2.1, wu: 0.26, act: 0.12, rec: 0.42, stam: 28, stag: 38, knock: 26, cd: 0, dash: 44, from: -14, to: 84, half: 11, tone: [420, 700] };
  const P = window.SWORDS.pix;
  // how far one can go before a wall or a thing that stands
  function room(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 4), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < (o.r || 6) + 5)) break; d = n; }
    return d;
  }
  M.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, M.dash), t: 0 };
      const end = max(G.d, 0) + (M.to - M.dash), c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < M.from || along > end + (e.r || 8) || off > M.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.08); W.shake(6); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, 0.1);
  };
  // once, on every screen, as the blade goes: the line stays where the dash began
  M.see = (W, q, at) => {
    // whoever is already some way along is taken back to where it began
    const gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(at.a) * M.dash * gone, y = q.y - sin(at.a) * M.dash * gone;
    W.noise(0.16, at.near ? 0.2 : 0.06, 6000); W.tone(1900, 0.18, 'sawtooth', at.near ? 0.07 : 0.02, -1300);
    return { k: 'katfin', x, y, a: at.a, dur: 0.34 };
  };
  const draw = {
    over(g, e) {
      // it shoots out, holds, and thins away: one blade-shaped line, dark edge, red body, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.07), w = k < 0.45 ? 1 : max(0, 1 - (k - 0.45) / 0.55), c = cos(e.a), s = sin(e.a), y = e.y - 14;
      const x0 = e.x + c * M.from, y0 = y + s * M.from, L = (M.to - M.from) * out, x1 = x0 + c * L, y1 = y0 + s * L;
      P.blade(g, x0, y0, x1, y1, 11 * w, '#e83a4a', '#7a1628', '#ffffff');
    },
  };
  window.SWORDS.add({ by: {}, moves: { katfin: M }, casts: { katfin: [[0, {}], [0.6, { r: [-7, 5], ang: 176, l: [-3, 7], lean: 6, crouch: 6, wide: 9 }], [1, { r: [-8, 5], ang: 180, l: [-4, 7], lean: 7, crouch: 7, wide: 10 }], [1.2, { r: [12, 3], ang: 4, l: [-6, 5], lean: 8, crouch: 4, wide: 11 }], [2.3, { r: [11, 2], ang: -12, l: [-6, 6], lean: 6, crouch: 4, wide: 10 }], [3, {}]] }, draw: { katfin: draw } });
})();
