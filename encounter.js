// The rules around a boss fight, for any place that has an `arena` ({ x, y, r, gate, boss, players }). It knows nothing about who the boss is: `on(now, was)` tells whoever wants to know (admiral.js). An arena is a ring (r) or a box.
// idle → running (the gate is shut, nobody leaves the ring) → won or lost → idle. The host decides, guests are told ('enc').
'use strict';
window.ENCOUNTER = (() => {
  const { hypot, sin, max, min, round, PI } = Math, E = { state: 'idle', phase: 1, t: 0, gate: 0 }, SEALS = []; let G = null; // G = what game.js lends: { place, obstacles, bodies(), tell(m), sound(k), isHost() }
  const arena = () => (G && G.place().arena) || null, on = () => E.state === 'running' && !!arena();
  const init = (g) => { G = g; };
  // the gate: a row of posts of light. They are obstacles like any other, so bodies, enemies and paths know them
  function shut(v) { const L = G.obstacles; for (const s of SEALS.splice(0)) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } const A = arena(); if (v && A) for (const g of A.gate) { const s = { x: g.x, y: g.y, r: 9, kind: 'seal' }; SEALS.push(s); L.push(s); } }
  function set(state, phase = E.phase, told = false) { if (!arena()) return false; const was = E.state; E.state = state; E.phase = max(1, min(3, phase | 0 || 1)); if (state !== was) { E.t = 0; if (state === 'running') E.fight = (E.fight || 0) + 1; shut(state === 'running'); G.sound(state === 'running' ? 'shut' : 'open'); } if (!told) G.tell(pack()); if (state !== was && G.on) G.on(state, was); return true; }
  const pack = () => ({ k: 'enc', s: E.state, p: E.phase }), read = (m) => { if (['idle', 'running', 'won', 'lost'].includes(m.s)) set(m.s, m.p, true); };
  const start = () => set('running', 1), reset = () => set('idle', 1), phase = (n) => set(E.state, n);
  // leaving the place forgets everything: the obstacles of the old place are gone already
  function leave() { E.state = 'idle'; E.phase = 1; E.t = 0; E.gate = 0; SEALS.length = 0; }
  function tick(dt) {
    const A = arena(); if (!A) return; E.t += dt; E.gate = max(0, min(1, E.gate + (E.state === 'running' ? dt * 2.5 : -dt * 2.5))); if (E.state !== 'running') return;
    // nobody goes over the edge, however fast: the ring is the limit, whatever a leap, a dash or a blow wants
    if (A.box) { const B = A.box; for (const b of G.bodies()) { if (b.state === 'dead') { b.inRing = 0; continue; } const r = b.r || 6, x = max(B.x0 + r, min(B.x1 - r, b.x)), y = max(B.y0 + r, min(B.y1 - r, b.y)); if (x === b.x && y === b.y) { b.inRing = E.fight; continue; } if (b.inRing !== E.fight) continue; b.x = x; b.y = y; b.vx = b.vy = 0; b.safe = null; } return; } // a place with straight sides
    for (const b of G.bodies()) { const dx = b.x - A.x, dy = b.y - A.y, d = hypot(dx, dy), lim = A.r - (b.r || 6) - 2; if (b.state === 'dead') { b.inRing = 0; continue; } if (d <= lim) { b.inRing = E.fight; continue; } if (b.inRing !== E.fight) continue; // whoever has been inside during this fight stays inside, even a teleport; whoever never was is left alone
      b.x = A.x + dx / d * lim; b.y = A.y + dy / d * lim; b.vx = b.vy = 0; b.safe = null; }
  }
  function draw(g, now) { // drawn with the scenery, under the bodies
    const A = arena(); if (!A || E.gate <= 0) return; const k = E.gate; for (const [i, s] of A.gate.entries()) { const h = round(46 * k * (.92 + .08 * sin(now / 160 + i * 1.7))); g.fillStyle = 'rgba(255,214,110,.22)'; g.fillRect(s.x - 8, s.y - h, 16, h + 3); g.fillStyle = 'rgba(255,232,160,.6)'; g.fillRect(s.x - 3, s.y - h, 6, h + 2); g.fillStyle = '#fffbe6'; g.fillRect(s.x - 1, s.y - h - 3, 2, h + 4); g.fillStyle = 'rgba(255,220,120,.35)'; g.beginPath(); g.ellipse(s.x, s.y + 1, 12, 5, 0, 0, 2 * PI); g.fill(); }
  }
  return { init, set, start, reset, setPhase: phase, leave, tick, draw, pack, read, arena, get on() { return on(); }, get state() { return E.state; }, get phase() { return E.phase; }, get time() { return E.t; } };
})();
