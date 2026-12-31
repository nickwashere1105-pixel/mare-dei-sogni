// Hakuba's fight: what you see. Nick's sheet of him, the warnings on the floor, the cuts, the bar, the card. It only reads HAKUBA.S and never decides anything.
// The language of the warnings, as in the other boss fights: fan = a swing · road = he comes along it.
'use strict';
window.HAKUBA_VIEW = (() => {
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI } = Math, TAU = PI * 2; let G = null; const S = () => HAKUBA.S;
  const even = (v) => round(v / 2) * 2, sq = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  let img = null; const pic = () => { if (!img) { img = new Image(); img.src = 'art/quest2/quest2.png'; } return img; };
  // a few frames of the sheet were cut as two figures in one: those are left out
  let sets = null; const anim = (n) => { if (!sets) { const h = QUEST2_FRAMES.sets.hakuba; sets = { ...h, walk: h.walk.slice(1), step: [h.step[0]], call: [h.call[0]] }; } return sets[n] || sets.idle; };

  // ---------- his figure: every pixel of the sheet is one pixel of the world ----------
  const tinted = typeof document === 'undefined' ? null : document.createElement('canvas');
  function frame(g, i, x, y, left, o = {}) {
    let [sx, sy, w, h, ax] = QUEST2_FRAMES.rects[i], src = pic(); if (!src.complete || !src.width) return;
    if (o.tint && tinted) { tinted.width = w; tinted.height = h; const t = tinted.getContext('2d'); t.drawImage(src, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.fillStyle = o.tint; t.fillRect(0, 0, w, h); src = tinted; sx = sy = 0; }
    g.save(); g.imageSmoothingEnabled = false; if (o.alpha != null) g.globalAlpha = o.alpha; g.translate(even(x), even(y)); if (left) g.scale(-1, 1); g.drawImage(src, sx, sy, w, h, -ax, -h + 1, w, h);
    if (window.CHUNK && o.alpha == null) CHUNK.sharp(g, pic(), QUEST2_FRAMES.rects[i][0], QUEST2_FRAMES.rects[i][1], w, h, -ax, -h + 1);
    g.restore();
  }
  const at = (b) => { const L = anim(b.pose); return L[b.pd > 0 ? min(L.length - 1, floor(b.pt / b.pd * L.length)) : floor(b.pt * (b.pose === 'idle' ? 3 : b.pose === 'walk' ? 10 : 14)) % L.length]; };
  const shadow = (g, x, y, r = 18) => { g.fillStyle = 'rgba(14,8,24,.38)'; g.beginPath(); g.ellipse(even(x), even(y), r, r * .34, 0, 0, TAU); g.fill(); };
  function show(g, e) {
    const b = e.b; if (!b || !e.alive) return; const x = e.x, y = e.y;
    shadow(g, x, y); if (b.pose === 'dash' || b.pose === 'call' || b.pose === 'cross') for (let i = 3; i >= 1; i--) frame(g, at(b), x + (b.left ? 1 : -1) * i * 14, y, b.left, { alpha: .34 - i * .08, tint: 'rgba(150,190,255,.9)' });
    frame(g, at(b), x, y, b.left, { tint: e.flash > 0 ? 'rgba(255,255,255,.85)' : e.state === 'parried' || e.state === 'stagger' ? 'rgba(255,220,120,.22)' : null });
    if (e.state === 'stagger' || e.state === 'parried') for (let i = 0; i < 4; i++) { const a = performance.now() / 180 + i * TAU / 4; sq(g, '#ffe070', x + cos(a) * 14, y - 64 + sin(a) * 5, 4, 4); }
  }

  // ---------- on the floor ----------
  const HOT = '255,120,50';
  function warnOf(g, q, now) {
    const k = min(1, q.t / q.wu), left = q.wu - q.t, blink = left < .16 && floor(now / 45) % 2;
    const fill = blink ? 'rgba(255,250,225,.55)' : `rgba(${HOT},${.08 + .14 * k})`, edge = blink ? '#fff8e8' : '#ffb050'; g.save(); g.lineWidth = 2; g.strokeStyle = edge;
    if (q.s === 'circle') { g.fillStyle = fill; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); g.stroke(); }
    else if (q.s === 'arc') { for (const [r, c] of [[q.r, fill], [q.r * k, `rgba(255,206,110,${.1 + .18 * k})`]]) { g.fillStyle = c; g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, max(1, r), q.f - q.h, q.f + q.h); g.fill(); } g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, q.r, q.f - q.h, q.f + q.h); g.closePath(); g.stroke(); }
    else { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), nx = -sin(f), ny = cos(f), band = (w) => { g.beginPath(); g.moveTo(q.x + nx * w, q.y + ny * w); g.lineTo(q.x2 + nx * w, q.y2 + ny * w); g.lineTo(q.x2 - nx * w, q.y2 - ny * w); g.lineTo(q.x - nx * w, q.y - ny * w); g.closePath(); }; band(q.half); g.fillStyle = fill; g.fill(); g.stroke(); band(max(.5, q.half * k)); g.fillStyle = `rgba(${HOT},${.1 + .16 * k})`; g.fill();
      for (let u = (now / 12) % 34; u < L - 8; u += 34) for (let j = -3; j <= 3; j++) sq(g, `rgba(255,232,170,${.2 + .5 * k})`, q.x + cos(f) * (u - abs(j) * 2) + nx * j * q.half / 5, q.y + sin(f) * (u - abs(j) * 2) + ny * j * q.half / 5); }
    g.restore();
  }
  function ground(g, now) { for (const q of S().strikes) if (q.t < q.wu) warnOf(g, q, now);
    for (const q of S().fx) { if (q.f === 'cue') { const k = min(1, q.t / .55); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + q.t * 6, r = 26 - 14 * k + (i % 3) * 3; sq(g, i % 2 ? '#d8ecff' : '#8ab8ff', q.x + cos(a) * r, q.y + sin(a) * r * .5); } for (let i = 0; i < 5; i++) sq(g, 'rgba(200,230,255,.8)', q.x - 8 + i * 4, q.y - ((q.t * 70 + i * 11) % 36), 2, 6); }
      if (q.f === 'sword') { const k = min(1, q.t / .45), y = q.y - 26 * (1 - k * k); g.save(); g.translate(even(q.x), even(y)); g.rotate((1 - k) * 4 + .12); g.fillStyle = '#14101c'; g.fillRect(-20, -3, 44, 6); g.fillStyle = '#e8f4ff'; g.fillRect(-12, -1, 34, 2); g.fillStyle = '#c89a48'; g.fillRect(-18, -5, 4, 10); g.fillStyle = '#6a3a9a'; g.fillRect(-22, -1, 6, 2); g.restore(); } }
  }

  // ---------- over the bodies ----------
  // the path of an edge through the air: a white crescent with a pale blue back, as on his sheet
  function crescent(g, x, y, r, a0, a1, thick, al) {
    if (al <= .02 || a1 - a0 === 0) return; const step = 2.2 / r, n = max(2, floor(abs(a1 - a0) / step));
    for (let i = 0; i <= n; i++) { const u = i / n, v = a0 + (a1 - a0) * u, w = max(2, thick * Math.pow(u, 1.5) * min(1, (1 - u) * 9 + .25)); for (let d = 0; d < w; d += 2) { const k = d / w; g.globalAlpha = al * min(1, u * 1.8) * (k > .8 ? .55 : 1); sq(g, d === 0 ? '#5a78b0' : d < 4 ? '#ffffff' : k < .5 ? '#e4f4ff' : k < .8 ? '#8fc4ee' : '#5a8ac0', x + cos(v) * (r + 2 - d), y + sin(v) * (r + 2 - d) * .82, 3, 3); } }
    g.globalAlpha = 1;
  }
  const glint = (g, x, y, r, al) => { if (al <= .02) return; g.globalAlpha = min(1, al); for (let d = -r; d <= r; d += 2) { sq(g, abs(d) < r / 3 ? '#ffffff' : '#8fc4ee', x + d, y); sq(g, abs(d) < r / 3 ? '#ffffff' : '#8fc4ee', x, y + d * .8); } g.globalAlpha = 1; };
  function blow(g, q) {
    const since = q.t - q.wu;
    if (q.s === 'arc') { const head = min(1, since / .09), tail = max(0, (since - .07) / .18), v0 = q.f - q.h, span = q.h * 2, hv = v0 + span * head, big = q.look === 'heavy';
      crescent(g, q.x, q.y - 18, q.r - 8, v0 + span * min(head, tail), hv, big ? 34 : 18, 1.5 - since * 4); crescent(g, q.x, q.y - 12, q.r - (big ? 40 : 28), v0 + span * min(head, tail * 1.2), v0 + span * head * .9, big ? 16 : 8, 1 - since * 4);
      if (since < .2) glint(g, q.x + cos(hv) * (q.r - 8), q.y - 18 + sin(hv) * (q.r - 8) * .82, big ? 18 : 9, 1 - since * 4); }
    else if (q.s === 'line') { const f = atan2(q.y2 - q.y, q.x2 - q.x), L = hypot(q.x2 - q.x, q.y2 - q.y), u = min(1, since / q.act), fade = max(0, 1 - max(0, since - q.act) * 3.4);
      // the cut left in the air along the way he went
      for (let d = 0; d < L * u; d += 2) { const w = sin(d / L * PI) * 7 * fade; for (let j = -w; j <= w; j += 2) { g.globalAlpha = fade; sq(g, abs(j) < 2 ? '#ffffff' : abs(j) < 4 ? '#c8e4ff' : '#5a8ac0', q.x + cos(f) * d - sin(f) * j, q.y - 20 + sin(f) * d + cos(f) * j); } } g.globalAlpha = 1;
      if (since > q.act && since < q.act + .2) glint(g, q.x2, q.y2 - 20, 20, 1 - (since - q.act) * 5); }
  }
  function top(g, now) {
    for (const q of S().strikes) if (q.t >= q.wu) blow(g, q);
    for (const q of S().fx) {
      if (q.f === 'ghost') { shadow(g, q.x, q.y, 12); frame(g, anim('step')[0], q.x, q.y, q.left, { alpha: max(0, .5 - q.t * 1.4), tint: 'rgba(150,190,255,.9)' }); }
      // the reflection: pale, broken into slices, and it comes no nearer than a few steps
      if (q.f === 'mirage') { const k = min(1, q.t / q.d), a = sin(k * PI) * .42, x = q.x + (q.left ? -1 : 1) * k * 30; frame(g, anim('dashwind')[0], x + sin(now / 60) * 2, q.y, q.left, { alpha: a, tint: 'rgba(110,170,255,.95)' }); for (let i = 0; i < 5; i++) sq(g, `rgba(200,232,255,${(a * 1.4).toFixed(2)})`, x - 20 + sin(now / 90 + i) * 8, q.y - 10 - i * 10, 40, 2); }
      if (q.f === 'gather') for (let i = 0; i < 24; i++) { const u = (q.t * 1.4 + i / 24) % 1, a = i * 2.399, r = 46 * (1 - u); sq(g, i % 2 ? '#ffffff' : '#8fc4ee', q.x + cos(a) * r, q.y - 30 + sin(a) * r * .8, 2, 4); }
      if (q.f === 'parry') { const t = min(1, q.t / .4); glint(g, q.x, q.y, 18 + t * 14, 1.4 - t * 1.4); for (let i = 0; i < 12; i++) { const v = i / 12 * TAU + .2; for (let j = 0; j < 4; j++) { g.globalAlpha = 1 - t; sq(g, j < 2 ? '#ffffff' : '#8fc4ee', q.x + cos(v) * (10 + t * 34 + j * 3), q.y + sin(v) * (8 + t * 26 + j * 2)); } } g.globalAlpha = 1; }
    }
  }

  // ---------- the camera of a scene ----------
  let px = 0, py = 0, on = 0;
  function lens(x, y) { const s = S(), c = s.cam; if (!HAKUBA.here) { on = 0; return null; } if (!c && on < .01) { on = 0; px = 0; return null; } on += ((c && s.cine ? 1 : 0) - on) * PX.ease(.07); if (c) { if (!px) { px = x; py = y; } px += (c.x - px) * PX.ease(.08); py += (c.y - py) * PX.ease(.08); } if (on < .01) { px = 0; return null; } return [x + (px - x) * on, y + (py - y) * on]; }

  // ---------- the bar, the words, the card ----------
  const css = `#hak{position:absolute;left:50%;bottom:122px;width:600px;transform:translateX(-50%);opacity:0;transition:opacity .5s}#hak.on{opacity:1}#hak::before{content:"";position:absolute;z-index:-1;inset:-20px -80px -12px;background:radial-gradient(ellipse 50% 50% at center,rgba(12,10,20,.86) 35%,transparent)}
#hak .a{display:flex;justify-content:space-between;align-items:flex-end;text-shadow:0 2px 0 #0b0a0b,0 0 6px #0b0a0b}#hak .n{font-family:var(--head);font-size:29px;line-height:26px;color:#eef4ff;white-space:nowrap}#hak .n small{font-family:var(--body);font-size:16px;color:#a8c0f0;margin-left:10px}#hak .h{font-size:16px;color:#d8e0f0;white-space:nowrap}
#hak .d{margin-left:16px;color:#ffb0a0}#hak .d b{display:inline-block;width:9px;height:9px;margin-left:5px;border:2px solid #e2705a;background:#1c1714}#hak .d b.o{background:#ff5a42}
#hak .b{position:relative;height:15px;margin:6px 0 5px;background:#17141f;border:2px solid #b8a0e0;box-shadow:0 0 0 2px #120c18,0 0 14px rgba(150,180,255,.35)}#hak .b i,#hak .b em{position:absolute;left:0;top:0;bottom:0;width:100%}#hak .b em{background:#e8e0ff}#hak .b i{background:linear-gradient(#f4f8ff,#8fa8ee 45%,#4a4aa0)}#hak .b div{position:absolute;left:0;bottom:-6px;height:3px;background:#fff}
#hakw{position:absolute;left:50%;bottom:200px;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .2s;text-shadow:0 2px 0 #0b0a0b,0 0 8px #0b0a0b;white-space:nowrap}#hakw.on{opacity:1}#hakw b{display:block;font-weight:400;font-size:28px;line-height:27px;color:#c8d8ff}#hakw span{font-size:18px;color:#fff}
#hakbars{position:absolute;inset:0;opacity:0;transition:opacity .5s}#hakbars.on{opacity:1}#hakbars::before,#hakbars::after{content:"";position:absolute;left:0;right:0;height:70px;background:#07060a}#hakbars::before{top:0}#hakbars::after{bottom:0}#hakbars span{position:absolute;right:24px;bottom:22px;z-index:1;font-size:17px;color:#b8aa8c}
#hakcard{position:absolute;left:0;right:0;top:56%;text-align:center;opacity:0;transition:opacity .5s;text-shadow:0 3px 0 #0b0a0b,0 0 22px #0b0a0b}#hakcard.on{opacity:1}#hakcard b{display:block;font-family:var(--head);font-weight:400;font-size:66px;line-height:66px;color:#eef4ff}#hakcard i{font-style:normal;display:block;font-size:26px;color:#a8c0f0}#hakcard.lost b{color:#ff8a72}#hakcard.lost i{color:#e8b0a0}#hakcard.end{top:22%}
#hud.hakcine>:not(#hakbars):not(#hakcard){visibility:hidden}#hud.hak #boss,#hud.hak #quest{display:none}#hud.hak #prompts{opacity:.4}`;
  let el = null; const keys = {}; const put = (k, node, v) => { if (keys[k] !== v) { keys[k] = v; node.innerHTML = v; } };
  const cls = (n, c, v) => { if (n.classList.contains(c) !== !!v) n.classList.toggle(c, !!v); }, wid = (n, v) => { v = v.toFixed(2) + '%'; if (n.style.width !== v) n.style.width = v; };
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); const h = document.getElementById('hud'), mk = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; h.appendChild(d); return d; };
    el = { h, bars: mk('hakbars', '<span></span>'), box: mk('hak', '<div class="a"><div class="n">Hakuba<small>The other side of Cavendish</small></div><div class="h"><span class="hp"></span><span class="d"></span></div></div><div class="b"><em></em><i></i><div></div></div>'), w: mk('hakw'), card: mk('hakcard') };
    el.hp = el.box.querySelector('.hp'); el.falls = el.box.querySelector('.d'); el.lag = el.box.querySelector('.b em'); el.i = el.box.querySelector('.b i'); el.po = el.box.querySelector('.b div');
  }
  function screen() {
    const here = HAKUBA.here; if (!el) { if (!here) return; build(); } const s = S(), e = here ? HAKUBA.boss() : null, cine = here && !!s.cine, card = here && (s.card || s.result), fight = here && ENCOUNTER.on;
    cls(el.h, 'hakcine', cine); cls(el.h, 'hak', fight); cls(el.bars, 'on', cine); if (cine) put('skip', el.bars.firstChild, s.cine.n === 'end' ? '' : G.skipKey() + ' to skip'); cls(el.box, 'on', e && fight && !cine);
    if (e && fight) { wid(el.i, 100 * max(0, e.hp) / e.maxHp); wid(el.lag, 100 * max(e.hp / e.maxHp, s.shown)); wid(el.po, 100 * max(0, min(1, e.poise / HAKUBA.CFG.poise))); put('hp', el.hp, `${max(0, Math.ceil(e.hp)).toLocaleString('en')} / ${e.maxHp.toLocaleString('en')}`); const F0 = HAKUBA.CFG.falls, f = min(F0, s.falls || 0); put('falls', el.falls, `Crew deaths ${f}/${F0}` + Array.from({ length: F0 }, (_, i) => `<b class="${i < f ? 'o' : ''}"></b>`).join('')); }
    cls(el.w, 'on', here && s.warn && !cine); if (here && s.warn) put('w', el.w, `<b>${s.warn.name}</b><span>${s.warn.t}</span>`);
    cls(el.card, 'on', card); cls(el.card, 'end', here && !!s.result); cls(el.card, 'lost', here && !s.result && s.card && s.card.lost);
    if (card) put('card', el.card, s.result ? '<b>The knocks stop</b><i>Hakuba is subdued</i>' : s.card.lost ? '<b>The rehearsal ends</b><i>The crew has fallen three times</i>' : '<b>Hakuba</b><i>The other side of Cavendish</i>');
  }
  return { init(g) { G = g; pic(); }, show, ground, top, lens, screen };
})();
