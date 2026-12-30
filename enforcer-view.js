// The Salvage Enforcer's fight: what you see. His body and anchor, the warnings on the ground, the blows, the bar, the scenes. It only reads ENFORCER.S and never decides anything.
// The language of the warnings, as with the Admiral: fan = a swing · circle = something comes down · road = he or the anchor comes along it · broken ring = it will run that far · bands = water.
'use strict';
window.ENFORCER_VIEW = (() => {
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI } = Math, TAU = PI * 2, F = () => ENFORCER_FRAMES; let G = null; const S = () => ENFORCER.S;
  const even = (v) => round(v / 2) * 2, sq = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  const pics = {}; const pic = (n) => { if (!pics[n]) { pics[n] = new Image(); pics[n].src = 'art/story/' + n + '.png'; } return pics[n]; };

  // ---------- his figure ----------
  // every pixel of the sheets is one pixel of the world: drawn at whole, even places and never resized, so that nothing blurs
  const tinted = typeof document === 'undefined' ? null : document.createElement('canvas');
  function frame(g, i, x, y, left, o = {}) {
    let [sx, sy, w, h, ax, ay] = F().rects[i], img = pic('enforcer'); if (!img.complete || !img.width) return;
    if (o.tint && tinted) { tinted.width = w; tinted.height = h; const t = tinted.getContext('2d'); t.drawImage(img, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.fillStyle = o.tint; t.fillRect(0, 0, w, h); img = tinted; sx = sy = 0; }
    g.save(); g.imageSmoothingEnabled = false; if (o.alpha != null) g.globalAlpha = o.alpha; g.translate(even(x), even(y)); if (left) g.scale(-1, 1); g.drawImage(img, sx, sy, w, h, -ax, -ay, w, h);
    if (window.CHUNK) CHUNK.sharp(g, pic('enforcer'), F().rects[i][0], F().rects[i][1], w, h, -ax, -ay); // the game halves the finished picture into big pixels: he keeps every one of his, like Kizaru
    g.restore();
  }
  const anim = (n) => F().anims[n] || F().anims.idle;
  // which drawing of a movement: played once over b.pd seconds, or round and round
  const at = (b) => { const L = anim(b.pose); return L[b.pd > 0 ? min(L.length - 1, floor(b.pt / b.pd * L.length)) : floor(b.pt * (b.pose === 'idle' ? 5 : b.pose === 'walk' ? 11 : 14)) % L.length]; };
  function show(g, e, now) {
    const b = e.b; if (!b) return; const x = e.x, y = e.y, z = b.z || 0;
    if (e.alive) { g.fillStyle = `rgba(14,8,24,${.4 - min(.24, z / 500)})`; g.beginPath(); g.ellipse(even(x), even(y), max(8, 24 - z / 16), max(4, 8 - z / 40), 0, 0, TAU); g.fill(); }
    frame(g, at(b), x, y - z, b.left, { tint: e.flash > 0 ? 'rgba(255,255,255,.85)' : e.state === 'parried' || e.state === 'stagger' ? 'rgba(255,220,120,.22)' : null });
    if (b.guard && ENCOUNTER.on && !S().cine) for (let i = 0; i < 26; i++) { const a = now / 320 + i / 26 * TAU; sq(g, i & 1 ? '#8ef0b0' : '#e8fff0', x + cos(a) * 36, y - 40 + sin(a) * 48, 2, 4); }
    if (e.state === 'stagger' || e.state === 'parried') for (let i = 0; i < 4; i++) { const a = now / 180 + i * TAU / 4; sq(g, '#ffe070', x + cos(a) * 18, y - 90 + sin(a) * 6, 4, 4); }
  }
  // his axes where he let go of them, after the fight
  const fallen = (g, x, y) => { g.fillStyle = 'rgba(14,8,24,.35)'; g.fillRect(even(x) - 30, even(y) - 2, 60, 8); thing(g, 'axe', x - 16, y - 8, 0, false); thing(g, 'axe', x + 18, y - 4, 1, false); };
  // an axe or a knife in the air
  const thing = (g, name, x, y, k, left) => { const L = anim(name); frame(g, L[k % L.length], x, y, left); };

  // ---------- on the floor ----------
  const HOT = '255,120,50';
  function warnOf(g, q, now) {
    const k = min(1, q.t / q.wu), left = q.wu - q.t, blink = left < .16 && floor(now / 45) % 2, water = q.look === 'surge' || q.look === 'ring', tone = water ? '90,200,220' : HOT;
    const fill = blink ? 'rgba(255,250,225,.55)' : `rgba(${tone},${.1 + .16 * k})`, edge = blink ? '#fff8e8' : water ? '#b8f4ff' : '#ffb050'; g.save(); g.lineWidth = 2; g.strokeStyle = edge;
    if (q.look === 'grave') { // the whole floor, but for the shade of the posts
      const P = ENCOUNTER.arena().posts || [], B = ENCOUNTER.arena().box; g.beginPath(); g.rect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); for (const o of P) { const a = atan2(o.y - q.y, o.x - q.x), d = hypot(o.x - q.x, o.y - q.y), w = Math.asin(min(.9, (o.r + 3) / d)); g.moveTo(q.x + cos(a - w) * d, q.y + sin(a - w) * d); g.lineTo(q.x + cos(a - w) * 900, q.y + sin(a - w) * 900); g.lineTo(q.x + cos(a + w) * 900, q.y + sin(a + w) * 900); g.lineTo(q.x + cos(a + w) * d, q.y + sin(a + w) * d); g.closePath(); }
      g.save(); g.clip(); g.beginPath(); g.rect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); g.restore(); g.fillStyle = `rgba(255,90,40,${.12 + .3 * k})`; g.fill('evenodd'); g.stroke(); for (let i = 0; i < 4; i++) { const r = (1 - ((now / 800 + i / 4) % 1)) * 320; g.strokeStyle = `rgba(255,220,150,${.45 * (1 - r / 320)})`; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke(); }
    } else if (q.s === 'circle') { g.fillStyle = fill; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = `rgba(255,206,110,${.14 + .2 * k})`; g.beginPath(); g.arc(q.x, q.y, max(1, q.r * k), 0, TAU); g.fill(); if (q.look === 'cargo') { g.fillStyle = `rgba(14,8,24,${.25 + .35 * k})`; g.fillRect(even(q.x - 16 * k), even(q.y - 10 * k), even(32 * k), even(20 * k)); } }
    else if (q.s === 'ring') { g.fillStyle = `rgba(${tone},${.04 + .06 * k})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); g.setLineDash([9, 7]); g.lineDashOffset = -now / 40; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.stroke(); g.setLineDash([]); }
    else if (q.s === 'arc') { for (const [r, c] of [[q.r, fill], [q.r * k, `rgba(255,206,110,${.14 + .2 * k})`]]) { g.fillStyle = c; g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, max(1, r), q.f - q.h, q.f + q.h); g.fill(); } g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, q.r, q.f - q.h, q.f + q.h); g.closePath(); g.stroke(); }
    else { const f = atan2(q.y2 - q.y, q.x2 - q.x), nx = -sin(f), ny = cos(f), band = (w) => { g.beginPath(); g.moveTo(q.x + nx * w, q.y + ny * w); g.lineTo(q.x2 + nx * w, q.y2 + ny * w); g.lineTo(q.x2 - nx * w, q.y2 - ny * w); g.lineTo(q.x - nx * w, q.y - ny * w); g.closePath(); }; band(q.half); g.fillStyle = fill; g.fill(); g.stroke(); band(max(.5, q.half * k)); g.fillStyle = `rgba(${tone},${.18 + .22 * k})`; g.fill(); if (q.ring) { g.beginPath(); g.arc(q.x2, q.y2, q.ring, 0, TAU); g.fillStyle = fill; g.fill(); g.stroke(); }
      if (q.look === 'surge') { const L = hypot(q.x2 - q.x, q.y2 - q.y); for (let i = 0; i < L / 46; i++) { const u = ((i * 46 + now / 6) % L); for (let j = -2; j <= 2; j++) sq(g, `rgba(220,250,255,${.25 + .5 * k})`, q.x + cos(f) * (u - abs(j) * 4) + nx * j * 4, q.y + sin(f) * (u - abs(j) * 4) + ny * j * 4, 4, 2); } } }
    g.restore();
  }
  function ground(g, now) { for (const q of S().strikes) if (q.t < q.wu) warnOf(g, q, now); }

  // ---------- over the bodies ----------
  function blow(g, q, t, now) {
    const a = 1 - t;
    if (q.s === 'arc') { const dir = 1, u = min(1, t * 3); for (let j = 0; j < 4; j++) { const r = q.r - 6 - j * 6; for (let i = 0; i < 30; i++) { const v = q.f - dir * q.h + 2 * q.h * u * i / 30; g.globalAlpha = a * (i / 30) * (1 - j * .2); sq(g, ['#fffdf0', '#ffe0a0', '#e8a850', '#a87040'][j], q.x + cos(v) * r, q.y - 16 + sin(v) * r * .85, 4, 4); } } g.globalAlpha = 1; }
    else if (q.look === 'surge') { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), head = min(1, (q.t - q.wu) / q.act) * L; g.globalAlpha = min(1, a * 1.6); for (let j = -q.half; j <= q.half; j += 6) for (let d = 0; d < 80; d += 6) { const u = head - d - abs(j) * .5 - sin(j * .4 + now / 60) * 5; if (u < 0 || u > L) continue; sq(g, d < 8 ? '#ffffff' : d < 24 ? '#c8f4ff' : d < 50 ? '#5ab8d8' : '#2a7090', q.x + cos(f) * u - sin(f) * j, q.y + sin(f) * u + cos(f) * j - 8 * sin(d / 80 * PI), 6, 6); } g.globalAlpha = 1; }
    else if (q.look === 'ring') { const r = ENFORCER.reachOf(q); if (q.t < q.wu + q.act) for (let i = 0, n = floor(r / 3) + 12; i < n; i++) { const v = i / n * TAU, h = 6 + 5 * sin(v * 9 + now / 70); sq(g, '#2a7090', q.x + cos(v) * (r - 6), q.y + sin(v) * (r - 6), 6, 4); sq(g, '#7ad0e8', q.x + cos(v) * r, q.y + sin(v) * r - h / 2, 4, 6); sq(g, '#f0feff', q.x + cos(v) * (r + 3), q.y + sin(v) * (r + 3) - h, 4, 2); } }
    else if (q.look === 'shot' || q.look === 'snap') { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), u = min(1, (q.t - q.wu) / q.act); if (q.t < q.wu + q.act) { const x = q.x + cos(f) * L * u, y = q.y - 22 + sin(f) * L * u, k = floor(now / 45); if (k % 2) thing(g, 'spin', x, y, 0, false); else thing(g, 'axe', x, y, k >> 1, k % 4 > 1); for (let i = 1; i < 6; i++) { g.globalAlpha = .5 - i * .08; sq(g, '#f4fff8', x - cos(f) * i * 12, y - sin(f) * i * 12, 6, 4); } g.globalAlpha = 1; } }
    else if (q.look === 'harpoon') { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), u = min(1, (q.t - q.wu) / .12); if (q.t < q.wu + .2) { g.save(); g.translate(even(q.x + cos(f) * L * u), even(q.y - 18 + sin(f) * L * u)); g.rotate(f + PI); frame(g, anim('blade')[0], 0, 0, false); g.restore(); } for (let d = 8; d < 50; d += 6) { g.globalAlpha = a * .7; sq(g, '#e8f4ff', q.x + cos(f) * max(0, L * u - d), q.y - 18 + sin(f) * max(0, L * u - d), 4, 2); } g.globalAlpha = 1; }
    else if (q.look === 'cargo') { if (t < .55) { const x = even(q.x), y = even(q.y); g.globalAlpha = min(1, (1 - t / .55) * 2); g.fillStyle = '#180e18'; g.fillRect(x - 18, y - 30, 36, 32); g.fillStyle = '#a8713f'; g.fillRect(x - 16, y - 28, 32, 28); g.fillStyle = '#c89058'; g.fillRect(x - 16, y - 28, 32, 8); g.fillStyle = '#744a2c'; for (let i = 0; i < 14; i++) g.fillRect(x - 14 + i * 2, y - 20 + i, 4, 4); g.fillRect(x - 16, y - 12, 32, 2); g.globalAlpha = 1; } for (let i = 0; i < 12; i++) sq(g, i & 1 ? '#c89058' : '#744a2c', q.x + cos(i * 2.4) * (10 + t * 46), q.y - sin(t * PI) * (14 + (i % 4) * 7) + sin(i * 2.4) * 16, 6, 2); }
    if (q.look === 'drop' || q.look === 'reel' || q.look === 'shot' || q.look === 'charge') { const x = q.s === 'line' ? q.x2 : q.x, y = q.s === 'line' ? q.y2 : q.y; rubble(g, x, y, t, q.look === 'drop' ? 58 : 34); }
    if (q.look === 'grave') { g.fillStyle = `rgba(230,250,255,${a * .7})`; const B = ENCOUNTER.arena().box; g.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); }
  }
  function rubble(g, x, y, t, r) { if (t >= 1) return; g.globalAlpha = 1 - t; for (let i = 0; i < 34; i++) { const v = i / 34 * TAU; sq(g, i & 1 ? '#fff0d0' : '#d8b488', x + cos(v) * r * (.4 + t * .8), y + sin(v) * r * (.3 + t * .55), 4, 4); } for (let i = 0; i < 12; i++) sq(g, i & 1 ? '#8a7868' : '#5e4a48', x + cos(i * 2.3) * (10 + t * r), y - sin(PI * t) * (10 + (i % 5) * 6) + sin(i * 2.3) * r * .4, 6, 4); g.globalAlpha = 1; }
  function top(g, now) {
    const s = S(); for (const q of s.strikes) if (q.t >= q.wu) blow(g, q, min(1, (q.t - q.wu) / .45), now);
    for (const q of s.fx) {
      if (q.f === 'burst' || q.f === 'quake') { rubble(g, q.x, q.y, min(1, q.t / .7), q.f === 'quake' ? 80 : 40); if (q.f === 'quake' && q.t < .5) for (let i = 0; i < 60; i++) { const v = i / 60 * TAU; sq(g, '#fff4d8', q.x + cos(v) * q.t * 380, q.y + sin(v) * q.t * 260, 4, 4); } }
      if (q.f === 'dust') { g.globalAlpha = max(0, .7 - q.t); for (let i = 0; i < 7; i++) sq(g, '#b8a494', q.x + cos(i * 2.4) * (8 + q.t * 30), q.y - 2 + sin(i * 2.4) * 8 - q.t * 14, 6, 4); g.globalAlpha = 1; }
      if (q.f === 'swell') { const k = min(1, q.t / q.d); for (let i = 0; i < 70; i++) { const u = (q.t * .9 + i / 70) % 1, v = i * 2.399, R = 260 * (1 - u); g.globalAlpha = u * k; sq(g, i % 3 ? '#7ad0e8' : '#f0feff', q.x + cos(v) * R, q.y - 30 + sin(v) * R * .6, 4, 4); } g.globalAlpha = 1; }
      if (q.f === 'parry') { const a = 1 - min(1, q.t / .4); for (let i = 0; i < 10; i++) { const v = i / 10 * TAU; for (let j = 2; j < 6; j++) { g.globalAlpha = a; sq(g, j < 4 ? '#ffffff' : '#ffd060', q.x + cos(v) * (j * 5 + q.t * 60), q.y + sin(v) * (j * 4 + q.t * 40), 4, 4); } } g.globalAlpha = 1; }
    }
  }

  // ---------- the whole screen ----------
  let px = 0, py = 0, on = 0;
  function lens(x, y) { const s = S(), c = s.cam; if (!ENFORCER.here) { on = 0; return null; } if (!c && on < .01) { on = 0; px = 0; return null; } on += ((c && s.cine ? 1 : 0) - on) * PX.ease(.07); if (c) { if (!px) { px = x; py = y; } px += (c.x - px) * PX.ease(.08); py += (c.y - py) * PX.ease(.08); } if (on < .01) { px = 0; return null; } return [x + (px - x) * on, y + (py - y) * on]; }
  function screen() { hud(ENFORCER.here); } // the picture is never stretched for a scene: that would blur it

  // ---------- the bar, the words, the card ----------
  const css = `#enf{position:absolute;left:50%;bottom:122px;width:600px;transform:translateX(-50%);opacity:0;transition:opacity .5s}#enf.on{opacity:1}#enf::before{content:"";position:absolute;z-index:-1;inset:-20px -80px -12px;background:radial-gradient(ellipse 50% 50% at center,rgba(14,13,14,.86) 35%,transparent)}
#enf .a{display:flex;justify-content:space-between;align-items:flex-end;text-shadow:0 2px 0 #0b0a0b,0 0 6px #0b0a0b}#enf .n{font-family:var(--head);font-size:29px;line-height:26px;color:#e8fcf8;white-space:nowrap}#enf .n small{font-family:var(--body);font-size:16px;color:#7ad8c8;margin-left:10px}#enf .h{font-size:16px;color:#d8e4e0;white-space:nowrap}
#enf .d{margin-left:16px;color:#ffb0a0}#enf .d b{display:inline-block;width:9px;height:9px;margin-left:5px;border:2px solid #e2705a;background:#1c1714}#enf .d b.o{background:#ff5a42}#enf .d.last{color:#fff;background:#b0321e;padding:0 8px}
#enf .b{position:relative;height:15px;margin:6px 0 5px;background:#1c1714;border:2px solid #d8a244;box-shadow:0 0 0 2px #120c10,0 0 14px rgba(110,220,200,.3)}#enf .b i,#enf .b b{position:absolute;left:0;top:0;bottom:0;width:100%}#enf .b b{background:#e8c890}#enf .b i{background:linear-gradient(#ff9a7a,#d03c34 45%,#8a1e28)}#enf .b s{position:absolute;top:-5px;bottom:-5px;width:3px;background:#fff8dc;box-shadow:0 0 0 1px #3a2a1a}#enf .b div{position:absolute;left:0;bottom:-6px;height:3px;background:#fff}
#enfw{position:absolute;left:50%;bottom:200px;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .2s;text-shadow:0 2px 0 #0b0a0b,0 0 8px #0b0a0b;white-space:nowrap}#enfw.on{opacity:1}#enfw b{display:block;font-weight:400;font-size:28px;line-height:27px;color:#8ef0dc}#enfw span{font-size:18px;color:#fff}#enfw.big{bottom:330px}#enfw.big b{font-size:56px;line-height:54px;color:#fff}#enfw.big span{font-size:24px;color:#ffb060}
#enfsay{position:absolute;left:50%;top:54px;transform:translateX(-50%);width:max-content;max-width:620px;padding:7px 22px;font-size:22px;line-height:1.15;text-align:center;color:#fff6dc;background:linear-gradient(90deg,transparent,rgba(18,14,16,.9) 16%,rgba(18,14,16,.9) 84%,transparent);opacity:0;transition:opacity .25s}#enfsay.on{opacity:1}#enfsay small{display:block;font-size:14px;color:#7ad8c8}#enfsay.low{top:auto;bottom:88px;font-size:26px}
#enfbars{position:absolute;inset:0;opacity:0;transition:opacity .5s}#enfbars.on{opacity:1}#enfbars::before,#enfbars::after{content:"";position:absolute;left:0;right:0;height:70px;background:#07060a}#enfbars::before{top:0}#enfbars::after{bottom:0}#enfbars span{position:absolute;right:24px;bottom:22px;z-index:1;font-size:17px;color:#b8aa8c}
#enfcard{position:absolute;left:0;right:0;top:56%;text-align:center;opacity:0;transition:opacity .5s;text-shadow:0 3px 0 #0b0a0b,0 0 22px #0b0a0b}#enfcard.on{opacity:1}#enfcard b{display:block;font-family:var(--head);font-weight:400;font-size:66px;line-height:66px;color:#e8fcf8}#enfcard i{font-style:normal;display:block;font-size:26px;color:#7ad8c8}#enfcard.lost b{color:#ff8a72}#enfcard.lost i{color:#e8b0a0}#enfcard.end{top:22%;padding:14px 0;background:linear-gradient(90deg,transparent,rgba(14,12,16,.82) 25%,rgba(14,12,16,.82) 75%,transparent)}
#enfcard table{margin:8px auto 0;border-spacing:18px 1px;font-size:21px;color:#e8d9b6}#enfcard td{text-align:left}#enfcard td+td{text-align:right}#enfcard tr.me td{color:#ffe08a}
#hud.enfcine>:not(#enfbars):not(#enfsay):not(#enfcard){visibility:hidden}#hud.enf #boss,#hud.enf #quest{display:none}#hud.enf #prompts{opacity:.4}`;
  let el = null; const keys = {}; const put = (k, node, v) => { if (keys[k] !== v) { keys[k] = v; node.innerHTML = v; } }, esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const cls = (n, c, v) => { if (n.classList.contains(c) !== !!v) n.classList.toggle(c, !!v); }, wid = (n, v) => { v = v.toFixed(2) + '%'; if (n.style.width !== v) n.style.width = v; };
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); const h = document.getElementById('hud'), mk = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; h.appendChild(d); return d; };
    el = { h, bars: mk('enfbars', '<span></span>'), box: mk('enf', `<div class="a"><div class="n">Salvage Enforcer<small>Keeper of the hidden hold</small></div><div class="h"><span class="hp"></span><span class="d"></span></div></div><div class="b"><b></b><i></i><s style="left:${ENFORCER.CFG.last * 100}%"></s><div></div></div>`), w: mk('enfw'), say: mk('enfsay'), card: mk('enfcard') };
    el.hp = el.box.querySelector('.hp'); el.falls = el.box.querySelector('.d'); el.lag = el.box.querySelector('.b b'); el.i = el.box.querySelector('.b i'); el.po = el.box.querySelector('.b div');
  }
  const table = (L) => `<table>${L.map((q, i) => `<tr class="${q[3] ? 'me' : ''}"><td>${i + 1}. ${esc(q[0])}</td><td>${q[4].toLocaleString('en')} damage</td><td>${q[1]}%</td><td>${q[2]} parried</td></tr>`).join('')}</table>`;
  function hud(here) {
    if (!el) { if (!here) return; build(); } const s = S(), e = here ? ENFORCER.boss() : null, cine = here && !!s.cine, card = here && (s.card || s.result), fight = here && ENCOUNTER.on;
    cls(el.h, 'enfcine', cine); cls(el.h, 'enf', fight); cls(el.bars, 'on', cine); if (cine) put('skip', el.bars.firstChild, G.skipKey() + ' to skip'); cls(el.box, 'on', e && fight && !cine);
    if (e && fight) { wid(el.i, 100 * max(0, e.hp) / e.maxHp); wid(el.lag, 100 * max(e.hp / e.maxHp, s.shown)); wid(el.po, 100 * max(0, min(1, e.poise / ENFORCER.CFG.poise))); put('hp', el.hp, `${max(0, Math.ceil(e.hp)).toLocaleString('en')} / ${e.maxHp.toLocaleString('en')}`); const F0 = ENFORCER.CFG.falls, f = min(F0, s.falls || 0); put('falls', el.falls, `Crew deaths ${f}/${F0}` + Array.from({ length: F0 }, (_, i) => `<b class="${i < f ? 'o' : ''}"></b>`).join('')); cls(el.falls, 'last', f === F0 - 1); }
    cls(el.w, 'on', here && s.warn && !cine); if (here && s.warn) { put('w', el.w, `<b>${esc(s.warn.name)}</b><span>${esc(s.warn.t)}</span>`); cls(el.w, 'big', s.warn.big); } cls(el.say, 'on', here && s.say); cls(el.say, 'low', cine); if (here && s.say) put('say', el.say, `<small>Salvage Enforcer</small>${esc(s.say.t)}`);
    cls(el.card, 'on', card); cls(el.card, 'end', here && !!s.result); cls(el.card, 'lost', here && !s.result && s.card && s.card.lost);
    if (card) put('card', el.card, s.result ? `<b>Enforcer defeated</b><i>Who did what</i>${table(s.result.crew)}` : s.card.lost ? '<b>Sent to the bottom</b><i>The crew has fallen three times</i>' : '<b>Salvage Enforcer</b><i>Keeper of the hidden hold</i>');
  }
  const load = () => { pic('enforcer'); };
  // the face in the talk window
  function portrait() { const [sx, sy, w, h] = F().rects[anim('idle')[0]], c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const img = pic('enforcer'), paint = () => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, w, h, 0, 0, w * 3, h * 3); }; if (img.complete && img.width) paint(); else img.addEventListener('load', paint, { once: true }); return c; }
  return { init(g) { G = g; load(); }, show, ground, top, lens, screen, portrait, fallen };
})();
