// Developer tools. They exist only when the page is opened with game.html?dev=1 (remembered for that tab; ?dev=0 forgets it). Without it this file does nothing: no key, no menu, no panel.
// The game is a public static page, so this hides the tools, it does not lock them.
'use strict';
window.DEV = (() => {
  let on = false; try { const v = new URLSearchParams(location.search).get('dev'); if (v != null) { if (v === '0') sessionStorage.removeItem('mds.dev'); else sessionStorage.setItem('mds.dev', '1'); } on = sessionStorage.getItem('mds.dev') === '1'; } catch (e) {} if (!on) return { on: false };
  const S = { open: true, god: false, boxes: false, ai: false }, G = () => window.GAME, D = () => window.GAME.DEV, A = () => window.ARENA.DATA, N = () => window.ENCOUNTER, here = () => G().place().id === window.ARENA.ID, P = () => G().player, say = (t) => G().toast(t), guest = () => G().NET.isGuest;
  const css = document.createElement('style'); css.textContent = '#dev{position:fixed;right:12px;top:50%;transform:translateY(-50%);z-index:15;width:206px;max-height:96vh;overflow:auto;background:rgba(16,16,22,.94);border:2px solid #7d6457;padding:7px 8px;font:14px/1.15 "Jersey 15",monospace;color:#d8c9b2}#dev h3{margin:0 0 6px;font-size:20px;color:#ffd772;font-weight:400}#dev h4{margin:5px 0 3px;font-size:13px;color:#9a887b;font-weight:400}#dev button{font:inherit;color:inherit;background:#2f2826;border:1px solid #51423d;padding:3px 6px;margin:0 3px 3px 0;cursor:pointer}#dev button:hover{background:#4a3d37}#dev button.on{background:#6a5220;border-color:#ffd772;color:#fff}#dev button[disabled]{opacity:.4;cursor:default}#dev pre{margin:6px 0 0;font:11px/1.25 monospace;white-space:pre-wrap;color:#a8e0c0}#dev.off{display:none}'; document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'dev'; document.body.appendChild(el);
  // ---- what the buttons do ----
  const DO = {
    go() { if (guest()) return say('Only the host can travel.'); G().travel(window.ARENA.ID); }, back() { if (guest()) return say('Only the host can travel.'); if (here()) G().travel('sab-tourist'); },
    ring() { if (!here()) return DO.go(); const s = A().players[0]; D().put(P(), s.x, s.y); },
    spawn() { if (!here() || guest()) return say('Only in the grove, and only the host.'); D().clear(); const e = D().spawn('standin', A().boss.x, A().boss.y); e.cd = 2; say('Stand-in spawned. The admiral arrives with Stage 4.'); },
    kizuna() { if (!here() || guest()) return say('Only in the grove, and only the host.'); D().clear(); const e = D().spawn('kizuna', A().boss.x, A().boss.y); e.cd = 2; e.face = Math.PI / 2; },
    start() { if (!here() || guest()) return say('Only in the grove, and only the host.'); DO.ring(); if (!D().enemies().some((e) => e.alive)) DO.kizuna(); N().start(); },
    reset() { if (!here() || guest()) return say('Only in the grove, and only the host.'); N().reset(); D().clear(); D().mend(); D().refill(); say('Encounter reset.'); },
    refill() { D().refill(); }, god() { S.god = !S.god; if (!S.god) P().invuln = 0; }, boxes() { S.boxes = !S.boxes; }, ai() { S.ai = !S.ai; },
    m_cut() { move('cut'); }, m_burst() { move('burst'); }, m_step() { move('step'); }, m_ray() { move('ray'); },
    wreck() { if (here()) D().smash(P().x, P().y, 90, 3); }, mend() { if (here()) D().mend(); }, p1() { phase(1); }, p2() { phase(2); }, p3() { phase(3); },
  };
  const move = (k) => { if (!here() || guest()) return say('Only in the grove, and only the host.'); let e = D().enemies().find((q) => q.alive && q.kind === 'kizuna'); if (!e) { DO.kizuna(); e = D().enemies()[0]; } e.next = k; e.cd = 0; };
  const phase = (n) => { if (!here() || guest()) return say('Only in the grove, and only the host.'); N().setPhase(n); };
  function draw() {
    const b = (id, t, o = {}) => `<button data-do="${id}"${o.on ? ' class="on"' : ''}${o.dis ? ' disabled title="' + o.dis + '"' : ''}>${t}</button>`, h = here();
    el.innerHTML = `<h3>Developer</h3>${b('go', 'Go to the grove')}${b('back', 'Leave')}${b('ring', 'Into the ring')}<h4>Encounter · ${h ? N().state : 'not here'}</h4>${b('start', 'Start')}${b('reset', 'Reset')}${b('kizuna', 'Spawn Kizuna')}${b('spawn', 'Stand-in')}<h4>Phase</h4>${[1, 2, 3].map((n) => b('p' + n, n, { on: h && N().phase === n })).join('')}<h4>Single attacks</h4>${Object.entries(KIZUNA.MOVES).map(([k, m]) => b('m_' + k, m.name)).join('')}<h4>Player</h4>${b('refill', 'Refill health')}${b('god', 'Invulnerable', { on: S.god })}<h4>Arena</h4>${b('wreck', 'Break cover near me')}${b('mend', 'Rebuild cover')}<h4>View</h4>${b('boxes', 'Hitboxes', { on: S.boxes })}${b('ai', 'AI info', { on: S.ai })}<pre></pre><h4>Backquote key: hide this panel</h4>`; el.classList.toggle('off', !S.open);
  }
  el.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); }); el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-do]'); if (b && DO[b.dataset.do]) { DO[b.dataset.do](); b.blur(); draw(); } });
  addEventListener('keydown', (e) => { if (e.code === 'Backquote' && !e.repeat) { S.open = !S.open; draw(); } });
  // ---- every step, and over the picture ----
  let was = '', at = 0;
  function tick() { if (S.god && P().state !== 'dead') { P().invuln = Math.max(P().invuln, .3); P().st = P().maxSt; } const k = [G().place().id, N().state, N().phase].join(); if (k !== was) { was = k; draw(); } }
  function overlay(g, cx, cy, VW, VH, now) {
    if (S.boxes) { const near = (o, m = 120) => o.x > cx - m && o.x < cx + VW + m && o.y > cy - m && o.y < cy + VH + m, ring = (x, y, r, c) => { g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, 7); g.stroke(); }; g.lineWidth = 1;
      const M = G().place(), T = window.PLACES.TILES; for (let y = Math.max(0, cy >> 4); y <= (cy + VH) >> 4; y++) for (let x = Math.max(0, cx >> 4); x <= (cx + VW) >> 4; x++) { const t = x < M.w && y < M.h && T[M.tiles[y * M.w + x]]; if (!t || t.walk) continue; g.fillStyle = t.wall ? 'rgba(255,60,60,.22)' : t.low ? 'rgba(255,170,40,.2)' : 'rgba(60,120,255,.12)'; g.fillRect(x * 16, y * 16, 16, 16); }
      for (const o of G().obstacles()) if (near(o)) ring(o.x, o.y, o.r, '#ffb040'); const p = P(); ring(p.x, p.y, p.r, '#50ff90'); if (p.state === 'attack' && p.move && p.wb) { const r = p.wb.range + (p.move.range || 0), h = ((p.wb.prof.arc || 90) / 2) * Math.PI / 180; g.strokeStyle = '#50ff90'; g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, r, p.face - h, p.face + h); g.closePath(); g.stroke(); }
      for (const e of D().enemies()) { if (!e.alive || !near(e, 300)) continue; ring(e.x, e.y, e.r, '#ff5050'); ring(e.x, e.y, e.def.detect || 0, 'rgba(255,255,120,.35)'); const a = e.atk, h = ((e.def.arc || 90) / 2) * Math.PI / 180, r = a ? a.reach : e.def.attackRange; g.strokeStyle = a ? (e.state === 'attack' ? '#ff2020' : '#ff9040') : 'rgba(255,80,80,.35)'; g.beginPath(); g.moveTo(e.x, e.y); g.arc(e.x, e.y, r, e.face - h, e.face + h); g.closePath(); g.stroke(); } const Q = N().arena(); if (Q) ring(Q.x, Q.y, Q.r, '#a0e0ff'); }
    if (now - at > 200) { at = now; const pre = el.querySelector('pre'), p = P(); if (pre) pre.textContent = !S.ai ? '' : [`you ${Math.round(p.x / 16)},${Math.round(p.y / 16)} ${p.state}`, `nav fields ${window.NAV.stats.fields}`, ...D().enemies().filter((e) => e.alive).slice(0, 5).map((e) => `${e.name} #${e.id}\n hp ${Math.ceil(e.hp)}/${e.maxHp} (${Math.round(e.hp / e.maxHp * 100)}%) poise ${Math.round(e.poise)}\n ${e.state} ${e.t.toFixed(1)}s cd ${Math.max(0, e.cd).toFixed(1)} target ${e.tg}\n sees you ${e.eye == null ? '-' : e.eye ? 'yes' : 'no'} lost ${(e.lost || 0).toFixed(1)}s`)].join('\n'); }
  }
  setTimeout(() => { if (window.GAME) draw(); }, 0);
  return { on: true, state: S, do: DO, tick, overlay, draw };
})();
