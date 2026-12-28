// Two places of the story, both plank walks over the water with bubble platforms that shuttle across the gaps:
// the bubble walk above Sabaody Park (A1-07, and the harder branch of The Bubble Ride) and the old maintenance passage under the shipyard (Beneath the Walkways).
// You cannot fall: stand at the end of a plank and wait for the platform. Where it is depends only on the clock, so friends see it at about the same spot.
'use strict';
window.STORYPLACES = (() => {
  const TS = 16, { round, floor, sin, hypot, min, PI } = Math;
  const W = 40, H = 17;
  // decks: [x, y, w, h] in tiles. rides: from one plank end to the other (tile centres), seconds to cross, seconds docked, offset, need = flag
  const MAPS = {
    skywalk: {
      name: 'Bubble Walk', spawn: [3, 11], decks: [[1, 9, 6, 4], [12, 9, 5, 4], [17, 10, 5, 2], [22, 9, 5, 4], [32, 8, 7, 6], [13, 2, 4, 3], [23, 2, 4, 3], [33, 1, 6, 4]],
      rides: [{ a: [6, 11], b: [12, 11], go: 2.6, wait: 2.2, off: 0 }, { a: [26, 11], b: [32, 11], go: 2.2, wait: 1.8, off: 1.3 },
        { a: [14, 9], b: [14, 4], go: 1.8, wait: 1.3, off: .4 }, { a: [16, 3], b: [23, 3], go: 2, wait: 1.1, off: 2 }, { a: [26, 3], b: [33, 3], go: 1.6, wait: .9, off: .9 }],
    },
    underyard: {
      name: 'Beneath the Walkways', spawn: [3, 9], decks: [[1, 7, 8, 5], [12, 7, 6, 5], [13, 1, 4, 3], [13, 13, 4, 3], [23, 4, 16, 9]],
      rides: [{ a: [8, 9], b: [12, 9], go: 1.8, wait: 2, off: 0 }, { a: [15, 7], b: [15, 3], go: 1.4, wait: 1.6, off: .7 }, { a: [15, 11], b: [15, 13], go: 1.2, wait: 1.6, off: 1.9 }, { a: [17, 9], b: [23, 9], go: 2.6, wait: 2, off: 0, need: 'UNDER_FLOW' }],
    },
  };
  const mid = (t) => ({ x: t[0] * TS + 8, y: t[1] * TS + 8 });
  function paint(g, M) {
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    R('#2f7fae', 0, 0, W * TS, H * TS); for (let i = 0; i < 520; i++) R(i % 3 ? '#3b93c0' : '#7fc4dc', (i * 97) % (W * TS), (i * 53) % (H * TS), 6 + (i % 3) * 2, 2);
    // the great roots under it all
    for (let k = 0; k < 5; k++) for (let y = 0; y < H * TS; y += 2) { const x = 40 + k * 140 + round(sin(y / 31 + k) * 10); R('rgba(58,92,70,.55)', x, y, 22, 2); R('rgba(120,160,100,.35)', x + 2, y, 4, 2); }
    for (const [dx, dy, w, h] of M.decks) {
      const x = dx * TS, y = dy * TS, pw = w * TS, ph = h * TS; R('rgba(10,30,44,.35)', x + 4, y + ph, pw, 10); R('#4a2a26', x - 2, y - 2, pw + 4, ph + 10); R('#744331', x, y + ph, pw, 6);
      for (let j = 0; j < ph; j += 8) { R('#b2724c', x, y + j, pw, 8); R('#c8905a', x, y + j, pw, 1); R('#8a5636', x, y + j + 7, pw, 1); for (let i = (j * 3) % 40; i < pw; i += 40) R('#8a5636', x + i, y + j, 1, 8); }
      for (let i = 0; i <= pw - 4; i += TS * 2) { R('#4a2a26', x + i, y + ph, 4, 14); }
    }
    for (const r of M.rides) for (const end of [r.a, r.b]) { const p = mid(end); R('#4a2a26', p.x - 8, p.y - 8, 16, 16); R('#f4cc64', p.x - 6, p.y - 6, 12, 12); R('#c8a05a', p.x - 4, p.y - 4, 8, 8); }
  }
  if (window.PLACES) for (const [id, M] of Object.entries(MAPS)) PLACES.add({ id, name: M.name, make: () => {
    const T = PLACES.T, tiles = new Array(W * H).fill(T.GAP); for (const [x, y, w, h] of M.decks) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) tiles[j * W + i] = T.DECK;
    const s = mid(M.spawn); return { w: W, h: H, tiles, spawn: { x: s.x, y: s.y }, obstacles: [], props: [], breaks: [], foes: [], paint: (g) => paint(g, M) };
  } });

  // where a platform is: at its a end, crossing, at its b end, crossing back
  function at(r, secs) {
    const c = 2 * (r.go + r.wait), t = (secs + r.off) % c, A = mid(r.a), B = mid(r.b); let k = 0, dock = null;
    if (t < r.wait) dock = 0; else if (t < r.wait + r.go) k = (t - r.wait) / r.go; else if (t < 2 * r.wait + r.go) { k = 1; dock = 1; } else k = 1 - (t - 2 * r.wait - r.go) / r.go;
    const e = k * k * (3 - 2 * k); return { x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * e, dock };
  }
  let ride = null; // { r, to: 0|1 }
  const clock = () => Date.now() / 1000;
  function tick(H, S, now, free) {
    const M = MAPS[H.place()], p = H.player; if (!M) { ride = null; return; }
    if (p.state === 'dead') { ride = null; return; }
    if (ride) { const q = at(ride.r, clock()); p.x = q.x; p.y = q.y; p.vx = p.vy = 0; p.safe = null; p.invuln = Math.max(p.invuln, .2); if (q.dock === ride.to) { const e = mid(ride.to ? ride.r.b : ride.r.a); p.x = e.x; p.y = e.y; ride = null; wait = now + 900; } return; }
    if (!free || p.state !== 'move' || now < wait) return;
    for (const r of M.rides) {
      if (r.need && !S.flags[r.need]) continue; const q = at(r, clock()); if (q.dock == null) continue; const e = mid(q.dock ? r.b : r.a);
      // you step off where you like: it takes you only when you walk onto its mark
      if (hypot(p.x - e.x, p.y - e.y) < 9) { ride = { r, to: q.dock ? 0 : 1 }; H.tone(620, .12, 'sine', .03, 260); return; }
    }
  }
  let wait = 0;
  // the valves of the passage: each takes only while bubbles are passing its gauge, and the second only after the first
  const passing = (T) => (clock() + T.off) % 3.2 < 1.4;
  function turn(T, flags, flag) {
    if (flags[T.flag]) return 'It is already open. You can hear the bubbles running through the pipe.';
    if (T.valve === 1 && !flags.UNDER_VALVE_A) return 'The wheel spins freely. Nothing reaches this pipe yet: there must be a valve before it.';
    if (!passing(T)) return 'The wheel kicks back. Turn it while the gauge shows a bubble.';
    flag(T.flag); if (T.valve === 1) { flag('UNDER_FLOW'); return 'The flow reaches the lift. Across the water, a platform shudders and begins to move.'; }
    return 'It takes. Bubbles hurry along the pipe towards the far side.';
  }
  // the platforms, and the gauges over the valves
  function over(ctx, H, VW, VH, now) {
    const M = MAPS[H.place()]; if (!M) return; const V = H.view(), k = VW / V.w, S = window.STORY.state, D = window.STORY_DATA;
    const put = (x, y) => [round((x - V.x) * k / 2) * 2, round((y - V.y) * k / 2) * 2];
    for (const r of M.rides) {
      const off = r.need && !S.flags[r.need], q = at(r, off ? 0 - r.off : clock()), [x, y] = put(q.x, q.y + 4), s = k, p = H.player, under = hypot(p.x - q.x, p.y - q.y) < 6;
      // a plank raft carried by three great bubbles: the raft sits under your feet, the bubbles beside it
      const bub = window.STORYART.bubble, bob = round(sin(now / 320 + r.off) * 1.5) * 2;
      for (const [dx, dy, br] of [[-15, -2, 7], [15, -2, 7], [0, 7, 5]]) bub(ctx, round(x / 2) * 2 + dx * k, y + dy * k + bob, br * k, off ? .35 : .95);
      if (!under) { ctx.fillStyle = '#2a181c'; ctx.fillRect(x - 14 * k, y - 4 * k, 28 * k, 8 * k); ctx.fillStyle = off ? '#8a8a8a' : '#c8905a'; ctx.fillRect(x - 13 * k, y - 3 * k, 26 * k, 5 * k); ctx.fillStyle = '#8a5636'; for (let i = -8; i <= 8; i += 8) ctx.fillRect(x + i * k, y - 3 * k, k, 5 * k); }
      ctx.fillStyle = '#2a181c'; ctx.fillRect(x - 14 * k, y + 2 * k, 28 * k, 3 * k); ctx.fillStyle = off ? '#777' : '#f4cc64'; ctx.fillRect(x - 13 * k, y + 2 * k, 26 * k, 2 * k);
    }
    for (const T of Object.values(D.THINGS)) if (T.valve != null && T.place === H.place()) { const [x, y] = put(T.x * TS + 8, T.y * TS - 26), on = !S.flags[T.flag] && passing(T); ctx.fillStyle = '#2a181c'; ctx.fillRect(x - 10, y - 10, 20, 20); ctx.fillStyle = '#efdfb8'; ctx.fillRect(x - 8, y - 8, 16, 16); if (S.flags[T.flag]) { ctx.fillStyle = '#5ac878'; ctx.fillRect(x - 5, y - 5, 10, 10); } else if (on) { ctx.fillStyle = '#4fb8e8'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 3, 3, 3); } }
  }
  return { MAPS, at, tick, over, turn, passing, get riding() { return !!ride; } };
})();
