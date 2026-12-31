// Mare dei Sogni: the two games of the kitchen and of the medicine cabinet. One page of the ship’s windows (SHIPUI 'minigame', arg = the recipe).
// The cook plays with timing and nerve: chop on the beat, keep the pan in the heat, catch what you toss.
// The doctor plays with memory and a steady hand: add in the right order, pour to the line, stir at an even pace.
// Each stage gives 0..1; together they give a score of 100 and a grade (KITCHEN.grade). Nothing is used until a stage has been started; after that, leaving serves what you have.
'use strict';
(() => {
  const W = 1064, H = 564, { max, min, abs, round, floor, sin, cos, atan2, hypot, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const STAGES = {
    cook: [{ id: 'chop', name: 'Chop', weight: .35, how: 'Cut each ingredient as it passes under the knife.', keys: ['Space, E or click: cut', 'A button: cut'] },
      { id: 'fire', name: 'Fire', weight: .35, how: 'Keep the heat of the pan inside the green band.', keys: ['Hold Space or the mouse to stoke, let go to cool', 'Hold A to stoke, let go to cool'] },
      { id: 'toss', name: 'Toss', weight: .3, how: 'Catch the food in the middle of the pan, five times.', keys: ['A and D, the arrows or the mouse: move the pan', 'Left stick or D-pad: move the pan'] }],
    doc: [{ id: 'order', name: 'Recipe', weight: .35, how: 'Watch the order of the jars, then add them in the same order.', keys: ['1 to 5, A and D with Space, or click a jar', 'D-pad to choose, A to add'] },
      { id: 'pour', name: 'Measure', weight: .35, how: 'Pour up to the gold line and stop. A last drop still falls.', keys: ['Hold Space or the mouse to pour, let go to stop', 'Hold A to pour, let go to stop'] },
      { id: 'stir', name: 'Stir', weight: .3, how: 'Stir in circles and keep the needle in the green: not too fast, not too slow.', keys: ['Move the mouse in circles, or press W D S A around', 'Turn the left stick in circles'] }],
  };
  const S = { r: null, D: null, role: 'cook', stage: 0, mode: 'intro', t: 0, last: 0, scores: [], g: null, held: new Set(), mouse: { x: W / 2, y: H / 2, down: false }, pressed: [], started: false, quit: 0, result: null, cv: null, padWas: {} };
  const sfx = (f, d = .05) => SHIPUI.blip(f, d), play = (n) => { if (window.SHIPFX) SHIPFX.play(n); };
  const images = new Map(), art = (d) => { const k = d.art || d.id; if (!images.has(k)) images.set(k, ITEMS.picture(d)); const im = images.get(k); return im && im.complete && im.naturalWidth ? im : null; };
  const icon = (id) => { const d = ITEMS.DB[id]; return d ? GAME.itemIcon(d, 36) : null; };

  // ================= input: the keys, the mouse and the controller, read here because online the game keeps its own input quiet while a window is open =================
  const on = () => SHIPUI.isOpen && SHIPUI.state.page === 'minigame';
  addEventListener('keydown', (e) => { if (!on()) return; if (!e.repeat) { S.held.add(e.code); S.pressed.push(e.code); } });
  addEventListener('keyup', (e) => { S.held.delete(e.code); });
  addEventListener('blur', () => { S.held.clear(); S.mouse.down = false; });
  const at = (e) => { const b = S.cv && S.cv.getBoundingClientRect(); return b && b.width ? { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H } : null; };
  addEventListener('mousemove', (e) => { if (!on()) return; const p = at(e); if (p) { S.mouse.x = p.x; S.mouse.y = p.y; S.mouse.moved = true; } });
  addEventListener('mousedown', (e) => { if (!on() || e.button !== 0 || e.target !== S.cv) return; const p = at(e); S.mouse.down = true; if (p) { S.mouse.x = p.x; S.mouse.y = p.y; } S.pressed.push('Click'); });
  addEventListener('mouseup', () => { S.mouse.down = false; });
  function pad() {
    const p = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean)[0] : null; if (!p) return { x: 0, y: 0, a: false, ax: 0, ay: 0 };
    const b = (i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const now = { PadA: b(0), PadB: b(1), PadL: b(14) || ax < -.6, PadR: b(15) || ax > .6 };
    for (const k in now) { if (now[k] && !S.padWas[k]) S.pressed.push(k); S.padWas[k] = now[k]; }
    return { x: (now.PadR ? 1 : 0) - (now.PadL ? 1 : 0), a: now.PadA, ax, ay };
  }
  const tapped = (...k) => S.pressed.some((c) => k.includes(c)), hit = () => tapped('Space', 'Enter', 'KeyE', 'Click', 'PadA');
  const holding = () => S.held.has('Space') || S.mouse.down || pad().a;

  // ================= the drawing kit: the night look (near black, thin lines, corner marks) =================
  const FONT = "'Jersey 15', sans-serif";
  function text(g, s, x, y, size, col = '#eeedf5', align = 'center') { g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 2, y + 3); g.fillStyle = col; g.fillText(s, x, y); }
  function frame(g, x, y, w, h, fill = '#14131c', line = '#4c4a63', mark = '#ff5a7c') {
    g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = mark;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.fillRect(min(cx, cx + sx * 14), min(cy, cy + sy * 3), 14, 3); g.fillRect(min(cx, cx + sx * 3), min(cy, cy + sy * 14), 3, 14); }
  }
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); };
  const oval = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill(); };
  const pix = (g, c, x, y, s, a = 0) => { if (!c) return; g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(a); g.drawImage(c, -s / 2, -s / 2, s, s); g.restore(); };
  const sparks = []; const burst = (x, y, col, n = 14, v = 260) => { for (let i = 0; i < n; i++) { const a = rnd(0, PI * 2), s = rnd(.3, 1) * v; sparks.push({ x, y, vx: cos(a) * s, vy: sin(a) * s - 80, t: rnd(.3, .6), col }); } };
  let flash = null; const say = (s, col, x = W / 2, y = 150) => { flash = { s, col, x, y, t: .8 }; };
  const rate = (v) => (v >= .95 ? ['Perfect!', '#f4cc64'] : v >= .7 ? ['Great', '#9ada70'] : v >= .4 ? ['Fine', '#d6d4e6'] : ['Missed', '#ff7088']);
  const wood = (g, x, y, w, h) => { R(g, x, y, w, h, '#7a4e2e'); R(g, x, y, w, 8, '#a8704a'); R(g, x, y + h - 10, w, 10, '#4a2c1c'); for (let i = 1; i < 5; i++) R(g, x, y + i * h / 5, w, 2, '#5f3b23'); for (let i = 0; i < 9; i++) R(g, x + 60 + i * 117 % w, y + (i * 53 % (h - 30)) + 12, 34, 2, '#8f5e3a'); };

  // ================= the cook =================
  const G = {
    chop: {
      start() { const ids = Object.keys(S.r.cost), L = []; let t = 1.2; for (let i = 0; i < 12; i++) { L.push({ id: ids[i % ids.length], at: t, v: rnd(330, 430), s: null, cut: 0 }); t += rnd(.55, .95); } return { L, chop: 0, KX: 330, t: 0 }; },
      step(q, dt) {
        q.t += dt; q.chop = max(0, q.chop - dt * 6); for (const e of q.L) { e.x = q.KX + (e.at - q.t) * e.v + 0; if (e.s != null) e.cut += dt; if (e.s == null && e.x < q.KX - 75) { e.s = 0; say('Missed', '#ff7088', q.KX, 470); sfx(180, .08); } }
        if (hit()) {
          q.chop = 1; let best = null; for (const e of q.L) if (e.s == null && abs(e.x - q.KX) < 75 && (!best || abs(e.x - q.KX) < abs(best.x - q.KX))) best = e;
          if (best) { best.s = clamp(1 - (abs(best.x - q.KX) - 14) / 52, 0, 1); best.cut = .001; const [w, c] = rate(best.s); say(w, c, q.KX, 470); sfx(360 + best.s * 500, .05); burst(q.KX, 320, c, 10); }
          else { q.waste = (q.waste || 0) + 1; say('Too early', '#ff7088', q.KX, 470); sfx(150, .06); }
        }
        if (q.L.every((e) => e.s != null) && q.t > q.L[q.L.length - 1].at + .7) return clamp(q.L.reduce((a, e) => a + e.s, 0) / q.L.length - (q.waste || 0) * .05, 0, 1);
        return null;
      },
      draw(g, q) {
        wood(g, 40, 230, W - 80, 180); R(g, q.KX - 38, 232, 76, 176, 'rgba(244,204,100,.16)'); R(g, q.KX - 13, 232, 26, 176, 'rgba(244,204,100,.3)');
        for (const e of q.L) { if (e.x > W - 60 || e.x < 40) continue; const c = icon(e.id); if (e.s != null && e.s > 0) { const k = min(1, e.cut * 5); pix(g, c, e.x - 14 * k, 320 + 8 * k, 66, -.4 * k); pix(g, c, e.x + 14 * k, 320 + 8 * k, 66, .4 * k); R(g, e.x - 2, 292, 4, 62, '#4a2c1c'); } else { oval(g, e.x, 356, 34, 9, 'rgba(0,0,0,.3)'); pix(g, c, e.x, 320, 72); } }
        const y = 96 + q.chop * 150; // the knife
        R(g, q.KX - 7, y - 40, 14, 62, '#3a241c'); R(g, q.KX - 7, y - 40, 5, 62, '#6a4430'); for (const k of [-28, -8, 12]) R(g, q.KX - 2, y + k, 4, 4, '#d8b04a');
        g.fillStyle = '#c8d4e4'; g.beginPath(); g.moveTo(q.KX - 14, y + 22); g.lineTo(q.KX + 12, y + 22); g.lineTo(q.KX + 12, y + 108); g.lineTo(q.KX - 2, y + 122); g.lineTo(q.KX - 14, y + 100); g.fill(); R(g, q.KX - 14, y + 22, 6, 84, '#eef4ff'); R(g, q.KX + 6, y + 22, 6, 86, '#7a88a0');
        text(g, `${q.L.filter((e) => e.s != null).length} of ${q.L.length}`, W - 80, 195, 30, '#bbb8cc', 'right');
      },
    },
    fire: {
      start: () => ({ heat: 30, v: 0, t: -1.5, dur: 13, band: 50, goal: 62, next: 1.5, inside: 0 }),
      step(q, dt) {
        q.t += dt; q.v += ((holding() ? 62 : -48) - q.v) * min(1, dt * 4.5); q.heat = clamp(q.heat + q.v * dt, 0, 100); if (q.heat <= 0 || q.heat >= 100) q.v = 0;
        if (q.t < 0) return null; q.next -= dt; if (q.next <= 0) { q.next = rnd(2.2, 3.4); q.goal = q.goal > 50 ? rnd(24, 46) : rnd(56, 80); }
        q.band += clamp(q.goal - q.band, -17 * dt, 17 * dt); const d = abs(q.heat - q.band); q.good = d <= 10; q.inside += dt * (d <= 10 ? 1 : d <= 16 ? .45 : 0);
        if (Math.random() < dt * (q.heat / 14)) sparks.push({ x: rnd(330, 610), y: 320, vx: rnd(-20, 20), vy: rnd(-140, -60), t: rnd(.3, .7), col: q.heat > q.band + 16 ? '#5a5668' : '#eef4ff' });
        return q.t >= q.dur ? clamp(q.inside / q.dur / .82, 0, 1) : null;
      },
      draw(g, q, now) {
        R(g, 160, 470, 640, 50, '#23222e'); R(g, 160, 470, 640, 6, '#6a6880'); // the stove
        const F = 14 + q.heat * 1.15; for (let i = 0; i < 17; i++) { const x = 300 + i * 22, h = F * (.6 + .4 * abs(sin(now / 90 + i * 2.3))); for (const [k, c] of [[1, '#c8362c'], [.68, '#f08a30'], [.4, '#ffd866']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 13 * k, 470); g.quadraticCurveTo(x - 13 * k, 470 - h * k * .5, x + sin(now / 130 + i) * 6, 470 - h * k); g.quadraticCurveTo(x + 13 * k, 470 - h * k * .5, x + 13 * k, 470); g.fill(); } }
        oval(g, 468, 362, 196, 46, '#0d0c12'); oval(g, 468, 352, 190, 42, '#3a3a48'); oval(g, 468, 350, 168, 33, '#1c1b24'); R(g, 650, 340, 190, 22, '#2a2a36'); R(g, 650, 340, 190, 6, '#6a6880'); R(g, 760, 338, 90, 26, '#6a3e2a'); R(g, 760, 338, 90, 7, '#a8683c');
        Object.keys(S.r.cost).forEach((id, i, L) => pix(g, icon(id), 372 + i * (200 / max(1, L.length - 1)), 340 + sin(now / 120 + i * 1.7) * q.heat / 14, 52, sin(now / 300 + i) * .3));
        // the gauge
        frame(g, 900, 90, 74, 430); const Y = (v) => 512 - v * 4.14; R(g, 912, Y(q.band + 16), 50, Y(q.band - 16) - Y(q.band + 16), 'rgba(154,218,112,.18)'); R(g, 912, Y(q.band + 10), 50, Y(q.band - 10) - Y(q.band + 10), 'rgba(154,218,112,.55)');
        R(g, 912, Y(q.heat), 50, 512 - Y(q.heat), q.good ? '#f4cc64' : q.heat > q.band ? '#ff5a4a' : '#5a9ae0'); R(g, 894, Y(q.heat) - 3, 86, 6, '#ffffff');
        text(g, 'Heat', 937, 72, 28, '#bbb8cc'); text(g, q.t < 0 ? 'Get ready…' : q.good ? 'Sizzling nicely' : q.heat > q.band ? 'Too hot!' : 'Too cold', 468, 120, 46, q.t < 0 ? '#d6d4e6' : q.good ? '#9ada70' : q.heat > q.band ? '#ff7088' : '#8ac0ff');
        R(g, 208, 160, 520, 12, '#23222e'); R(g, 208, 160, 520 * clamp(q.t / q.dur, 0, 1), 12, '#e8a040');
      },
    },
    toss: {
      start: () => ({ px: W / 2, n: 0, L: [], wait: 1, food: null, tx: W / 2 }),
      step(q, dt) {
        const p = pad(), k = (S.held.has('KeyD') || S.held.has('ArrowRight') ? 1 : 0) - (S.held.has('KeyA') || S.held.has('ArrowLeft') ? 1 : 0) || (abs(p.ax) > .25 ? p.ax : p.x);
        if (k) { q.px += k * 620 * dt; S.mouse.moved = false; } else if (S.mouse.moved) q.px += clamp(S.mouse.x - q.px, -700 * dt, 700 * dt); q.px = clamp(q.px, 150, W - 150);
        if (!q.food) { q.wait -= dt; if (q.wait <= 0 && q.n < 5) { let x1; do x1 = rnd(170, W - 170); while (abs(x1 - q.px) < 170); q.food = { x0: q.px, x1, t: 0, dur: 1.45 - q.n * .09, id: Object.keys(S.r.cost)[q.n % Object.keys(S.r.cost).length] }; q.n++; sfx(520, .06); } }
        else { const f = q.food; f.t += dt / f.dur; f.x = lerp(f.x0, f.x1, min(1, f.t)); f.y = 440 - sin(PI * min(1, f.t)) * 330; if (f.t >= 1) { const d = abs(f.x1 - q.px), s = d > 105 ? 0 : clamp(1 - (d - 22) / 110, 0, 1); q.L.push(s); const [w, c] = rate(s); say(w, c, f.x1, 350); if (s) { burst(f.x1, 440, c); sfx(300 + s * 400, .06); } else { burst(f.x1, 500, '#8a5a3a', 20, 180); sfx(140, .12); } q.food = null; q.wait = .55; } }
        return q.L.length >= 5 && !q.food && q.wait < 0 ? q.L.reduce((a, b) => a + b, 0) / 5 : null;
      },
      draw(g, q) {
        R(g, 40, 510, W - 80, 8, '#4c4a63'); const f = q.food;
        if (f) { oval(g, f.x1, 508, 40, 9, 'rgba(244,204,100,.35)'); oval(g, f.x1, 508, 16, 4, '#f4cc64'); pix(g, icon(f.id), f.x, f.y, 84, f.t * 9); }
        oval(g, q.px, 458, 112, 24, '#0d0c12'); oval(g, q.px, 450, 108, 22, '#4a4a5a'); oval(g, q.px, 448, 92, 15, '#1c1b24'); R(g, q.px + 100, 444, 74, 13, '#6a3e2a'); R(g, q.px + 100, 444, 74, 4, '#a8683c'); if (!f && q.n < 5) Object.keys(S.r.cost).slice(0, 3).forEach((id, i) => pix(g, icon(id), q.px - 36 + i * 36, 436, 44));
        for (let i = 0; i < 5; i++) { const s = q.L[i]; R(g, 850 + i * 34, 100, 24, 24, s == null ? '#23222e' : rate(s)[1]); g.strokeStyle = '#6a6880'; g.strokeRect(850 + i * 34, 100, 24, 24); }
      },
    },
    // ================= the doctor =================
    order: {
      start() {
        const jars = Object.keys(S.r.cost).slice(0, 5); for (const x of ['herbs', 'honey', 'salt', 'mushroom', 'coral', 'blossom', 'spice']) if (jars.length < 5 && !jars.includes(x)) jars.push(x); jars.sort(() => Math.random() - .5);
        const seq = []; while (seq.length < 6) { const i = floor(rnd(0, jars.length)); if (i !== seq[seq.length - 1]) seq.push(i); } return { jars, seq, t: -1, at: 0, cur: 0, L: [], lit: -1, litT: 0, end: 0 };
      },
      X: (i) => 132 + i * 200,
      step(q, dt) {
        q.litT -= dt; if (q.end) { q.end -= dt; return q.end <= 0 ? q.L.filter(Boolean).length / q.seq.length : null; }
        if (q.t < q.seq.length * .72 + .2) { const was = q.t; q.t += dt; const i = floor(q.t / .72); if (q.t >= 0 && i < q.seq.length && (was < 0 || floor(was / .72) !== i)) { q.lit = q.seq[i]; q.litT = .46; sfx(330 + q.seq[i] * 90, .12); } return null; }
        q.idle = (q.idle || 0) + dt; let pick = -1; for (let i = 0; i < 5; i++) if (tapped('Digit' + (i + 1), 'Numpad' + (i + 1))) pick = i;
        if (tapped('KeyA', 'ArrowLeft', 'PadL')) q.cur = (q.cur + 4) % 5; if (tapped('KeyD', 'ArrowRight', 'PadR')) q.cur = (q.cur + 1) % 5; if (tapped('Space', 'Enter', 'KeyE', 'PadA')) pick = q.cur;
        const over = [0, 1, 2, 3, 4].find((i) => abs(S.mouse.x - this.X(i)) < 76 && abs(S.mouse.y - 300) < 110); if (over != null && S.mouse.moved) q.cur = over; if (tapped('Click') && over != null) pick = over;
        if (q.idle > 7) { q.idle = 0; q.L.push(false); say('Too slow', '#ff7088', W / 2, 184); sfx(130, .2); if (q.L.length === q.seq.length) q.end = .9; }
        if (pick >= 0) { q.idle = 0; const good = pick === q.seq[q.L.length]; q.L.push(good); q.lit = pick; q.litT = .3; q.cur = pick; if (good) { sfx(330 + pick * 90, .12); burst(this.X(pick), 200, '#9ada70', 10, 180); say('Right', '#9ada70', this.X(pick), 184); } else { sfx(130, .2); say('Wrong jar', '#ff7088', this.X(pick), 184); } if (q.L.length === q.seq.length) q.end = .9; }
        return null;
      },
      draw(g, q) {
        const listening = q.t >= q.seq.length * .72 + .2; wood(g, 30, 410, W - 60, 90);
        text(g, listening ? 'Now you: add them in the same order' : 'Watch the order…', W / 2, 76, 40, listening ? '#f4cc64' : '#d6d4e6');
        q.jars.forEach((id, i) => {
          const x = this.X(i), lit = q.lit === i && q.litT > 0, lift = lit ? 18 : 0; if (lit) { oval(g, x, 300, 110, 130, 'rgba(244,204,100,.18)'); oval(g, x, 300, 78, 96, 'rgba(244,204,100,.22)'); }
          oval(g, x, 410, 70, 12, 'rgba(0,0,0,.35)'); R(g, x - 40, 200 - lift, 80, 28, '#a8704a'); R(g, x - 40, 200 - lift, 80, 7, '#d89a64');
          g.fillStyle = lit ? 'rgba(255,244,200,.4)' : 'rgba(190,234,244,.18)'; g.beginPath(); g.roundRect(x - 66, 226 - lift, 132, 182, 22); g.fill(); g.strokeStyle = lit ? '#f4cc64' : '#7ab0c8'; g.lineWidth = 3; g.stroke(); R(g, x - 52, 242 - lift, 9, 130, 'rgba(255,255,255,.3)');
          pix(g, icon(id), x, 330 - lift, 92); ITEMS.DB[id].name.split(' ').forEach((w, k) => text(g, w, x, 438 + k * 26, 28)); if (listening) { text(g, String(i + 1), x, 524, 30, '#bbb8cc'); if (q.cur === i) frame(g, x - 80, 188, 160, 230, 'rgba(0,0,0,0)', '#f4cc64', '#f4cc64'); }
        });
        for (let i = 0; i < q.seq.length; i++) { R(g, W / 2 - 111 + i * 39, 118, 28, 28, q.L[i] == null ? '#23222e' : q.L[i] ? '#9ada70' : '#ff7088'); g.strokeStyle = '#6a6880'; g.lineWidth = 2; g.strokeRect(W / 2 - 111 + i * 39, 118, 28, 28); }
      },
    },
    pour: {
      start: () => ({ i: 0, fill: 0, flow: 0, lines: [rnd(.42, .55), rnd(.68, .84), rnd(.25, .36)], state: 'wait', wait: .4, L: [], done: 0 }),
      step(q, dt) {
        const down = holding();
        if (q.state === 'next') { q.done -= dt; if (q.done <= 0) { if (q.L.length >= 3) return q.L.reduce((a, b) => a + b, 0) / 3; q.i++; q.fill = 0; q.flow = 0; q.idle = 0; q.state = 'wait'; q.wait = .2; } return null; }
        if (q.state === 'wait') { q.wait -= dt; if (q.wait <= 0 && !down) q.state = 'ready'; return null; }
        if (q.state === 'ready') { q.idle = (q.idle || 0) + dt; if (down) q.state = 'pour'; else if (q.idle > 8) { q.L.push(0); say('Too slow', '#ff7088'); q.state = 'next'; q.done = 1.1; } }
        if (q.state === 'pour') { if (down) { q.flow = min(.42, q.flow + dt * .5); if (floor(q.fill * 30) !== floor((q.fill + q.flow * dt) * 30)) sfx(300 + q.fill * 600, .02); } else q.state = 'drip'; }
        if (q.state === 'drip') q.flow = max(0, q.flow - dt * 2.4);
        if (q.state === 'pour' || q.state === 'drip') { q.fill = min(1, q.fill + q.flow * dt); if (q.fill >= 1 || (q.state === 'drip' && q.flow <= 0)) { const e = abs(q.fill - q.lines[q.i]), s = clamp(1 - (e - .015) / .13, 0, 1); q.L.push(s); const [w, c] = rate(s); say(q.fill >= 1 ? 'Spilled!' : w, c, W / 2, 110); sfx(s > .6 ? 880 : 180, .12); q.state = 'next'; q.done = 1.1; q.flow = 0; } }
        return null;
      },
      draw(g, q, now) {
        const P = S.D, x = W / 2, top = 210, h = 270, Y = (v) => top + h - v * h; wood(g, 30, 490, W - 60, 50);
        // the bottle that pours
        const tip = q.state === 'pour' ? 1 : 0; g.save(); g.translate(x - 82, 140); g.rotate(tip * 1.9 + (1 - tip) * .25); R(g, -30, -52, 60, 92, P.liquid); R(g, -30, -52, 60, 20, 'rgba(255,255,255,.18)'); R(g, -14, -84, 28, 34, 'rgba(190,234,244,.5)'); R(g, -17, -96, 34, 14, tip ? 'rgba(0,0,0,0)' : '#a8704a'); g.strokeStyle = '#bfeaf4'; g.lineWidth = 3; g.strokeRect(-30, -52, 60, 92); R(g, -22, -40, 7, 68, 'rgba(255,255,255,.35)'); g.restore();
        if (q.flow > 0) { const w = 3 + q.flow * 18; R(g, x - w / 2, 160, w, Y(q.fill) - 160, P.liquid); R(g, x - w / 2, 160, w / 3, Y(q.fill) - 160, 'rgba(255,255,255,.35)'); for (let i = 0; i < 3; i++) R(g, x + rnd(-22, 22), Y(q.fill) - rnd(0, 18), 5, 5, P.liquid); }
        R(g, x - 70, Y(q.fill), 140, q.fill * h, P.liquid); if (q.fill > 0) { R(g, x - 70, Y(q.fill), 140, 6, 'rgba(255,255,255,.45)'); for (let i = 0; i < 9; i++) { const k = (now / 900 + i * .37) % 1; if (k < q.fill * 1.6) oval(g, x - 55 + i * 53 % 110, top + h - k * q.fill * h, 3 + i % 3, 3 + i % 3, 'rgba(255,255,255,.3)'); } }
        g.strokeStyle = '#bfeaf4'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 73, top - 14); g.lineTo(x - 73, top + h + 3); g.lineTo(x + 73, top + h + 3); g.lineTo(x + 73, top - 14); g.stroke(); R(g, x - 60, top + 10, 9, h - 40, 'rgba(255,255,255,.22)'); for (let i = 1; i < 10; i++) R(g, x + 46, Y(i / 10), 24, 2, 'rgba(255,255,255,.35)');
        const L = Y(q.lines[q.i]); R(g, x - 96, L - 2, 192, 4, '#f4cc64'); g.fillStyle = '#f4cc64'; g.beginPath(); g.moveTo(x + 96, L); g.lineTo(x + 116, L - 11); g.lineTo(x + 116, L + 11); g.fill();
        text(g, `Vial ${q.i + 1} of 3`, 150, 120, 40); for (let i = 0; i < 3; i++) R(g, 92 + i * 44, 152, 30, 30, q.L[i] == null ? '#23222e' : rate(q.L[i])[1]); if (q.state === 'ready') text(g, 'Hold to pour', x + 230, L, 34, '#bbb8cc');
      },
    },
    stir: {
      start: () => ({ t: -2, dur: 12, speed: 0, turn: 0, a: 0, last: null, stick: null, key: -1, inside: 0, lo: .55, hi: 1.05, angle: 0 }),
      step(q, dt) {
        q.t += dt; let moved = 0; const wrap = (d) => atan2(sin(d), cos(d)), circle = (a, was) => (was == null ? 0 : wrap(a - was));
        const p = pad(); if (hypot(p.ax, p.ay) > .55) { const a = atan2(p.ay, p.ax); moved = circle(a, q.stick); q.stick = a; } else q.stick = null;
        const dx = S.mouse.x - W / 2, dy = (S.mouse.y - 360) * 1.6; if (S.mouse.moved && hypot(dx, dy) > 45 && hypot(dx, dy) < 460) { const a = atan2(dy, dx); moved += circle(a, q.last); q.last = a; } else q.last = null;
        const KEYS = [['KeyW', 'ArrowUp'], ['KeyD', 'ArrowRight'], ['KeyS', 'ArrowDown'], ['KeyA', 'ArrowLeft']];
        for (const c of S.pressed) { const i = KEYS.findIndex((k) => k.includes(c)); if (i < 0) continue; if (q.key < 0 || i === (q.key + q.way + 4) % 4) { if (q.key >= 0) moved += q.way * PI / 2; q.key = i; } else if (i === (q.key + 1) % 4 || i === (q.key + 3) % 4) { q.way = i === (q.key + 1) % 4 ? 1 : -1; q.key = i; moved += q.way * PI / 2; } else q.key = i; }
        if (q.way == null) q.way = 1;
        q.turn += moved; q.angle += moved; const turned = abs(q.turn) / (PI * 2); q.turn = 0;
        q.speed += (turned / max(dt, .001) - q.speed) * min(1, dt * 2.2);
        const half = q.t > q.dur / 2; q.lo = half ? .9 : .5; q.hi = half ? 1.45 : 1; q.label = q.t < 0 ? 'Get ready…' : half && q.t < q.dur / 2 + 1.6 ? 'It thickens: stir faster!' : null;
        if (q.t < 0) return null; const good = q.speed >= q.lo && q.speed <= q.hi; q.good = good; q.inside += dt * (good ? 1 : q.speed >= q.lo - .2 && q.speed <= q.hi + .25 ? .4 : 0);
        if (q.speed > q.hi + .25 && Math.random() < dt * 22) burst(W / 2 + rnd(-160, 160), 320, S.D.liquid, 3, 200);
        return q.t >= q.dur ? clamp(q.inside / q.dur / .8, 0, 1) : null;
      },
      draw(g, q, now) {
        const x = W / 2, y = 360, P = S.D, done = clamp(q.inside / (q.dur * .8), 0, 1);
        for (let i = 0; i < 11; i++) { const h = 20 + 16 * abs(sin(now / 100 + i * 1.9)); g.fillStyle = i % 2 ? '#f08a30' : '#c8362c'; g.beginPath(); g.moveTo(x - 140 + i * 28 - 14, 530); g.lineTo(x - 140 + i * 28, 530 - h); g.lineTo(x - 140 + i * 28 + 14, 530); g.fill(); }
        g.fillStyle = '#23222e'; g.beginPath(); g.moveTo(x - 210, y); g.bezierCurveTo(x - 230, y + 210, x + 230, y + 210, x + 210, y); g.fill(); R(g, x - 150, y + 60, 12, 66, 'rgba(255,255,255,.1)');
        oval(g, x, y, 214, 66, '#6a6880'); oval(g, x, y, 198, 56, '#14131c'); oval(g, x, y + 4, 184, 48, '#6a7a80'); g.globalAlpha = .25 + done * .75; oval(g, x, y + 4, 184, 48, P.liquid); g.globalAlpha = 1;
        for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y + 4, 150 - k * 46, 38 - k * 12, 0, q.angle + k * 2.1, q.angle + k * 2.1 + min(2.6, .3 + q.speed * 1.4)); g.stroke(); }
        for (let i = 0; i < 7; i++) { const k = (now / 700 + i * .29) % 1, a = i * 2.4 + q.angle * .5; oval(g, x + cos(a) * 130 * (.4 + i % 3 * .3), y + 4 + sin(a) * 30, k * 9, k * 7, 'rgba(255,255,255,.35)'); }
        const sx = x + cos(q.angle) * 120, sy = y + 4 + sin(q.angle) * 30; g.strokeStyle = '#5a3626'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x + cos(q.angle) * 210, 150 + sin(q.angle) * 26); g.stroke(); g.strokeStyle = '#b9804e'; g.lineWidth = 9; g.stroke(); g.lineCap = 'butt'; oval(g, sx, sy, 20, 8, 'rgba(255,255,255,.35)');
        // the pace
        const X = (v) => 232 + clamp(v / 2, 0, 1) * 600; frame(g, 220, 78, 624, 44); R(g, X(q.lo), 86, X(q.hi) - X(q.lo), 28, 'rgba(154,218,112,.55)'); R(g, X(q.speed) - 4, 70, 8, 60, q.good ? '#f4cc64' : '#ffffff');
        text(g, 'slow', 180, 100, 28, '#bbb8cc'); text(g, 'fast', 884, 100, 28, '#bbb8cc'); if (q.label) text(g, q.label, x, 158, 38, '#f4cc64'); R(g, 272, 540, 520, 10, '#23222e'); R(g, 272, 540, 520 * clamp(q.t / q.dur, 0, 1), 10, '#e8a040');
      },
    },
  };

  // ================= the course of a game =================
  const stage = () => STAGES[S.role][S.stage];
  const total = () => round(100 * STAGES[S.role].reduce((a, s, i) => a + s.weight * (S.scores[i] || 0), 0));
  function begin(id) {
    const r = SHIP.RECIPES.find((v) => v.id === id); Object.assign(S, { r, D: KITCHEN.of(r), role: r.role, stage: 0, mode: 'intro', t: 0, last: performance.now(), scores: [], g: null, started: false, quit: 0, result: null, cv: null, sent: false });
    S.held.clear(); S.pressed.length = 0; S.mouse.down = false; S.mouse.moved = false; sparks.length = 0; flash = null;
  }
  const enough = () => Object.entries(S.r.cost).every(([k, n]) => SHIPUI.stock(k) >= n);
  async function finish() {
    if (S.sent) return; S.sent = true; const score = total(), g = KITCHEN.grade(score), item = ITEMS.DB[KITCHEN.graded(S.r.make, g)], mine = S.r;
    S.mode = 'result'; S.t = 0; S.result = { score, g, item, say: 'Serving…', ok: null }; SHIPUI.render();
    const a = await SHIPUI.serve(mine, g); if (S.r !== mine || !S.result) return; S.result.ok = !!a.ok; S.result.say = a.ok ? `${mine.n} × ${item.name} in your bag` : a.why;
    if (a.ok) { play(S.role === 'cook' ? 'cook' : 'pour'); sfx(g === 's' ? 990 : g === 'a' ? 780 : 520, .25); burst(230, 270, g === 's' ? '#f4cc64' : '#9ada70', 40, 420); }
    if (!on()) GAME.toast(a.ok ? `${S.D.name}: grade ${g.toUpperCase()}. ${mine.n} are in your bag.` : a.why);
  }
  function step(dt) {
    S.t += dt; if (S.quit > 0) S.quit -= dt;
    if (tapped('Escape', 'Backspace', 'PadB')) {
      if (!S.started || S.mode === 'result') return 'leave';
      if (S.quit > 0) { finish(); return; } S.quit = 3; sfx(200, .08); return;
    }
    if (S.mode === 'intro') { if (hit() && S.t > .25) { if (!S.started && !enough()) { say('Something is missing', '#ff7088'); return; } S.started = true; S.mode = 'play'; S.g = G[stage().id].start(); S.t = 0; S.held.delete('Space'); S.pressed.length = 0; S.mouse.moved = false; sfx(620, .06); } return; }
    if (S.mode === 'play') { const v = G[stage().id].step(S.g, dt); if (v != null) { S.scores[S.stage] = v; S.mode = 'score'; S.t = 0; sfx(v > .7 ? 880 : 440, .1); } return; }
    if (S.mode === 'score') { if ((hit() && S.t > .5) || S.t > 3.5) { if (S.stage < 2) { S.stage++; S.mode = 'intro'; S.t = 0; SHIPUI.render(); } else finish(); } return; }
    if (S.mode === 'result' && hit() && S.t > .8 && S.result.ok != null) return 'leave';
  }
  function draw(now, dt) {
    const g = S.cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); frame(g, 0, 0, W, H, '#181721');
    const st = stage(), dev = GAME.IN.device === 'pad' ? 1 : 0, dish = art(ITEMS.DB[S.r.make]);
    if (S.mode !== 'result') { STAGES[S.role].forEach((s, i) => { const x = 24 + i * 190; R(g, x, 14, 176, 6, i < S.stage || (i === S.stage && S.mode === 'score') ? '#9ada70' : i === S.stage ? '#ff5a7c' : '#3a3948'); text(g, `${i + 1} · ${s.name}`, x, 38, 26, i === S.stage ? '#ffffff' : '#8886a0', 'left'); }); }
    if (S.mode === 'intro') {
      if (dish) { g.imageSmoothingEnabled = true; g.drawImage(dish, W / 2 - 120, 66, 240, 240); g.imageSmoothingEnabled = false; }
      text(g, st.name, W / 2, 340, 72, '#f4cc64'); g.font = `36px ${FONT}`; text(g, st.how, W / 2, 398, min(36, floor(36 * (W - 80) / g.measureText(st.how).width))); text(g, st.keys[dev], W / 2, 444, 28, '#bbb8cc'); text(g, dev ? 'Press A to start' : 'Press Space or click to start', W / 2, 508, 34, floor(now / 450) % 2 ? '#ff8aa4' : '#ffffff');
    } else if (S.mode === 'result') {
      const T = S.result, col = { s: '#f4cc64', a: '#9ada70', b: '#8ac0ff', c: '#d6d4e6' }[T.g], pop = min(1, S.t * 3);
      if (dish) { g.imageSmoothingEnabled = true; const k = 340 * (.7 + .3 * pop); g.drawImage(dish, 230 - k / 2, 270 - k / 2, k, k); g.imageSmoothingEnabled = false; }
      text(g, T.g.toUpperCase(), 730, 150, round(230 - 70 * pop + 40), col); text(g, (S.role === 'cook' ? KITCHEN.WORD : KITCHEN.PWORD)[T.g], 730, 268, 52, col);
      STAGES[S.role].forEach((s, i) => { const y = 322 + i * 36, v = S.scores[i] || 0; text(g, s.name, 560, y, 30, '#bbb8cc', 'left'); R(g, 690, y - 8, 150, 16, '#23222e'); R(g, 690, y - 8, 150 * v, 16, rate(v)[1]); text(g, String(round(v * 100)), 900, y, 30, '#ffffff', 'right'); });
      text(g, `Score ${T.score}`, 730, 440, 36); text(g, T.say, W / 2, 496, 34, T.ok === false ? '#ff7088' : '#ffffff'); if (T.ok != null) text(g, dev ? 'A: done' : 'Space: done', W / 2, 536, 26, '#bbb8cc');
    } else {
      G[st.id].draw(g, S.g, now);
      if (S.mode === 'score') { const v = S.scores[S.stage], [w, c] = rate(v); frame(g, W / 2 - 200, 190, 400, 190, 'rgba(16,15,22,.94)'); text(g, st.name + ' done', W / 2, 226, 32, '#bbb8cc'); text(g, String(round(v * 100)), W / 2, 288, 80, c); text(g, w === 'Missed' ? 'Rough' : w, W / 2, 346, 32, c); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t -= dt; if (s.t <= 0) { sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 480 * dt; R(g, s.x, s.y, 6, 6, s.col); }
    if (flash && S.mode === 'play') { flash.t -= dt; if (flash.t > 0) text(g, flash.s, flash.x, flash.y - (.8 - flash.t) * 26, 44, flash.col); }
    if (S.quit > 0) { frame(g, W / 2 - 300, H - 74, 600, 56, '#2a181c'); text(g, `${dev ? 'B' : 'Esc'} again: stop now and serve it as it is`, W / 2, H - 46, 30, '#ff8aa4'); }
  }

  KITCHEN.play = S; // the game in hand, for the tests
  SHIPUI.page('minigame', {
    title: () => (S.r.role === 'cook' ? 'The galley' : 'The medicine cabinet'), sub: () => S.D.name,
    open: (s, arg) => { s.arg = arg; S.ret = s.back || S.ret; s.back = null; begin(arg); }, // the arrow below the window closes it, so a started dish is served
    main: () => `<canvas data-game width="${W}" height="${H}" style="width:100%;cursor:pointer;touch-action:none"></canvas>`,
    side: () => { const st = stage(); return `<h3>${SHIPUI.H.pic(S.r.make, 90)} ${esc(S.D.name)}</h3><p class="dim">${esc(S.D.desc)}</p>${S.sent ? '' : `<h4>Ingredients</h4>${SHIPUI.H.cost(S.r.cost, SHIPUI.stock)}`}<h4>Grades</h4><p>${['s', 'a', 'b', 'c'].map((g) => `${g.toUpperCase()}: ${[90, 72, 50, 0][KITCHEN.GRADES.indexOf(g)] || 'below 50'}${g === 'c' ? '' : ' or more'}`).join('<br>')}</p><div class="low"><p class="dim">${S.mode === 'result' ? '' : `Stage ${S.stage + 1} of 3: ${st.name}. ${S.started ? 'Esc twice stops and serves it as it is.' : 'Esc goes back, nothing is used.'}`}</p></div>`; },
    after: (s, root) => { const c = root.querySelector('canvas[data-game]'); if (!c) return; S.cv = c; if (S.r) draw(performance.now(), 0); },
    tick: (s) => {
      if (!S.cv || !S.cv.isConnected) return 'own'; const now = performance.now(), dt = clamp((now - S.last) / 1000, 0, .05); S.last = now; pad();
      const out = step(dt); if (out === 'leave') { S.pressed.length = 0; const [, arg, tabId] = S.ret || ['craft', S.r.where, null]; SHIPUI.open('craft', arg, tabId, ['craft']); return false; }
      if (s.page === 'minigame') draw(now, dt); S.pressed.length = 0; return 'own';
    },
    close: () => { if (S.started && !S.sent) finish(); S.held.clear(); },
  });
  const esc = (t) => SHIPUI.H.esc(t);
})();
