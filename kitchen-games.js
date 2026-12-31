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
  const FX = KITCHENART.fx, scene = (id, g, q, now, dt) => { KITCHENART.scenes[id](q, now, dt, S); KITCHENART.show(g, dt); };
  let flash = null; const say = (s, col, x = W / 2, y = 150) => { flash = { s, col, x, y, t: .8 }; };
  const rate = (v) => (v >= .95 ? ['Perfect!', '#f4cc64'] : v >= .7 ? ['Great', '#9ada70'] : v >= .4 ? ['Fine', '#d6d4e6'] : ['Missed', '#ff7088']);

  // ================= the cook =================
  const G = {
    chop: {
      start() { const ids = Object.keys(S.r.cost), L = []; let t = 1.2; for (let i = 0; i < 12; i++) { L.push({ id: ids[i % ids.length], at: t, v: rnd(330, 430), s: null, cut: 0 }); t += rnd(.55, .95); } return { L, chop: 0, KX: 330, t: 0 }; },
      step(q, dt) {
        q.t += dt; q.chop = max(0, q.chop - dt * 6); for (const e of q.L) { e.x = q.KX + (e.at - q.t) * e.v + 0; if (e.s != null) e.cut += dt; if (e.s == null && e.x < q.KX - 75) { e.s = 0; q.combo = 0; say('Missed', '#ff7088', q.KX, 470); sfx(180, .08); } }
        if (hit()) {
          q.chop = 1; FX.shake(2); let best = null; for (const e of q.L) if (e.s == null && abs(e.x - q.KX) < 75 && (!best || abs(e.x - q.KX) < abs(best.x - q.KX))) best = e;
          if (best) { best.s = clamp(1 - (abs(best.x - q.KX) - 14) / 52, 0, 1); best.cut = .001; const [w, c] = rate(best.s); say(w, c, q.KX, 470); sfx(360 + best.s * 500, .05); q.combo = best.s >= .7 ? (q.combo || 0) + 1 : 0; FX.chips(q.KX / 3, 108, KITCHENART.COLOR[best.id], 18); if (best.s >= .95) { FX.stars(q.KX / 3, 100, '#ffe468', 12, 120); FX.shake(4); } else if (q.combo) FX.stars(q.KX / 3, 100, '#ffffff', 6, 70); }
          else { q.waste = (q.waste || 0) + 1; q.combo = 0; say('Too early', '#ff7088', q.KX, 470); sfx(150, .06); }
        }
        if (q.L.every((e) => e.s != null) && q.t > q.L[q.L.length - 1].at + .7) return clamp(q.L.reduce((a, e) => a + e.s, 0) / q.L.length - (q.waste || 0) * .05, 0, 1);
        return null;
      },
      draw(g, q, now, dt) {
        scene('chop', g, q, now, dt); text(g, `${q.L.filter((e) => e.s != null).length} of ${q.L.length}`, W - 56, 158, 32, '#fff4d8', 'right'); if (q.combo > 1) text(g, `Combo ×${q.combo}`, 150, 176, 44 + min(16, q.combo * 2), q.combo > 5 ? '#ff8a40' : '#ffd860');
      },
    },
    fire: {
      start: () => ({ heat: 30, v: 0, t: -1.5, dur: 13, band: 50, goal: 62, next: 1.5, inside: 0 }),
      step(q, dt) {
        q.t += dt; q.v += ((holding() ? 62 : -48) - q.v) * min(1, dt * 4.5); q.heat = clamp(q.heat + q.v * dt, 0, 100); if (q.heat <= 0 || q.heat >= 100) q.v = 0;
        if (q.t < 0) return null; q.next -= dt; if (q.next <= 0) { q.next = rnd(2.2, 3.4); q.goal = q.goal > 50 ? rnd(24, 46) : rnd(56, 80); }
        q.band += clamp(q.goal - q.band, -17 * dt, 17 * dt); const d = abs(q.heat - q.band); q.good = d <= 10; q.inside += dt * (d <= 10 ? 1 : d <= 16 ? .45 : 0);
        return q.t >= q.dur ? clamp(q.inside / q.dur / .82, 0, 1) : null;
      },
      draw(g, q, now, dt) {
        q.ids = Object.keys(S.r.cost); scene('fire', g, q, now, dt); text(g, 'Heat', 937, 66, 30, '#fff4d8'); R(g, 260, 74, 416, 60, 'rgba(16,8,22,.82)'); text(g, q.t < 0 ? 'Get ready…' : q.good ? 'Sizzling nicely' : q.heat > q.band ? 'Too hot!' : 'Too cold', 468, 104, 52, q.t < 0 ? '#fff4d8' : q.good ? '#b8ff80' : q.heat > q.band ? '#ff7088' : '#a0d0ff');
        R(g, 208, 146, 520, 14, '#20101a'); R(g, 211, 149, 514 * clamp(q.t / q.dur, 0, 1), 8, '#ffb040');
      },
    },
    toss: {
      start: () => ({ px: W / 2, n: 0, L: [], wait: 1, food: null, tx: W / 2 }),
      step(q, dt) {
        const p = pad(), k = (S.held.has('KeyD') || S.held.has('ArrowRight') ? 1 : 0) - (S.held.has('KeyA') || S.held.has('ArrowLeft') ? 1 : 0) || (abs(p.ax) > .25 ? p.ax : p.x);
        if (k) { q.px += k * 620 * dt; S.mouse.moved = false; } else if (S.mouse.moved) q.px += clamp(S.mouse.x - q.px, -700 * dt, 700 * dt); q.px = clamp(q.px, 150, W - 150);
        if (!q.food) { q.wait -= dt; if (q.wait <= 0 && q.n < 5) { let x1; do x1 = rnd(170, W - 170); while (abs(x1 - q.px) < 170); q.food = { x0: q.px, x1, t: 0, dur: 1.45 - q.n * .09, id: Object.keys(S.r.cost)[q.n % Object.keys(S.r.cost).length] }; q.n++; sfx(520, .06); } }
        else { const f = q.food; f.t += dt / f.dur; f.x = lerp(f.x0, f.x1, min(1, f.t)); f.y = 440 - sin(PI * min(1, f.t)) * 330; if (f.t >= 1) { const d = abs(f.x1 - q.px), s = d > 105 ? 0 : clamp(1 - (d - 22) / 110, 0, 1); q.L.push(s); const [w, c] = rate(s); say(w, c, f.x1, 350); if (s) { FX.chips(f.x1 / 3, 146, KITCHENART.COLOR[f.id], 12); FX.stars(f.x1 / 3, 142, c, s >= .95 ? 14 : 8, s >= .95 ? 130 : 80); FX.steam(f.x1 / 3, 140, '#e8f0f8', 4); FX.shake(s >= .95 ? 4 : 2); sfx(300 + s * 400, .06); } else { FX.splash(f.x1 / 3, 166, KITCHENART.COLOR[f.id], 26); FX.shake(5); sfx(140, .12); } q.food = null; q.wait = .55; } }
        return q.L.length >= 5 && !q.food && q.wait < 0 ? q.L.reduce((a, b) => a + b, 0) / 5 : null;
      },
      draw(g, q, now, dt) { q.ids = Object.keys(S.r.cost); scene('toss', g, q, now, dt); },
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
        if (pick >= 0) { q.idle = 0; const good = pick === q.seq[q.L.length]; q.L.push(good); q.lit = pick; q.litT = .3; q.cur = pick; if (good) { sfx(330 + pick * 90, .12); FX.magic(this.X(pick) / 3, 82, KITCHENART.COLOR[q.jars[pick]], 26); say('Right', '#9ada70', this.X(pick), 184); } else { FX.shake(5); FX.steam(this.X(pick) / 3, 72, '#5a4860', 8); sfx(130, .2); say('Wrong jar', '#ff7088', this.X(pick), 184); } if (q.L.length === q.seq.length) q.end = .9; }
        return null;
      },
      draw(g, q, now, dt) {
        const listening = q.t >= q.seq.length * .72 + .2; q.X = this.X; scene('order', g, q, now, dt);
        text(g, listening ? 'Now you: add them in the same order' : 'Watch the order…', W / 2, 82, 44, listening ? '#ffd860' : '#eeeaff');
        R(g, 24, 434, W - 48, listening ? 122 : 68, 'rgba(16,8,22,.72)'); q.jars.forEach((id, i) => { const x = this.X(i); ITEMS.DB[id].name.split(' ').forEach((w, k) => text(g, w, x, 456 + k * 27, 30)); if (listening) text(g, String(i + 1), x, 536, 32, '#c8b8f0'); });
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
        if (q.state === 'pour' || q.state === 'drip') { q.fill = min(1, q.fill + q.flow * dt); if (q.fill >= 1 || (q.state === 'drip' && q.flow <= 0)) { const e = abs(q.fill - q.lines[q.i]), s = clamp(1 - (e - .015) / .13, 0, 1); q.L.push(s); const [w, c] = rate(s); say(q.fill >= 1 ? 'Spilled!' : w, c, W / 2, 110); if (s >= .7) FX.magic(W / 6, (480 - q.fill * 270) / 3, S.D.liquid, s >= .95 ? 40 : 20); else { FX.splash(W / 6, (480 - q.fill * 270) / 3, S.D.liquid, 24); FX.shake(q.fill >= 1 ? 5 : 2); } sfx(s > .6 ? 880 : 180, .12); q.state = 'next'; q.done = 1.1; q.flow = 0; } }
        return null;
      },
      draw(g, q, now, dt) {
        scene('pour', g, q, now, dt); text(g, `Vial ${q.i + 1} of 3`, 150, 108, 44); if (q.state === 'ready') text(g, 'Hold to pour', 800, 480 - q.lines[q.i] * 270, 36, '#ffd860');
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
        if (q.speed > q.hi + .25 && Math.random() < dt * 22) { FX.splash(W / 6 + rnd(-55, 55), 118, S.D.liquid, 4); FX.shake(1); }
        return q.t >= q.dur ? clamp(q.inside / q.dur / .8, 0, 1) : null;
      },
      draw(g, q, now, dt) {
        scene('stir', g, q, now, dt); const x = W / 2, X = (v) => 232 + clamp(v / 2, 0, 1) * 600;
        frame(g, 220, 66, 624, 48, 'rgba(20,12,30,.9)', '#c89838', '#ffd860'); R(g, X(q.lo), 74, X(q.hi) - X(q.lo), 32, 'rgba(154,238,112,.65)'); R(g, X(q.speed) - 6, 58, 12, 64, '#20101a'); R(g, X(q.speed) - 3, 61, 6, 58, q.good ? '#ffd840' : '#ffffff');
        text(g, 'slow', 178, 90, 32, '#c8b8f0'); text(g, 'fast', 888, 90, 32, '#c8b8f0'); if (q.label) { R(g, x - 250, 126, 500, 46, 'rgba(16,8,22,.82)'); text(g, q.label, x, 148, 42, '#ffd860'); } R(g, 272, 540, 520, 14, '#20101a'); R(g, 275, 543, 514 * clamp(q.t / q.dur, 0, 1), 8, '#ffb040');
      },
    },
  };

  // ================= the course of a game =================
  const stage = () => STAGES[S.role][S.stage];
  const total = () => round(100 * STAGES[S.role].reduce((a, s, i) => a + s.weight * (S.scores[i] || 0), 0));
  function begin(id) {
    const r = SHIP.RECIPES.find((v) => v.id === id); Object.assign(S, { r, D: KITCHEN.of(r), role: r.role, stage: 0, mode: 'intro', t: 0, last: performance.now(), scores: [], g: null, started: false, quit: 0, result: null, cv: null, sent: false });
    S.held.clear(); S.pressed.length = 0; S.mouse.down = false; S.mouse.moved = false; KITCHENART.reset(); flash = null;
  }
  const enough = () => Object.entries(S.r.cost).every(([k, n]) => SHIPUI.stock(k) >= n);
  async function finish() {
    if (S.sent) return; S.sent = true; const score = total(), g = KITCHEN.grade(score), item = ITEMS.DB[KITCHEN.graded(S.r.make, g)], mine = S.r;
    S.mode = 'result'; S.t = 0; S.result = { score, g, item, say: 'Serving…', ok: null }; SHIPUI.render();
    const a = await SHIPUI.serve(mine, g); if (S.r !== mine || !S.result) return; S.result.ok = !!a.ok; S.result.say = a.ok ? `${mine.n} × ${item.name} in your bag` : a.why;
    if (a.ok) { play(S.role === 'cook' ? 'cook' : 'pour'); sfx(g === 's' ? 990 : g === 'a' ? 780 : 520, .25); FX.magic(77, 88, g === 's' ? '#ffc830' : '#60d850', 70); FX.shake(g === 's' ? 7 : 4); }
    if (!on()) GAME.toast(a.ok ? `${S.D.name}: grade ${g.toUpperCase()}. ${mine.n} are in your bag.` : a.why);
  }
  function step(dt) {
    S.t += dt; if (S.quit > 0) S.quit -= dt;
    if (tapped('Escape', 'Backspace', 'PadB')) {
      if (!S.started || S.mode === 'result') return 'leave';
      if (S.quit > 0) { finish(); return; } S.quit = 3; sfx(200, .08); return;
    }
    if (S.mode === 'intro') { if (hit() && S.t > .25) { if (!S.started && !enough()) { say('Something is missing', '#ff7088'); return; } S.started = true; S.mode = 'play'; S.g = G[stage().id].start(); S.t = 0; S.held.delete('Space'); S.pressed.length = 0; S.mouse.moved = false; sfx(620, .06); } return; }
    if (S.mode === 'play') { const v = G[stage().id].step(S.g, dt); if (v != null) { S.scores[S.stage] = v; S.mode = 'score'; S.t = 0; sfx(v > .7 ? 880 : 440, .1); FX.magic(W / 6, 95, rate(v)[1], v > .7 ? 60 : 20); FX.shake(v > .7 ? 4 : 2); } return; }
    if (S.mode === 'score') { if ((hit() && S.t > .5) || S.t > 3.5) { if (S.stage < 2) { S.stage++; S.mode = 'intro'; S.t = 0; SHIPUI.render(); } else finish(); } return; }
    if (S.mode === 'result' && hit() && S.t > .8 && S.result.ok != null) return 'leave';
  }
  function draw(now, dt) {
    const g = S.cv.getContext('2d'); g.clearRect(0, 0, W, H); const st = stage(), dev = GAME.IN.device === 'pad' ? 1 : 0, dish = art(ITEMS.DB[S.r.make]), ids = Object.keys(S.r.cost);
    const picture = (x, y, k) => { if (!dish) return; g.imageSmoothingEnabled = true; g.drawImage(dish, x - k / 2, y - k / 2, k, k); g.imageSmoothingEnabled = false; };
    if (S.mode === 'intro') {
      KITCHENART.intro(S.role, ids, now, dt); KITCHENART.show(g, dt); picture(W / 2, 170 + sin(now / 420) * 7, 250);
      text(g, st.name, W / 2, 336, 84, '#ffd860'); g.font = `36px ${FONT}`; text(g, st.how, W / 2, 398, min(36, floor(36 * (W - 200) / g.measureText(st.how).width))); text(g, st.keys[dev], W / 2, 446, 28, '#c8c0e0'); text(g, dev ? 'Press A to start' : 'Press Space or click to start', W / 2, 506, 36, floor(now / 450) % 2 ? '#ff8aa4' : '#ffffff');
    } else if (S.mode === 'result') {
      const T = S.result, col = { s: '#ffd860', a: '#a8f080', b: '#8ac0ff', c: '#e0dcf0' }[T.g], pop = min(1, S.t * 2.6), slam = 1 + max(0, 1 - S.t * 4) * 1.4;
      KITCHENART.result(S.role, T.g, now, dt, S.t); KITCHENART.show(g, dt); picture(230, 264 + sin(now / 500) * 6, 360 * (.6 + .4 * pop + .12 * sin(PI * pop)));
      const size = round(230 * slam); for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 9]]) { g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a101c'; g.fillText(T.g.toUpperCase(), 730 + dx, 140 + dy); } text(g, T.g.toUpperCase(), 730, 140, size, col); text(g, (S.role === 'cook' ? KITCHEN.WORD : KITCHEN.PWORD)[T.g], 730, 262, 56, col);
      STAGES[S.role].forEach((s, i) => { const y = 328 + i * 38, v = (S.scores[i] || 0) * clamp(S.t * 1.6 - .3 - i * .35, 0, 1); text(g, s.name, 556, y, 32, '#d8d0f0', 'left'); R(g, 690, y - 10, 150, 20, '#20101a'); R(g, 693, y - 7, 144 * v, 14, rate(S.scores[i] || 0)[1]); R(g, 693, y - 7, 144 * v, 4, 'rgba(255,255,255,.45)'); text(g, String(round(v * 100)), 906, y, 32, '#ffffff', 'right'); });
      text(g, `Score ${round(T.score * clamp(S.t * .9, 0, 1))}`, 730, 448, 42, '#fff4d8'); text(g, T.say, W / 2 + 60, 500, 34, T.ok === false ? '#ff7088' : '#ffffff'); if (T.ok != null) text(g, dev ? 'A: done' : 'Space: done', W / 2 + 60, 540, 26, '#c8c0e0');
    } else {
      G[st.id].draw(g, S.g, now, dt);
      if (S.mode === 'score') { const v = S.scores[S.stage], [w, c] = rate(v), pop = min(1, S.t * 4), bw = 420 * (.7 + .3 * pop); frame(g, W / 2 - bw / 2, 180, bw, 210, 'rgba(22,12,30,.93)', '#c89838', '#ffd860'); text(g, st.name + ' done', W / 2, 220, 36, '#d8d0f0'); text(g, String(round(v * 100 * min(1, S.t * 2))), W / 2, 290, round(90 * (1 + max(0, .25 - S.t) * 2)), c); text(g, w === 'Missed' ? 'Rough' : w, W / 2, 356, 38, c); }
    }
    if (S.mode !== 'result') { R(g, 0, 0, W, 54, 'rgba(16,8,22,.72)'); STAGES[S.role].forEach((s, i) => { const x = 24 + i * 190; R(g, x, 8, 176, 8, i < S.stage || (i === S.stage && S.mode === 'score') ? '#a8f080' : i === S.stage ? '#ff5a7c' : '#4a4060'); text(g, `${i + 1} · ${s.name}`, x, 35, 28, i === S.stage ? '#ffffff' : '#a8a0c0', 'left'); }); }
    if (flash && S.mode === 'play') { flash.t -= dt; if (flash.t > 0) { const sz = round(52 * (1 + max(0, flash.t - .65) * 2.5)); for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3]]) { g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#20101a'; g.fillText(flash.s, flash.x + dx, flash.y - (.8 - flash.t) * 26 + dy); } text(g, flash.s, flash.x, flash.y - (.8 - flash.t) * 26, sz, flash.col); } }
    frame(g, 0, 0, W, H, 'rgba(0,0,0,0)', '#c89838', '#ffd860');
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
