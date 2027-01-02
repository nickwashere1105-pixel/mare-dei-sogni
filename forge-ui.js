// Mare dei Sogni: the shipwright's forge. A page of the ship's windows where the order is made (every part and its colour, with Nick's sword art), and the forging itself:
// heat the steel, hammer it, quench it. How well those three go is the grade of the sword. Nothing is taken from the bag until the sword is finished.
'use strict';
{
  const { page, H, state: S1 } = SHIPUI, { esc, num, btn, msg, cost } = H, F = FORGE, G = () => window.GAME, SH = CREWSHIP, { min, max, floor, round, abs, sin, random } = Math;
  const may = () => G().profession() === 'wright' || !!(window.MDSGATE && MDSGATE.isolated);
  const order = F.plain();
  const worn = (e) => { const s = G().inv.slotOf(e.uid); return !!s && !s.startsWith('q'); };
  const mine = (k) => G().inv.items.filter((e) => e.id === k && !worn(e)).reduce((a, e) => a + e.qty, 0) + (SH.stats.join ? SH.mem.chest.filter((e) => e.id === k).reduce((a, e) => a + e.qty, 0) : 0);
  const have = (k) => mine(k) + (SH.can('craft') ? SH.doc.hold[k] || 0 : 0);
  const missing = (c) => Object.entries(c).some(([k, n]) => have(k) < n);
  const names = (L) => L.map((q) => (typeof q === 'string' ? q : q.name));

  // the finished sword: the bag pays first, then the private chest, then the crew hold
  async function hammered(score) {
    const q = F.gradeOf(score), c = F.cost(order), pay = {};
    for (const [k, n] of Object.entries(c)) {
      const have1 = () => G().inv.items.filter((e) => e.id === k && !worn(e)).reduce((a, e) => a + e.qty, 0);
      for (const e of [...SH.mem.chest]) if (have1() < n && e.id === k) SH.chestTake(e.uid, min(n - have1(), e.qty));
      const take = min(n, have1()); if (take > 0) pay[k] = take;
    }
    const id = F.make({ ...order, q }); F.ensure(id);
    const a = await SH.ask({ t: 'smith', o: { ...order }, prof: may() ? 'wright' : G().profession() }, { pay });
    if (!a.ok) return { ok: 0, why: a.why };
    G().inv.add(id, 1); G().notify(ITEMS.DB[id], 1); G().save(); order.n = '';
    return { ok: 1, say: `Forged: ${ITEMS.DB[id].name}.`, id };
  }

  page('forge', {
    title: 'The forge', sub: 'choose every part, then work the steel',
    open: () => { S1.msg = null; },
    main: () => `<div class="list">${F.PARTS.map(([k, label, L]) => `<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:6px"><h4 style="width:140px;flex:none;border:0;margin:2px 0">${label}</h4><div class="chips" style="margin:0">${names(L).map((n, i) => `<div data-a="set" data-v="${k}:${i}" class="${order[k] === i ? 'on' : ''}">${L[i].hex ? `<span style="display:inline-block;width:16px;height:16px;margin-right:7px;background:${L[i].hex};box-shadow:0 0 0 2px #000"></span>` : ''}${esc(n)}</div>`).join('')}</div></div>`).join('')}<p class="dim">The grade comes from your hammer work: ${F.GRADES.slice(1).map((g) => g.name).join(', ')}.</p></div>`,
    side: () => { const c = F.cost(order), no = missing(c); return `<div data-preview style="height:250px;margin:-8px 0 2px;display:flex;justify-content:center"></div><input data-name type="text" class="ui-click" maxlength="${F.NAME_MAX}" placeholder="Name your sword" value="${esc(order.n)}" autocomplete="off" spellcheck="false" style="font:inherit;font-size:26px;width:100%;box-sizing:border-box;padding:4px 12px;margin:0 0 6px;color:#f4d488;background:#0b0e15;border:3px solid #6b4e2c;outline:none">${cost(c, have)}${msg()}<div class="low">${may() ? btn('light', 'Light the forge', { cls: 'go', off: no }) : '<p class="no">Only the shipwright of the crew can forge.</p>'}</div>`; },
    after: (s, root) => { const name = root.querySelector('[data-name]'); if (name) { name.oninput = () => { order.n = name.value; }; name.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); name.blur(); } }; } const at = root.querySelector('[data-preview]'); if (!at) return; const im = F.picture(order); im.style.cssText = 'height:100%;aspect-ratio:1'; at.appendChild(im); },
    tick: () => !anvil.on,
    close: () => anvil.stop(),
    act: {
      set: (v) => { const [k, i] = v.split(':'); order[k] = +i; S1.msg = null; G().blip(480, .03); SHIPUI.render(); },
      light: () => { if (!may() || missing(F.cost(order))) return; return new Promise((done) => anvil.start((score) => { if (score == null) return done({ ok: 0, why: 'You let the fire die. Nothing was used.' }); hammered(score).then(done); })); },
    },
  });

  // ================= the moves of a forged blade =================
  // whoever holds the sword chooses its F and Y among the moves of every blade. s.arg = the sword in the bag (uid); the choice is written into its id
  const sword = (s) => G().inv.get(s.arg);
  const keyName = (a) => { const IN = G().IN, pad = IN.device === 'pad', b = IN.binds[a][pad ? 'pad' : 'kb']; return b ? IN.name(b) : pad ? '2nd' : '—'; };
  const moveName = (m) => (m ? SWORDS.MOVES[m].name : 'choose a move');
  let pick = { f: '', y: '', slot: 'f' };
  page('bladeart', {
    title: 'Sword moves', sub: 'two moves, from every blade there is',
    open: (s) => { S1.msg = null; const e = sword(s), o = e && F.parse(e.id); pick = { f: (o && o.f) || '', y: (o && o.y) || '', slot: 'f' }; },
    main: () => `<div class="list">${F.blades().map((b) => `<div style="display:flex;gap:12px;align-items:center;margin-bottom:6px"><h4 style="width:230px;flex:none;border:0;margin:0">${esc(ITEMS.DB[b.id].name)}</h4><div class="chips" style="margin:0">${b.moves.map((m) => `<div data-a="pick" data-v="${m}" class="${pick.f === m || pick.y === m ? 'on' : ''}">${esc(SWORDS.MOVES[m].name)}</div>`).join('')}</div></div>`).join('')}</div>`,
    side: (s) => { const e = sword(s), d = e && ITEMS.DB[e.id]; if (!d) return '<p class="no">The sword is not in your bag any more.</p>'; return `<h4 style="border:0;margin:0 0 4px">${esc(d.name)}</h4><div data-preview style="height:260px;display:flex;justify-content:center"></div>${[['f', 'skill'], ['y', 'skill2']].map(([k, a]) => `<div class="chips" style="margin:0 0 6px"><div data-a="slot" data-v="${k}" class="${pick.slot === k ? 'on' : ''}" style="width:100%">${esc(keyName(a))}: ${esc(moveName(pick[k]))}</div></div>`).join('')}${msg()}${pick.f && pick.y ? '' : '<p>Choose one move for each. The sword learns them as soon as both are set.</p>'}`; },
    after: (s, root) => { const at = root.querySelector('[data-preview]'), e = sword(s), o = e && F.parse(e.id); if (!at || !o) return; const im = F.picture(o); im.style.cssText = 'height:100%;aspect-ratio:1'; at.appendChild(im); },
    act: {
      slot: (v) => { pick.slot = v; G().blip(480, .03); SHIPUI.render(); },
      pick: (v) => {
        const e = sword(S1), o = e && F.parse(e.id); if (!o) return;
        if (G().danger()) { S1.msg = ['Not in the middle of a fight.', 0]; return SHIPUI.render(); }
        const k = pick.slot, other = k === 'f' ? 'y' : 'f'; if (pick[other] === v) pick[other] = pick[k]; pick[k] = v; pick.slot = other; S1.msg = null; G().blip(560, .05);
        if (pick.f && pick.y) { const id = F.make({ ...o, f: pick.f, y: pick.y }); F.ensure(id); e.id = id; G().inv.changed(); G().save(); S1.msg = [`${ITEMS.DB[id].name} knows its two moves.`, 1]; }
        SHIPUI.render();
      },
    },
  });

  // ================= at the anvil =================
  // 320 × 180, one pixel in five of the window. Three jobs: heat (hold to blow the bellows), hammer (strike when the hammer is over the glow), quench (plunge at the right colour)
  const anvil = (() => {
    const W = 320, HH = 180, HEAT = 6, BLOWS = 10, IDEAL = .46;
    let on = false, cv, shown, g, raf = 0, st = null, end = null, held = false, was = false, last = 0;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); };
    const text = (s, x, y, size = 10, c = '#eeedf5') => { g.font = `${size}px 'Jersey 15',monospace`; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(s, x + 1, y + 1); g.fillStyle = c; g.fillText(s, x, y); };
    // iron by its heat, 0 cold … 1 white
    const GLOW = ['#3a3440', '#5a2028', '#8a1c1c', '#c83418', '#f06a18', '#ffa828', '#ffd860', '#fff6d0'];
    const glow = (t) => GLOW[max(0, min(GLOW.length - 1, floor(t * GLOW.length)))];
    function make() {
      cv = document.createElement('canvas'); cv.id = 'anvil'; cv.width = W; cv.height = HH; g = cv.getContext('2d');
      cv.style.cssText = 'position:fixed;inset:0;margin:auto;z-index:30;display:none;image-rendering:pixelated;background:#0e0e11;box-shadow:0 0 0 4px #000,0 0 0 8px #55545c,0 0 0 2000px rgba(0,0,0,.72);cursor:pointer;touch-action:none';
      document.body.appendChild(cv);
      shown = new Image(); shown.alt = ''; shown.draggable = false; shown.style.cssText = 'position:fixed;z-index:31;display:none;pointer-events:none'; document.body.appendChild(shown); // the finished sword, in the fine art of the menus
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); held = true; }); addEventListener('pointerup', () => { held = false; });
    }
    const fit = () => { const k = max(1, min(innerWidth * .92 / W, innerHeight * .88 / HH)); cv.style.width = W * k + 'px'; cv.style.height = HH * k + 'px'; };
    const KEYS = ['Space', 'Enter', 'KeyE'];
    const key = (e) => { if (!on) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.type === 'keyup') { if (KEYS.includes(e.code)) held = false; return; } if (e.code === 'Escape') return finish(null); if (KEYS.includes(e.code) && !e.repeat) { press(); held = true; } };
    addEventListener('keydown', key, true); addEventListener('keyup', key, true);
    const pad = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
    function start(cb) {
      if (!cv) make(); on = true; end = cb; held = false; was = true; st = { job: 'ready', t: 0, heat: .25, good: 0, hits: [], shake: 0, ring: null, x: 0, dir: 1, spot: .5, cool: 1, score: null, flash: 0, sparks: [], said: '' };
      cv.style.display = 'block'; shown.removeAttribute('src'); F.art(order).then((u) => { shown.src = u; }, () => {}); fit(); addEventListener('resize', fit); last = performance.now(); raf = requestAnimationFrame(loop);
    }
    function stop() { if (!on) return; on = false; cancelAnimationFrame(raf); removeEventListener('resize', fit); cv.style.display = 'none'; shown.style.display = 'none'; const f = end; end = null; if (f) f(null); }
    function finish(score) { const f = end; end = null; stop(); if (f) f(score); }
    const spark = (x, y, n) => { for (let i = 0; i < n; i++) st.sparks.push({ x, y, vx: (random() - .5) * 230, vy: -random() * 150 - 20, t: .25 + random() * .5 }); };
    function next(job) { st.job = job; st.t = 0; held = false; }
    function press() {
      if (!on) return; const s = st;
      if (s.job === 'ready') return next('heat');
      if (s.job === 'hammer') {
        if (s.t < .16) return; s.t = 0; const d = abs(s.x - s.spot), v = max(0, min(1, 1 - (d - .025) / .16)); s.hits.push(v); s.said = v > .95 ? 'PERFECT' : v > .6 ? 'GOOD' : v > 0 ? 'WEAK' : 'MISSED'; s.flash = .14; s.shake = v > .6 ? .2 : .08; s.ring = v > .6 ? { x: 100 + s.x * 128, t: 0, c: v > .95 ? '#fff6d0' : '#ffa828' } : null; spark(100 + s.x * 128, 110, round(6 + v * 34)); G().tone(v > .6 ? 520 : 180, .09, 'square', .07, v > .6 ? 200 : 60); G().noise(.06, .12);
        let n; do { n = .12 + random() * .76; } while (abs(n - s.spot) < .2); s.spot = n; if (s.hits.length >= BLOWS) next('quench'); return;
      }
      if (s.job === 'quench' && s.score == null) {
        const heat = s.heatScore, ham = s.hits.reduce((a, b) => a + b, 0) / BLOWS, q = max(0, min(1, 1 - (abs(s.cool - IDEAL) - .025) / .22));
        s.score = round((heat * .25 + ham * .55 + q * .2) * 100); s.parts = [heat, ham, q]; spark(160, 126, 30); s.shake = .2; G().noise(.5, .16); next('done'); return;
      }
      if (s.job === 'done' && s.t > .8) finish(s.score);
    }
    function loop(now) {
      if (!on) return; raf = requestAnimationFrame(loop); const dt = min(.05, (now - last) / 1000); last = now; const s = st, p = pad(), b = !!(p && p.buttons[0] && p.buttons[0].pressed);
      if (p && p.buttons[1] && p.buttons[1].pressed) return finish(null); if (b && !was) press(); was = b; s.t += s.job === 'hammer' ? dt : dt; s.flash = max(0, s.flash - dt); s.shake = max(0, s.shake - dt); if (s.ring && (s.ring.t += dt) > .28) s.ring = null;
      if (s.job === 'heat') { s.heat = max(0, min(1, s.heat + (held || b ? .62 : -.42) * dt)); const inBand = abs(s.heat - .72) < .11; if (inBand) s.good += dt; if (s.t >= HEAT) { s.heatScore = min(1, s.good / (HEAT * .62)); next('hammer'); s.x = 0; s.dir = 1; } }
      if (s.job === 'hammer') { const sp = .62 + s.hits.length * .055; s.x += s.dir * sp * dt; if (s.x > 1) { s.x = 1; s.dir = -1; } if (s.x < 0) { s.x = 0; s.dir = 1; } }
      if (s.job === 'quench') s.cool = max(0, 1 - s.t / 4.2);
      if (s.job === 'quench' && s.cool <= 0) press();
      for (const q of s.sparks) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 320 * dt; q.t -= dt; } s.sparks = s.sparks.filter((q) => q.t > 0);
      draw(now / 1000);
    }
    // one row at a time, so that the shapes can taper and curve on the 320 × 180 grid
    const rows = (x, y, list, c) => list.forEach(([a, b], i) => R(x + a, y + i, b - a, 1, c));
    // the steel: a thick billet that becomes a thin curved blade with a point, blow after blow. shape = 0 … 1 · hot = 0 … 1 · cold = its colours once quenched
    function steel(x, y, len, shape, hot, cold) {
      for (let i = 0; i < len; i++) {
        const k = i / (len - 1), curve = round(shape * 13 * k * k), th = 11 - shape * 4.5, point = k > 1 - .16 * shape ? (1 - k) / max(.001, .16 * shape) : 1, n = max(1, round(th * (.15 + .85 * point))), top = y - curve - n + round(th), wave = round(sin(i * .42) * .8 + sin(i * .19) * .7);
        if (cold) { R(x + i, top, 1, n, cold[1]); R(x + i, top, 1, 1, cold[2]); if (n > 4) { R(x + i, top + 2, 1, 1, cold[0]); R(x + i, top + n - 3 + wave, 1, 3 - wave, cold[2]); } }
        else { const h = hot - abs(k - .45) * .18; R(x + i, top, 1, n, glow(h)); R(x + i, top, 1, 2, glow(h + .13)); if (n > 3) R(x + i, top + n - 2, 1, 2, glow(h - .13)); if ((i * 29) % 17 < 2 && shape < .8 && n > 6) R(x + i, top + 4 + (i % 3), 2, 1, glow(h - .26)); }
        R(x + i, top - 1, 1, 1, '#1a0c10'); R(x + i, top + n, 1, 1, '#1a0c10');
      }
      // the tang, held in the tongs
      const ty = y + round(3 - shape * 2); R(x - 14, ty, 14, 5, '#4a4652'); R(x - 14, ty, 14, 1, '#8a86a0'); R(x - 34, ty - 2, 22, 2, '#2a2830'); R(x - 34, ty + 5, 22, 2, '#2a2830'); R(x - 14, ty - 2, 3, 9, '#55535f');
    }
    // light on the dark: pixel discs laid one over the other, adding up toward the middle
    function light(x, y, r, c, a) {
      g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.globalAlpha = a / 5;
      for (let n = 0; n < 5; n++) { const q = r * (1 - n * .18); for (let j = -q; j <= q; j += 3) { const w = round(Math.sqrt(q * q - j * j) / 2) * 2; const top = round(y + j * .72); if (w) g.fillRect(round(x - w), top, w * 2, round(y + (j + 3) * .72) - top); } } // the rows meet and never lie over each other
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    // a body of fire between x and x + w, standing on base: tongues that lick up, white at the root and red at the tips
    function flames(x, base, w, high, t) {
      for (let i = 0; i < w; i += 2) {
        const k = i / w, mound = .35 + .65 * sin(k * 3.14159), lick = abs(sin(i * .23 + t * 6.1) * .55 + sin(i * .071 - t * 3.7) * .45 + sin(i * .53 + t * 11) * .2), h = high * mound * (.45 + lick * .75);
        for (const [f, c] of [[1, '#8a1c1c'], [.82, '#c83418'], [.62, '#f06a18'], [.43, '#ffa828'], [.26, '#ffd860'], [.12, '#fff6d0']]) R(x + i + round(sin(t * 8 + i * .3) * (1 - f) * 2), base - h * f, 2, h * f, c);
      }
    }
    const embers = (x, y, w, high, t, n) => { for (let i = 0; i < n; i++) { const k = (i * .283 + t * (.22 + (i % 5) * .06)) % 1; if (k < .92) R(x + (i * 67) % w + sin(t * 2.3 + i) * 7 * k, y - k * high, 1, k < .5 ? 2 : 1, k < .3 ? '#ffd860' : k < .65 ? '#f06a18' : '#8a2a1c'); } };
    // the workshop: stone wall, the rack with its tools, a hanging lamp, the plank floor
    function room(t) {
      R(0, 0, W, HH, '#0c080c'); for (let y = 0; y < 150; y += 13) for (let x = ((y / 13) % 2) * 17 - 17; x < W; x += 34) { R(x + 1, y + 1, 32, 11, (x * 7 + y) % 5 ? '#211a20' : '#261d22'); R(x + 1, y + 1, 32, 1, '#31272e'); R(x + 1, y + 11, 32, 1, '#161015'); }
      const tool = '#0e0a0e', rim = '#6a5448'; R(8, 62, 66, 3, '#3a2418'); R(8, 62, 66, 1, '#7a5030');
      for (const [x, len, head] of [[14, 30, 0], [30, 24, 1], [46, 34, 2], [60, 28, 0]]) { R(x, 65, 2, len, tool); R(x, 65, 1, len, rim); if (head === 0) { R(x - 4, 65 + len - 7, 10, 7, tool); R(x - 4, 65 + len - 7, 10, 1, rim); } else if (head === 1) { R(x + 4, 65, 2, len, tool); R(x + 4, 65, 1, len, rim); } else { R(x - 2, 65 + len - 4, 6, 4, tool); R(x - 3, 65 + len, 2, 6, tool); R(x + 3, 65 + len, 2, 6, tool); } }
      for (let y = 0; y < 20; y += 4) R(283 + (y % 8 ? 1 : 0), y, 3, 3, '#4a4450'); R(276, 20, 17, 3, '#55535f'); R(278, 23, 13, 14, '#ffc85a'); R(281, 26, 7, 9, '#fff6d0'); for (const x of [278, 284, 290]) R(x, 23, 1, 14, '#3a2a20'); R(276, 37, 17, 3, '#55535f');
      R(0, 170, W, 10, '#1c110c'); R(0, 170, W, 1, '#4a2e1c'); for (let x = 0; x < W; x += 40) R(x + (x % 80 ? 8 : 0), 171, 1, 9, '#0c0806');
    }
    // the small furnace that stands by the anvil, to the right
    function stove(t) { R(262, 112, 52, 58, '#4a2a20'); for (let y = 112; y < 170; y += 8) R(262, y, 52, 1, '#2a140e'); R(262, 112, 52, 3, '#7a4a34'); rows(270, 128, [[10, 26], [6, 30], [3, 33], [1, 35], [0, 36]], '#140808'); R(270, 133, 36, 24, '#140808'); flames(272, 157, 32, 22, t); R(268, 157, 40, 4, '#6a6878'); }
    // the anvil on its stump: horn to the left, a face, a waist and feet
    function block() {
      for (let i = 0; i < 9; i++) R(70 + i * 5, 123 + round((8 - i) * .35), 5, max(2, round(i * 1.1) + 1), '#55535f'); for (let i = 0; i < 9; i++) R(70 + i * 5, 123 + round((8 - i) * .35), 5, 1, '#b8b6c8');
      R(115, 122, 112, 12, '#6a6878'); R(115, 122, 112, 2, '#d0cede'); R(115, 132, 112, 2, '#45434f'); R(218, 126, 4, 4, '#1d1c27'); R(226, 122, 8, 7, '#55535f'); R(226, 122, 8, 1, '#b8b6c8');
      rows(132, 134, [[2, 76], [6, 72], [9, 68], [12, 65], [14, 62], [15, 61], [15, 61], [14, 62], [12, 64], [9, 67], [5, 72], [0, 78]], '#3a3844'); R(147, 136, 3, 8, '#55535f'); R(132, 146, 78, 2, '#6a6878'); R(132, 148, 78, 2, '#2a2830');
      R(122, 150, 98, 20, '#4a2c1a'); R(122, 150, 98, 3, '#8a5a34'); for (let i = 0; i < 12; i++) R(126 + i * 8, 155 + (i * 7) % 5, 1, 9 + (i % 3) * 2, '#2e1a0e'); R(122, 160, 98, 3, '#2a2830'); R(122, 160, 98, 1, '#6a6878');
    }
    // the hammer and the arm that swings it: (x, y) is where its face is
    function hammer(x, y) {
      for (let i = 0; i < 30; i++) { R(x + 6 + i, y - 8 - round(i * .5), 2, 4, '#7a4a2a'); R(x + 6 + i, y - 8 - round(i * .5), 2, 1, '#c8905a'); }
      R(x + 30, y - 29, 9, 9, '#d8a070'); R(x + 30, y - 29, 9, 2, '#f4c498'); for (let i = 0; i < 12; i++) R(x + 37 + i * 2, y - 30 - i * 2, 6, 8, i < 4 ? '#d8a070' : '#6a2a2a');
      R(x - 7, y - 16, 14, 16, '#55535f'); R(x - 7, y - 16, 14, 2, '#c8c6d8'); R(x - 7, y - 16, 2, 16, '#8a86a0'); R(x + 5, y - 14, 2, 14, '#2a2830'); R(x - 8, y - 2, 16, 2, '#1d1c27');
    }
    // the furnace: brick arch, coals, flames as high as the heat, and the bellows that breathe while held
    function furnace(t, heat, blowing) {
      R(62, 84, 196, 86, '#4a2a20'); for (let y = 84; y < 168; y += 9) for (let x = 62 + ((y / 9) % 2) * 9; x < 250; x += 18) { R(x, y, 17, 1, '#6a3a2a'); R(x + 17, y, 1, 9, '#2a140e'); }
      rows(82, 96, [[40, 116], [24, 132], [14, 142], [8, 148], [4, 152], [2, 154], [1, 155]], '#140808'); R(83, 103, 154, 55, '#140808');
      for (let i = 0; i < 90; i++) { const k = (i * .137 + t * (1.2 + (i % 5) * .25)) % 1, x = 90 + (i * 53) % 136, size = max(1, round((1 - k) * (2 + heat * 5))); R(x + sin(t * 9 + i) * 2, 150 - k * (8 + 44 * heat), size, size + 1, glow(heat * (1 - k * .75) + .18 - (i % 3) * .06)); }
      for (let i = 0; i < 44; i++) { const x = 86 + (i * 37) % 146, y = 148 + (i * 11) % 9; R(x, y, 7, 4, (i + floor(t * 5)) % 4 ? '#3a1810' : glow(heat * .8)); }
      const open = blowing ? abs(sin(t * 9)) : .8, hh = round(8 + open * 20); R(262, 152 - hh, 34, 3, '#8a5a34'); R(264, 155 - hh, 30, hh - 3, '#5a3422'); for (let y = 158 - hh; y < 152; y += 5) R(264, y, 30, 1, '#2e1a0e'); R(262, 152, 34, 4, '#8a5a34'); R(240, 150, 24, 4, '#55535f');
    }
    function draw(t) {
      const s = st, flick = .9 + sin(t * 13) * .05 + sin(t * 7.3) * .05; g.setTransform(1, 0, 0, 1, s.shake > 0 ? round((random() - .5) * 22 * s.shake) : 0, s.shake > 0 ? round((random() - .5) * 18 * s.shake) : 0); g.textBaseline = 'alphabetic'; room(t); light(284, 30, 44, '#ffb050', .2);
      if (s.job === 'ready') { light(288, 146, 70, '#ff6a20', .4 * flick); light(170, 110, 76, '#c83418', .25); stove(t); block(); steel(130, 110, 80, 0, .42); R(14, 6, 292, 94, 'rgba(8,5,8,.85)'); R(14, 6, 292, 1, '#f4cc64'); R(14, 99, 292, 1, '#f4cc64'); text('THE FORGE', 160, 24, 20, '#f4cc64'); text('1. Heat: hold to keep the fire in the gold band', 160, 44); text('2. Hammer: strike when the hammer is over the glow', 160, 57); text('3. Quench: plunge when the blade is cherry red', 160, 70); text('Space, click or A to begin · Esc or B to leave', 160, 90, 10, '#bbb8cc'); }
      if (s.job === 'heat') {
        light(160, 130, 80 + s.heat * 80, '#ff6a20', (.25 + s.heat * .5) * flick); furnace(t, s.heat, held); light(162, 130, 56, '#ffb040', s.heat * .3); steel(122, 126, 82, 0, s.heat); embers(92, 120, 136, 40 + s.heat * 80, t, round(s.heat * 46));
        R(34, 40, 12, 128, '#000'); R(36, 42, 8, 124, '#1f1e29'); const y = (v) => 166 - v * 124; R(36, y(.83), 8, y(.61) - y(.83), '#8a6a20'); R(36, y(s.heat), 8, 166 - y(s.heat), glow(s.heat)); R(31, y(s.heat) - 1, 18, 2, '#ffffff');
        text('HEAT THE STEEL', 160, 26, 16, '#f4cc64'); text(abs(s.heat - .72) < .11 ? 'Good, hold it there' : s.heat > .72 ? 'Too hot, let go' : 'Hold to blow the bellows', 160, 42); R(100, 52, 120, 5, '#1f1e29'); R(100, 52, 120 * (1 - s.t / HEAT), 5, '#e8a040');
      }
      if (s.job === 'hammer') {
        light(288, 146, 74, '#ff6a20', .4 * flick); stove(t); light(164, 108, 66, '#ff7a20', .34 + s.flash * 1.4); block(); const n = s.hits.length; steel(100, 110, 128, n / BLOWS, .72 - n * .012);
        const gx = 100 + s.spot * 128, gy = 109 - round(n / BLOWS * 13 * s.spot * s.spot); for (let i = -6; i <= 6; i++) R(gx + i, gy - (abs(i) < 3 ? 2 : 0), 1, 4, abs(i) < 3 ? '#ffffff' : '#ffe890');
        hammer(100 + s.x * 128, s.flash > 0 ? 110 : 88); embers(100, 108, 128, 60, t, 14);
        if (s.ring) { const k = s.ring.t / .28, r = 8 + k * 34; for (let a = 0; a < 6.28; a += .09) R(s.ring.x + Math.cos(a) * r, 108 + sin(a) * r * .38, 2, k < .5 ? 2 : 1, s.ring.c); if (k < .4) { light(s.ring.x, 108, 34, s.ring.c, .55 * (1 - k)); for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [.7, -.7], [-.7, -.7]]) for (let i = 6; i < 8 + k * 46; i += 2) R(s.ring.x + dx * i, 108 + dy * i * .7, 2, 1, '#fff6d0'); } }
        text('HAMMER THE BLADE', 160, 26, 16, '#f4cc64'); for (let i = 0; i < BLOWS; i++) R(100 + i * 12, 36, 9, 6, i >= n ? '#383747' : s.hits[i] > .95 ? '#fff4a8' : s.hits[i] > .6 ? '#5cd060' : s.hits[i] > 0 ? '#e8a040' : '#c83430'); if (s.said) text(s.said, 160, 58, 12, s.said === 'MISSED' ? '#ff7088' : '#fff4d8');
      }
      if (s.job === 'quench') {
        light(160, 108, 40 + s.cool * 70, '#ff6a20', .15 + s.cool * .45);
        R(60, 128, 200, 42, '#4a2a18'); for (let x = 60; x < 260; x += 20) R(x, 128, 1, 42, '#2a160c'); R(60, 128, 200, 3, '#8a5a34'); R(60, 148, 200, 4, '#55535f'); R(60, 148, 200, 1, '#a8a6b8'); R(66, 132, 188, 13, '#123040'); R(66, 132, 188, 1, '#4a90a8');
        for (let i = 0; i < 26; i++) R(68 + (i * 41) % 176 + sin(t * 2 + i) * 3, 134 + (i * 5) % 10, 5 + i % 7, 1, i % 4 ? '#2a5a68' : '#5aa8b8'); light(160, 138, 44, glow(s.cool), s.cool * .25);
        steel(100, 104, 120, 1, s.cool);
        for (let i = 0; i < 16 * s.cool; i++) { const k = (i * .19 + t * .7) % 1; R(104 + (i * 31) % 112 + sin(t * 3 + i) * 3, 96 - k * 30, 2, 2, k < .5 ? '#5a4a52' : '#3a3038'); }
        R(100, 58, 120, 8, '#000'); for (let i = 0; i < 116; i++) R(102 + i, 60, 1, 4, glow(1 - i / 116)); R(102 + (1 - IDEAL) * 116 - 1, 55, 3, 14, '#f4cc64'); R(102 + (1 - s.cool) * 116, 57, 1, 10, '#ffffff');
        text('QUENCH IT', 160, 26, 16, '#f4cc64'); text('Plunge when the colour reaches the gold mark', 160, 42);
      }
      if (s.job === 'done') {
        const gr = F.GRADES[F.gradeOf(s.score)], high = s.score >= F.GRADES[3].min;
        const r = cv.getBoundingClientRect(), k = r.width / W, size = 96 * k; Object.assign(shown.style, { display: s.t > .5 ? 'block' : 'none', left: r.left + r.width / 2 - size / 2 + 'px', top: r.top + 84 * k + 'px', width: size + 'px', height: size + 'px' });
        const tier = F.gradeOf(s.score), ray = ['#4a4a56', '#3a7a4a', '#2e5ca8', '#7a3aa8', '#c89020'][tier], grow = min(1, max(0, s.t - .5) * 2);
        g.globalCompositeOperation = 'lighter'; g.fillStyle = ray; g.globalAlpha = .22; for (let i = 0; i < 12; i++) { const an = i * .5236 + t * .35; g.beginPath(); g.moveTo(160, 132); g.lineTo(160 + Math.cos(an - .11) * 230 * grow, 132 + sin(an - .11) * 230 * grow); g.lineTo(160 + Math.cos(an + .11) * 230 * grow, 132 + sin(an + .11) * 230 * grow); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        light(160, 132, 74 * grow, ray, .8); if (tier === 4) light(160, 132, 46 * grow, '#fff0b0', .35);
        if (s.t < 1.5) for (let i = 0; i < 34; i++) { const k = (i * .071 + s.t * .8) % 1, x = 92 + (i * 47) % 136 + sin(t * 3 + i) * 5 * k, y = 176 - k * 120, q = round(3 + sin(k * 3.14) * 6); g.globalAlpha = max(0, (1 - k) * (1.5 - s.t)); R(x - q, y - q / 2, q * 2, q, '#8aa0ac'); R(x - q / 2, y - q, q, q * 2, '#c8d8e0'); g.globalAlpha = 1; }
        if (tier >= 2) for (let i = 0; i < 4 + tier * 3; i++) { const k = (i * .37 + t * .8) % 1, x = 96 + (i * 71) % 130, y = 90 + (i * 43) % 80, q = round(sin(k * 3.14) * 3); if (q) { R(x - q, y, q * 2 + 1, 1, '#fff6d0'); R(x, y - q, 1, q * 2 + 1, '#fff6d0'); } }
        text(gr.name.toUpperCase(), 160, 34, 24, high ? '#f4cc64' : '#eeedf5'); text(`Forging ${s.score} of 100`, 160, 50); text(['Heat', 'Hammer', 'Quench'].map((n, i) => `${n} ${round(s.parts[i] * 100)}`).join(' · '), 160, 64, 10, '#bbb8cc'); if (s.t > .8) text('Space, click or A to take the sword', 160, 80, 10, '#bbb8cc');
        if (high && random() < .3) spark(100 + random() * 120, 112, 1);
      }
      for (const q of s.sparks) { R(q.x - q.vx * .022, q.y - q.vy * .022, 1, 1, '#c83418'); R(q.x - q.vx * .011, q.y - q.vy * .011, 1, 1, '#f06a18'); R(q.x, q.y, 2, 2, q.t > .3 ? '#fff6d0' : '#ffa828'); } g.setTransform(1, 0, 0, 1, 0, 0);
    }
    return { start, stop, get on() { return on; }, get state() { return st; }, press };
  })();
  window.FORGEUI = { anvil, order, may };
}
