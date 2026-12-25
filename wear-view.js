// Mare dei Sogni — the mirror: your own pirate, alive, wearing the thing you are looking at. The equipment screen, the bag and the shops show it.
// The painters are those of the world (sprite.js, or figures.js while the world shows the painted figures), and the outfit goes through wear.js like every other: what you see here is what everybody will see.
'use strict';
window.MIRROR = (() => {
  const G = () => window.GAME, PI = Math.PI, ANG = [PI / 2, 0, -PI / 2, PI], VIEW = ['Front', 'Right side', 'Back', 'Left side'], STAY = [2400, 1500, 1900, 1500], ROUND = STAY.reduce((a, b) => a + b);
  // the slots as they would be with this thing in this slot (a thing of the bag can only be in one place)
  function tried(slot, uid) { const eq = { ...G().inv.equip }; eq[slot] = uid; if (uid) for (const s in eq) if (s !== slot && eq[s] === uid && !s.startsWith('q')) eq[s] = null; return eq; }
  const rowOf = (eq) => { const v = G().inv; return WEAR.SLOTS.map((k) => { const d = v.def(v.get(eq[k])); return d ? d.id : null; }); };
  // what to show: the outfit of these slots, or the one you have on with a thing that is not yours yet
  const fitted = (eq) => ({ row: rowOf(eq), kind: G().computeStats(eq).mb.kind });
  function trying(d) { const v = G().inv, row = rowOf(v.equip), sl = v.autoSlot({ id: d.id, uid: '?' }), i = WEAR.SLOTS.indexOf(sl); if (i >= 0) row[i] = d.id; return { row, kind: d.cat === 'weapon' ? d.kind : G().stats.mb.kind }; }
  // one mirror. w, h = its size in the pixels of the game, z = how big one of them is
  function make({ w, h, z }) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), cx = w >> 1, fy = h - 10, M = { el: c, dir: 0, auto: 1 }, room = document.createElement('canvas'); c.width = room.width = w; c.height = room.height = h; c.className = 'pxi mirror'; c.style.width = w * z + 'px'; c.style.height = h * z + 'px'; let who = null, raf = 0, last = 0, t0 = 0; const ghost = { x: cx, y: fy, z: 0 };
    { const q = room.getContext('2d'), R = (x, y, a, b, k) => { q.fillStyle = k; q.fillRect(x, y, a, b); }, oval = (rx, ry, k) => { for (let y = -ry; y <= ry; y++) { const l = Math.round(rx * Math.sqrt(1 - y * y / (ry * ry + .6))); R(cx - l, fy + y, l * 2, 1, k); } }; R(0, 0, w, h, '#1b1819'); for (let x = cx % 13; x < w; x += 13) R(x, 0, 1, h, '#141213'); for (let i = 0; i < 4; i++) R(cx - 27 + i * 4, i * 3, 54 - i * 8, fy - i * 3, ['#1f1b1c', '#231f1f', '#272222', '#2b2525'][i]); R(0, fy - 7, w, h - fy + 7, '#2b2220'); R(0, fy - 7, w, 1, '#3a2d28'); R(0, fy + 2, w, 1, '#241c1a'); oval(25, 6, '#120f10'); oval(24, 6, '#a5824c'); oval(23, 5, '#5a2629'); oval(20, 4, '#6d2f31'); }
    // while the world shows the painted figures this pirate is painted too: only standing, so it takes a moment. Until then the last one stays
    function draw(now) {
      if (!who) return; const k = (now - t0) % ROUND; if (M.auto) { let i = 0, s = k; while (s > STAY[i]) s -= STAY[i++]; M.dir = i; } const s = who.s, d = M.dir, p = G().player, fr = !!p.figOk;
      const base = () => { g.clearRect(0, 0, w, h); g.drawImage(room, 0, 0); g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(cx - 8, fy - 1, 16, 3); g.fillRect(cx - 10, fy, 20, 1); };
      if (fr) { const body = { ...s, form: null, fruit: p.fruit }, set = FIG.has(body, 'style') ? 'style' : 'look', w0 = { set, name: 'idle', u: now / 2600 }; if (FIG.find(body, w0)) { base(); FIG.show(g, ghost, body, w0, { a: ANG[d], now }); who.shown = 1; return; } if (!FIG.broken) return; }
      base(); const side = d % 2, R = PX.paint({ ...s, nr: d === 3 ? 1 : 0 }, { dir: d, pose: side ? 'walk' : 'idle', t: now, now }); PX.place(g, R, { x: cx - 24, y: fy - 61 }); who.shown = 1; }
    const loop = (now) => { raf = 0; if (!c.isConnected || !who) return; if (now - last > 60) { last = now; draw(now); } raf = requestAnimationFrame(loop); };
    // look = { row, kind }. The same outfit again changes nothing, so the pirate goes on turning while a list is scrolled
    M.show = (look) => { const key = look.row.join() + '/' + look.kind, me = G().look(); if (!who || who.key !== key) { who = { key, row: look.row, s: { ...me, look: WEAR.dress(G().PC.look, look.row, G().DB), weapon: look.kind } }; t0 = performance.now(); if (M.auto) M.dir = 0; } if (!raf) raf = requestAnimationFrame(loop); draw(performance.now()); return M; };
    M.turn = (n) => { M.auto = 0; M.dir = (M.dir + n + 4) % 4; draw(performance.now()); }; c.onclick = () => M.turn(1); Object.defineProperties(M, { view: { get: () => VIEW[M.dir] }, row: { get: () => who && who.row }, sprite: { get: () => who && who.s } }); return M; }
  return { make, tried, fitted, trying, rowOf };
})();
