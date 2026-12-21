// Mare dei Sogni — test island: movement, combat, enemy AI, HUD and menus.
// Systems are split by section: player data · audio · world · movement · combat · enemy AI · render · HUD · menus · loop.
'use strict';
{
  const $ = (s) => document.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
  const CFG = COMBAT.CONFIG, IN = INPUT;
  const byId = (l, id) => l.find((x) => x.id === id);

  // =============== PLAYER DATA (from character creation, with safe fallbacks) ===============
  function loadCharacter() {
    let p = null; try { p = JSON.parse(localStorage.getItem('mds.player')); } catch (e) {}
    const fallback = { name: 'Nameless', identity: { gender: 'masc', body: 'avg', age: 'adult' }, race: 'human', origin: 'dawn', background: 'wander', profession: 'sword', style: 'oneblade',
      look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, acc: 'none' },
      attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 }, derived: { hp: 540, stamina: 110, defense: 60, poise: 15, regen: 42 },
      equipment: { weapon: 'katana', body: 'shirt', gift: null }, inventory: ['Basic Katana', 'Striped Shirt'], coin: 100 };
    if (!p || !p.attributes) return { ...fallback, missing: true };
    p.identity = p.identity || fallback.identity; p.look = { ...fallback.look, ...(p.look || {}) };
    p.derived = { ...fallback.derived, ...(p.derived || {}) }; p.equipment = { ...fallback.equipment, ...(p.equipment || {}) };
    if (!byId(CC.WEAPONS, p.equipment.weapon)) p.equipment.weapon = 'unarmed';
    if (!CC.STYLE_GROUPS.some((g) => g.styles.some((s) => s.id === p.style))) p.style = 'bare';
    p.inventory = p.inventory || [];
    return p;
  }
  const PC = loadCharacter();
  const styleGroup = CC.STYLE_GROUPS.find((g) => g.styles.some((s) => s.id === PC.style));
  const styleDef = styleGroup.styles.find((s) => s.id === PC.style);
  const SP = COMBAT.STYLES[styleGroup.id] || COMBAT.STYLES.brawl;
  const GRADE = { S: 1.2, A: 1, B: 0.8, C: 0.6, D: 0.4, E: 0.2 };
  function weaponBuild(wid) {
    const w = byId(CC.WEAPONS, wid), prof = COMBAT.WEAPONS[w.kind];
    let sc = 0; for (const [k, g] of Object.entries(w.scale)) sc += GRADE[g] * (PC.attributes[k] || 8) * 1.6;
    let [la, ha] = COMBAT.ANIM[w.kind];
    if (w.kind === 'unarmed' && styleGroup.id === 'kick') { la = 'kick'; ha = 'aerial'; }
    if ((w.kind === 'unarmed' || w.kind === 'knuckles') && styleGroup.id === 'martial') { la = 'jab'; ha = 'palm'; }
    return { id: wid, w, prof, atk: Math.round(w.dmg + sc), la, ha, range: prof.range + (SP.mods.range || 0) };
  }

  // =============== AUDIO (tiny synth, no files) ===============
  let AC = null, soundOn = true;
  const ensureAudio = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === 'suspended') AC.resume(); };
  addEventListener('keydown', ensureAudio); addEventListener('mousedown', ensureAudio);
  function tone(f, d, type = 'square', vol = 0.06, slide = 0, delay = 0) {
    if (!AC || !soundOn) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
  }
  function noise(d, vol = 0.08, freq = 1200, delay = 0) {
    if (!AC || !soundOn) return; const t = AC.currentTime + delay, n = AC.sampleRate * d, b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(AC.destination); s.start(t);
  }
  const SFX = {
    swing: () => noise(0.12, 0.07, 2200), heavy: () => noise(0.22, 0.09, 900), hit: () => { tone(120, 0.12, 'square', 0.08, -60); noise(0.08, 0.1, 600); },
    block: () => { tone(880, 0.08, 'square', 0.05); tone(660, 0.12, 'triangle', 0.05, 0, 0.03); }, parry: () => { tone(1320, 0.1, 'square', 0.06); tone(1760, 0.18, 'square', 0.05, 0, 0.06); },
    roll: () => noise(0.18, 0.05, 400), hurt: () => tone(220, 0.18, 'sawtooth', 0.06, -120), heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, 0, i * 0.08)),
    die: () => tone(196, 0.9, 'sawtooth', 0.07, -150), shot: () => { noise(0.15, 0.14, 1800); tone(90, 0.15, 'square', 0.06, -40); }, step: () => noise(0.03, 0.015, 300),
    telegraph: () => tone(300, 0.12, 'square', 0.03, 200), felled: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, 0, i * 0.12)), whiff: () => tone(180, 0.1, 'triangle', 0.04, -60),
  };

  // =============== WORLD: blank test island ===============
  const TS = 16, MW = 90, MH = 60, WW = MW * TS, WH = MH * TS;
  const VW = 640, VH = 360;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const map = new Uint8Array(MW * MH); // 0 deep, 1 shallow, 2 sand, 3 grass, 4 dark grass
  const noiseAt = (x, y) => Math.sin(x * 0.31) * 0.5 + Math.sin(y * 0.27 + 1.3) * 0.5 + Math.sin((x + y) * 0.17) * 0.6;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const dx = (x - 45) / 36, dy = (y - 30) / 23, d = Math.hypot(dx, dy) + noiseAt(x, y) * 0.06;
    map[y * MW + x] = d < 0.86 ? (noiseAt(x * 1.7, y * 1.9) > 0.9 ? 4 : 3) : d < 0.95 ? 2 : d < 1.06 ? 1 : 0;
  }
  const tileAt = (px, py) => { const x = Math.floor(px / TS), y = Math.floor(py / TS); return x < 0 || y < 0 || x >= MW || y >= MH ? 0 : map[y * MW + x]; };
  const walkable = (px, py) => tileAt(px, py) >= 2;
  const obstacles = []; // {x,y,r,kind}
  const props = []; // interactables
  const spawnPoint = { x: 30 * TS, y: 31 * TS };
  props.push({ kind: 'beacon', x: 28 * TS, y: 29 * TS, r: 7, label: 'Rest at the beacon' });
  props.push({ kind: 'rack', x: 33 * TS, y: 26 * TS, r: 9, label: 'Take weapons from the rack' });
  props.push({ kind: 'dummy', x: 38 * TS, y: 33 * TS, r: 6, label: null });
  props.push({ kind: 'bell', x: 52 * TS, y: 24 * TS, r: 6, label: 'Ring the bell (call the Brute)' });
  props.push({ kind: 'sign', x: 31 * TS, y: 34 * TS, r: 5, label: 'Read the sign' });
  for (const p of props) obstacles.push({ x: p.x, y: p.y, r: p.r, kind: p.kind });
  const clearOf = (x, y, d) => props.every((p) => Math.hypot(p.x - x, p.y - y) > d) && Math.hypot(x - 62 * TS, y - 30 * TS) > 70 && Math.hypot(x - spawnPoint.x, y - spawnPoint.y) > 50;
  for (let i = 0, n = 0; i < 400 && n < 16; i++) { const x = (12 + rnd() * 66) * TS, y = (10 + rnd() * 40) * TS; if (tileAt(x, y) >= 3 && clearOf(x, y, 50)) { obstacles.push({ x, y, r: 7 + rnd() * 5, kind: 'rock' }); n++; } }
  for (let i = 0, n = 0; i < 600 && n < 22; i++) { const x = (6 + rnd() * 78) * TS, y = (6 + rnd() * 48) * TS; const t = tileAt(x, y); if ((t === 2 || (t >= 3 && rnd() < 0.3)) && clearOf(x, y, 40)) { obstacles.push({ x, y, r: 4, kind: 'palm', h: 34 + rnd() * 10 }); n++; } }

  // pre-render the ground
  const ground = document.createElement('canvas'); ground.width = WW; ground.height = WH;
  {
    const g = ground.getContext('2d');
    const col = ['#163156', '#24507e', '#d6c08a', '#3f6f3a', '#376334'];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = map[y * MW + x]; g.fillStyle = col[t]; g.fillRect(x * TS, y * TS, TS, TS);
      for (let k = 0; k < 6; k++) {
        const px = x * TS + Math.floor(rnd() * TS), py = y * TS + Math.floor(rnd() * TS);
        g.fillStyle = t >= 3 ? (rnd() < 0.5 ? '#4a7c42' : '#33602f') : t === 2 ? (rnd() < 0.5 ? '#e4d09c' : '#c4ac74') : t === 1 ? '#2c5c8c' : '#1a3862';
        g.fillRect(px, py, 1, t >= 3 && rnd() < 0.3 ? 2 : 1);
      }
      if (t >= 3 && rnd() < 0.05) { g.fillStyle = rnd() < 0.5 ? '#e8d84a' : '#e87a9a'; g.fillRect(x * TS + 5, y * TS + 6, 2, 2); }
      // foam on shallow next to sand
      if (t === 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = map[(y + dy) * MW + (x + dx)]; if (n === 2) { g.fillStyle = 'rgba(230,240,250,.55)'; g.fillRect(x * TS + (dx > 0 ? TS - 2 : 0), y * TS + (dy > 0 ? TS - 2 : 0), dx ? 2 : TS, dy ? 2 : TS); } }
    }
    // path around the camp
    g.fillStyle = 'rgba(160,130,80,.5)'; for (let i = 0; i < 400; i++) { const a = rnd() * Math.PI * 2, r = rnd() * 46; g.fillRect(Math.round(31 * TS + Math.cos(a) * r * 1.4), Math.round(30 * TS + Math.sin(a) * r), 2, 2); }
  }

  // =============== ENTITIES ===============
  const player = {
    x: spawnPoint.x, y: spawnPoint.y, vx: 0, vy: 0, face: 0, r: 6, state: 'move', t: 0, anyT: 0,
    maxHp: PC.derived.hp, hp: PC.derived.hp, maxSt: PC.derived.stamina, st: PC.derived.stamina, regen: PC.derived.regen, def: PC.derived.defense, poise: PC.derived.poise,
    stUsedT: 9, exhausted: false, combo: 0, comboT: 0, move: null, hitSet: null, invuln: 0, parryT: 0, parried: false, blockHeldStart: 0,
    flasks: CFG.flasks + (PC.equipment.gift === 'medkit' ? 2 : 0), maxFlasks: CFG.flasks + (PC.equipment.gift === 'medkit' ? 2 : 0), healApplied: false,
    owned: [...new Set([PC.equipment.weapon, 'unarmed'])], wb: null, buffer: null, lock: null, reload: 0, flash: 0, walkT: 0, stepT: 0,
  };
  player.wb = weaponBuild(PC.equipment.weapon);
  const healMul = PC.profession === 'doc' ? 1.25 : 1;
  const enemies = [], projectiles = [], particles = [], floaters = [];
  const dummy = { kind: 'dummy', x: props[2].x, y: props[2].y, r: 7, hp: Infinity, maxHp: Infinity, alive: true, name: 'Training Dummy', flash: 0, shake: 0, dps: [], state: 'idle', poise: 1e9 };
  function spawnBrute() {
    const E = COMBAT.ENEMIES.brute;
    const e = { kind: 'brute', def: E, name: E.name, x: 62 * TS, y: 30 * TS, homeX: 62 * TS, homeY: 30 * TS, vx: 0, vy: 0, r: 8, hp: E.hp, maxHp: E.hp, poise: E.poise, poiseT: 0, face: Math.PI,
      state: 'idle', t: 0, cd: 0.6, alive: true, flash: 0, atk: null, hitDone: false, deadT: 0, wander: 0 };
    enemies.push(e); return e;
  }
  spawnBrute();
  const targets = () => [dummy, ...enemies.filter((e) => e.alive)];

  // quest log = test checklist
  const QUESTS = [
    { id: 'move', text: 'Sprint and roll around the island' }, { id: 'combo', text: 'Land a 3-hit light combo' }, { id: 'heavy', text: 'Land a heavy attack' },
    { id: 'block', text: 'Block an attack' }, { id: 'parry', text: 'Parry an attack, then riposte' }, { id: 'skill', text: 'Hit with your weapon skill' },
    { id: 'heal', text: 'Drink a tonic' }, { id: 'rack', text: 'Try a weapon from the rack' }, { id: 'brute', text: 'Defeat the Driftwood Brute' }, { id: 'rest', text: 'Rest at the beacon' },
  ];
  const done = new Set(); let rolled = false, sprinted = false;
  const complete = (id) => { if (!done.has(id)) { done.add(id); renderQuest(); toast('Quest: ' + QUESTS.find((q) => q.id === id).text + ' ✓'); } };

  // =============== FEEDBACK ===============
  let hitStop = 0, shake = 0;
  const spark = (x, y, color, n = 8, sp = 70) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random()); particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.3 + Math.random() * 0.25, t: 0, c: color }); } };
  const floater = (x, y, text, c = '#fff', big) => floaters.push({ x, y, text: String(text), c, t: 0, big });
  let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
  let bannerT; function banner(text, cls, dur = 2200) { const b = $('#banner'); b.textContent = text; b.className = 'on ' + cls; clearTimeout(bannerT); bannerT = setTimeout(() => (b.className = cls), dur); }

  // =============== MOVEMENT ===============
  function collide(e, nx, ny) {
    const ok = (x, y) => walkable(x - e.r, y) && walkable(x + e.r, y) && walkable(x, y - e.r * 0.6) && walkable(x, y + e.r * 0.4);
    if (ok(nx, e.y)) e.x = nx; else e.vx = 0;
    if (ok(e.x, ny)) e.y = ny; else e.vy = 0;
    for (const o of obstacles) {
      const dx = e.x - o.x, dy = (e.y - o.y) * 1.4, d = Math.hypot(dx, dy), min = e.r + o.r;
      if (d < min && d > 0.001) { e.x = o.x + (dx / d) * min; e.y = o.y + ((dy / d) * min) / 1.4; }
    }
    // keep bodies apart
    const bodies = [player, ...enemies.filter((q) => q.alive)];
    for (const b of bodies) { if (b === e) continue; const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy), min = e.r + b.r - 2; if (d < min && d > 0.001) { e.x = b.x + (dx / d) * min; e.y = b.y + (dy / d) * min; } }
  }
  const spend = (n) => { player.st = Math.max(0, player.st - n * (SP.mods.stamina || 1)); player.stUsedT = 0; if (player.st <= 0) player.exhausted = true; };
  const canAct = () => player.st > 0;

  function steer(dt, speedMul, allowSprint) {
    const m = IN.move(); const p = player;
    let target = 0, sprinting = false;
    if (m.mag) {
      target = m.mag < 1 ? CFG.walkSpeed : CFG.runSpeed;
      if (allowSprint && IN.down('sprint') && !p.exhausted && p.st > 0 && m.mag >= 1) { target = CFG.sprintSpeed; sprinting = true; p.st = Math.max(0, p.st - CFG.sprintCost * dt); p.stUsedT = 0; if (p.st <= 0) p.exhausted = true; sprinted = true; }
      target *= speedMul * (SP.mods.speed || 1);
      if (!p.lock) p.face = Math.atan2(m.y, m.x);
    }
    const tvx = m.x * target, tvy = m.y * target, rate = (m.mag ? CFG.accel : CFG.decel) * dt;
    p.vx += clamp(tvx - p.vx, -rate, rate); p.vy += clamp(tvy - p.vy, -rate, rate);
    p.sprinting = sprinting;
    collide(p, p.x + p.vx * dt, p.y + p.vy * dt);
  }

  // =============== COMBAT ===============
  function startMove(kind) {
    const p = player, wb = p.wb, prof = wb.prof;
    let mvd, anim;
    if (kind === 'light') { mvd = prof.light[p.combo % prof.light.length]; anim = wb.la; }
    else if (kind === 'heavy') { mvd = prof.heavy; anim = wb.ha; }
    else { mvd = SP.skill; anim = styleGroup.id === 'ranged' ? 'shoot' : styleGroup.id === 'kick' ? 'aerial' : styleGroup.id === 'pole' ? 'sweep' : styleGroup.id === 'martial' ? 'palm' : styleGroup.id === 'brawl' ? 'slam' : 'draw'; }
    if (!canAct()) { floater(p.x, p.y - 50, 'No stamina', '#d88a3a'); return false; }
    const ranged = prof.ranged && kind === 'light';
    if ((ranged || (kind === 'skill' && mvd.kind === 'shot')) && p.reload > 0) { floater(p.x, p.y - 50, 'Reloading…', '#aaa'); return false; }
    if (kind === 'skill' && mvd.kind === 'shot' && !prof.ranged) mvd = { ...mvd, kind: 'lunge', lunge: 40 };
    spend(mvd.stam);
    if (p.lock && p.lock.alive) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);
    p.state = 'attack'; p.t = 0; p.move = { ...mvd, type: kind, anim, ranged: ranged || mvd.kind === 'shot', fired: false }; p.hitSet = new Set(); p.buffer = null;
    if (kind === 'light') { p.combo++; p.comboT = 0; }
    if (kind !== 'light') p.combo = 0;
    return true;
  }
  function moveTotal(m) { return m.wu + m.act + m.rec; }

  function attackHits(m) {
    const p = player, cx = p.x, cy = p.y - 8, reach = (m.radius || p.wb.range), arc = m.radius ? 360 : p.wb.prof.arc;
    for (const t of targets()) {
      if (p.hitSet.has(t)) continue;
      const dx = t.x - cx, dy = (t.y - 8) - cy, d = Math.hypot(dx, dy);
      if (d > reach + t.r) continue;
      if (arc < 360 && angDiff(Math.atan2(dy, dx), p.face) > (arc / 2) * Math.PI / 180) continue;
      p.hitSet.add(t); damageTarget(t, m, Math.atan2(dy, dx));
    }
  }
  function damageTarget(t, m, ang, fromProjectile) {
    const p = player; let mul = m.m; let riposte = false;
    if (t.state === 'parried') { mul *= CFG.riposteMul; riposte = true; }
    let dmg = Math.round(p.wb.atk * mul);
    if (t.def) dmg = Math.max(1, Math.round(dmg * (100 / (100 + t.def.defense))));
    const stag = m.stag * (SP.mods.stagger || 1) * (riposte ? 2 : 1);
    t.flash = 0.12; hitStop = CFG.hitStop * (m.type === 'heavy' || riposte ? 1.8 : 1); shake = m.type === 'heavy' || riposte ? 3 : 1.5;
    spark(t.x, t.y - 22, riposte ? '#ffd060' : '#fff4c8', riposte ? 16 : 9);
    floater(t.x + (Math.random() * 10 - 5), t.y - 52, dmg, riposte ? '#ffd060' : '#ffffff', riposte);
    SFX.hit();
    if (riposte) { floater(t.x, t.y - 66, 'RIPOSTE', '#ffd060', true); if (done.has('parry') === false && p.parryDone) complete('parry'); }
    if (m.type === 'light' && p.combo >= 3) complete('combo');
    if (m.type === 'heavy') complete('heavy');
    if (m.type === 'skill') complete('skill');
    if (t.kind === 'dummy') { t.shake = 0.25; t.dps.push([performance.now(), dmg]); return; }
    t.hp -= dmg;
    const kb = (p.wb.prof.knock || 20) * (m.type === 'heavy' ? 1.5 : 1);
    t.vx += Math.cos(ang) * kb * 3; t.vy += Math.sin(ang) * kb * 3;
    if (t.state !== 'parried') { t.poise -= stag; t.poiseT = 0; }
    if (t.hp <= 0) return killEnemy(t);
    if (t.poise <= 0 && t.state !== 'parried') { t.state = 'stagger'; t.t = 0; t.poise = t.def.poise; t.atk = null; floater(t.x, t.y - 64, 'STAGGER', '#ffb060'); }
    else if (t.state === 'idle' || t.state === 'chase') { t.state = 'chase'; }
  }
  function killEnemy(t) {
    t.alive = false; t.state = 'dead'; t.deadT = 0; t.hp = 0; SFX.felled(); banner('ENEMY FELLED', 'gold'); complete('brute');
    spark(t.x, t.y - 20, '#c8a060', 24, 110);
    if (player.lock === t) player.lock = null;
  }
  function fireProjectile(m) {
    const p = player, r = p.wb.prof.ranged || { speed: 420, dist: 240, reload: 1 };
    const a = p.face, sx = p.x + Math.cos(a) * 12, sy = p.y - 22 + Math.sin(a) * 6;
    projectiles.push({ x: sx, y: sy, vx: Math.cos(a) * r.speed, vy: Math.sin(a) * r.speed, left: r.dist, m, from: 'player', pierce: m.kind === 'shot', hit: new Set(), kind: p.wb.w.kind });
    p.reload = r.reload; SFX.shot(); spark(sx + Math.cos(a) * 6, sy, '#ffd060', 6, 40); shake = 1.5;
  }

  // player takes a hit from an enemy attack
  function hitPlayer(e, dmg, poiseDmg) {
    const p = player;
    if (p.state === 'dead') return 'none';
    if (p.state === 'dodge' && p.t >= CFG.iframeStart && p.t <= CFG.iframeEnd) { floater(p.x, p.y - 54, 'dodged', '#9ad0ff'); return 'dodged'; }
    if (p.invuln > 0) return 'none';
    const facing = angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face) < (CFG.blockArc / 2) * Math.PI / 180;
    if (p.parryT > 0 && facing && p.state !== 'attack') {
      p.parried = true; p.parryDone = true; e.state = 'parried'; e.t = 0; e.atk = null; SFX.parry(); hitStop = 0.12; shake = 2;
      spark((p.x + e.x) / 2, p.y - 24, '#ffffff', 18, 120); floater(e.x, e.y - 64, 'PARRIED', '#ffffff', true); return 'parry';
    }
    if (p.blocking && facing && p.st > 0) {
      const taken = Math.round(dmg * (1 - CFG.blockReduce) * (100 / (100 + p.def)));
      p.hp -= taken; p.st -= dmg * CFG.blockStaminaPerDmg; p.stUsedT = 0; SFX.block(); spark(p.x + Math.cos(p.face) * 10, p.y - 24, '#c8d8ff', 8, 60);
      floater(p.x, p.y - 54, taken, '#c8c8c8'); complete('block');
      const a = Math.atan2(p.y - e.y, p.x - e.x); p.vx += Math.cos(a) * 60; p.vy += Math.sin(a) * 60;
      if (p.st <= 0) { p.st = 0; p.exhausted = true; p.state = 'stagger'; p.t = 0; p.stunFor = CFG.guardBreakStun; p.blocking = false; floater(p.x, p.y - 66, 'GUARD BROKEN', '#d8644e', true); SFX.hurt(); }
      if (p.hp <= 0) die();
      return 'block';
    }
    const taken = Math.round(dmg * (100 / (100 + p.def)));
    p.hp -= taken; SFX.hurt(); shake = 3; hitStop = CFG.hitStop; p.flash = 0.15; p.invuln = CFG.invulnAfterHit;
    floater(p.x, p.y - 54, taken, '#ff7a6a', true); spark(p.x, p.y - 22, '#ff6a5a', 10);
    if (p.hp <= 0) { die(); return 'hit'; }
    const armored = p.state === 'attack' && p.move && p.move.armor && poiseDmg < p.poise * 3;
    if (!armored) {
      if (p.state === 'heal' && !p.healApplied) floater(p.x, p.y - 66, 'interrupted', '#d8a060');
      p.state = poiseDmg > p.poise * 2.5 ? 'stagger' : 'hurt'; p.t = 0; p.stunFor = p.state === 'stagger' ? CFG.staggerTime : CFG.hurtTime; p.move = null; p.blocking = false;
      const a = Math.atan2(p.y - e.y, p.x - e.x); p.vx = Math.cos(a) * 110; p.vy = Math.sin(a) * 110;
    }
    return 'hit';
  }
  function die() {
    const p = player; p.hp = 0; p.state = 'dead'; p.t = 0; p.lock = null; SFX.die(); banner('YOU HAVE FALLEN', 'red', CFG.respawnTime * 1000);
  }
  function respawn(rest) {
    const p = player; p.hp = p.maxHp; p.st = p.maxSt; p.exhausted = false; p.flasks = p.maxFlasks; p.state = 'move'; p.t = 0; p.vx = p.vy = 0; p.invuln = 1;
    if (!rest) { p.x = spawnPoint.x; p.y = spawnPoint.y; }
    enemies.length = 0; spawnBrute(); projectiles.length = 0;
  }

  // =============== PLAYER UPDATE (state machine) ===============
  function updatePlayer(dt) {
    const p = player; p.t += dt; p.comboT += dt; p.stUsedT += dt; p.invuln = Math.max(0, p.invuln - dt); p.parryT = Math.max(0, p.parryT - dt); p.reload = Math.max(0, p.reload - dt); p.flash = Math.max(0, p.flash - dt);
    if (p.comboT > CFG.comboReset && p.state !== 'attack') p.combo = 0;
    // buffered inputs
    for (const a of ['light', 'heavy', 'skill', 'dodge', 'heal']) if (IN.pressed(a)) p.buffer = { a, t: performance.now() };
    if (p.buffer && performance.now() - p.buffer.t > CFG.inputBuffer * 1000) p.buffer = null;
    const take = (a) => { if (p.buffer && p.buffer.a === a) { p.buffer = null; return true; } return false; };
    // block / parry input
    if (IN.pressed('block') && ['move', 'attack'].includes(p.state)) { p.parryT = p.state === 'move' ? CFG.parryWindow + (SP.mods.parry || 0) : 0; p.parried = false; p.blockHeldStart = performance.now(); }
    // lock-on
    if (IN.pressed('lock')) toggleLock();
    if (p.lock && (!p.lock.alive || Math.hypot(p.lock.x - p.x, p.lock.y - p.y) > CFG.lockBreak)) p.lock = null;
    if (p.lock) { if (IN.pressed('targetNext')) switchTarget(1); if (IN.pressed('targetPrev')) switchTarget(-1); }
    else if (p.state === 'move') { if (IN.pressed('cycleNext')) cycleWeapon(1); if (IN.pressed('cyclePrev')) cycleWeapon(-1); }
    if (p.lock && ['move'].includes(p.state)) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);

    // stamina regen
    if (p.stUsedT > CFG.regenDelay && !p.sprinting && p.state !== 'dodge' && p.state !== 'attack') { p.st = Math.min(p.maxSt, p.st + p.regen * dt * (p.blocking ? 0.4 : 1)); }
    if (p.exhausted && p.st >= p.maxSt * CFG.exhaustedRecover) p.exhausted = false;

    switch (p.state) {
      case 'move': {
        p.blocking = IN.down('block') && p.st > 0;
        // tap-release with nothing to parry = whiff
        if (IN.released('block') && !p.parried && (performance.now() - p.blockHeldStart) / 1000 < CFG.tapTime) { p.state = 'parryWhiff'; p.t = 0; p.blocking = false; SFX.whiff(); break; }
        steer(dt, p.blocking ? CFG.blockSpeedMul : 1, !p.blocking);
        if (take('dodge')) { startDodge(); break; }
        if (take('light')) { if (startMove('light')) SFX.swing(); break; }
        if (take('heavy')) { if (startMove('heavy')) SFX.heavy(); break; }
        if (take('skill')) { if (startMove('skill')) SFX.heavy(); break; }
        if (take('heal')) { if (p.flasks > 0) { p.state = 'heal'; p.t = 0; p.healApplied = false; } else floater(p.x, p.y - 54, 'No tonics left', '#d8a060'); break; }
        if (IN.pressed('interact')) interact();
        // footsteps
        const sp = Math.hypot(p.vx, p.vy); p.walkT += dt * sp; p.stepT += dt * sp; if (p.stepT > 22) { p.stepT = 0; SFX.step(); }
        break;
      }
      case 'attack': {
        const m = p.move, T = moveTotal(m);
        p.blocking = false;
        p.vx *= 0.8; p.vy *= 0.8;
        if (p.t < m.wu) { // wind-up: slight turn toward lock target
          if (p.lock) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);
        } else if (p.t < m.wu + m.act) {
          if (m.lunge) { const sp = m.lunge / m.act; collide(p, p.x + Math.cos(p.face) * sp * dt, p.y + Math.sin(p.face) * sp * dt); }
          if (m.ranged) { if (!m.fired) { m.fired = true; fireProjectile(m); } }
          else attackHits(m);
        } else {
          // recovery: chain light combos late, roll-cancel at the very end (not for heavies)
          const into = (p.t - m.wu - m.act) / m.rec;
          if (m.type === 'light' && into > 0.35 && p.buffer && p.buffer.a === 'light' && p.st > 0) { p.buffer = null; if (startMove('light')) SFX.swing(); break; }
          if (into > (m.type === 'light' ? 0.55 : 0.85) && p.buffer && p.buffer.a === 'dodge') { p.buffer = null; startDodge(); break; }
        }
        collide(p, p.x + p.vx * dt, p.y + p.vy * dt);
        if (p.t >= T) { p.state = 'move'; p.t = 0; p.move = null; }
        break;
      }
      case 'dodge': {
        const k = p.t / CFG.dodgeTime, sp = (CFG.dodgeDist / CFG.dodgeTime) * (1.5 - k);
        collide(p, p.x + p.dodgeX * sp * dt, p.y + p.dodgeY * sp * dt);
        if (p.t >= CFG.dodgeTime) { p.state = 'dodgeRec'; p.t = 0; p.vx = p.dodgeX * 20; p.vy = p.dodgeY * 20; }
        break;
      }
      case 'dodgeRec': steer(dt, 0.3, false); if (p.t >= CFG.dodgeRecovery) { p.state = 'move'; p.t = 0; } break;
      case 'parryWhiff': p.vx *= 0.85; p.vy *= 0.85; collide(p, p.x + p.vx * dt, p.y + p.vy * dt); if (p.t >= CFG.parryWhiffLag) { p.state = 'move'; p.t = 0; } break;
      case 'hurt': case 'stagger': p.blocking = false; p.vx *= 0.88; p.vy *= 0.88; collide(p, p.x + p.vx * dt, p.y + p.vy * dt); if (p.t >= p.stunFor) { p.state = 'move'; p.t = 0; } break;
      case 'heal': {
        steer(dt, CFG.healSpeedMul, false);
        if (!p.healApplied && p.t >= CFG.healTime * 0.7) { p.healApplied = true; p.flasks--; const h = Math.round(p.maxHp * CFG.healFrac * healMul); p.hp = Math.min(p.maxHp, p.hp + h); floater(p.x, p.y - 56, '+' + h, '#8ae07a', true); SFX.heal(); complete('heal'); for (let i = 0; i < 10; i++) particles.push({ x: p.x + Math.random() * 16 - 8, y: p.y - Math.random() * 30, vx: 0, vy: -30, life: 0.6, t: 0, c: '#8ae07a' }); }
        if (p.t >= CFG.healTime) { p.state = 'move'; p.t = 0; }
        break;
      }
      case 'dead': if (p.t >= CFG.respawnTime) respawn(false); break;
    }
    if (rolled && sprinted) complete('move');
  }
  function startDodge() {
    const p = player; if (!canAct()) { floater(p.x, p.y - 54, 'No stamina', '#d88a3a'); return; }
    spend(CFG.dodgeCost); const m = IN.move();
    const a = m.mag ? Math.atan2(m.y, m.x) : p.face; p.dodgeX = Math.cos(a); p.dodgeY = Math.sin(a); if (!p.lock) p.face = a;
    p.state = 'dodge'; p.t = 0; p.blocking = false; p.move = null; SFX.roll(); rolled = true;
    for (let i = 0; i < 6; i++) particles.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 15, life: 0.35, t: 0, c: 'rgba(220,200,160,.8)' });
  }
  function toggleLock() {
    const p = player; if (p.lock) { p.lock = null; return; }
    let best = null, bd = CFG.lockRange; for (const t of targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } }
    p.lock = best; if (!best) floater(p.x, p.y - 54, 'No target', '#aaa');
  }
  function switchTarget(dir) {
    const p = player, list = targets().filter((t) => Math.hypot(t.x - p.x, t.y - p.y) < CFG.lockRange).sort((a, b) => Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x));
    if (list.length < 2) return; const i = list.indexOf(p.lock); p.lock = list[(i + dir + list.length) % list.length];
  }
  function cycleWeapon(dir) {
    const p = player; if (p.owned.length < 2) { floater(p.x, p.y - 54, 'Only one weapon', '#aaa'); return; }
    const i = p.owned.indexOf(p.wb.id); equip(p.owned[(i + dir + p.owned.length) % p.owned.length]);
  }
  function equip(wid) { player.wb = weaponBuild(wid); player.combo = 0; renderEquip(); if (wid !== PC.equipment.weapon) complete('rack'); floater(player.x, player.y - 54, player.wb.w.name, '#e2cf9f'); }
  function nearestProp() { let best = null, bd = 30; for (const pr of props) { if (!pr.label) continue; const d = Math.hypot(pr.x - player.x, pr.y - player.y); if (d < bd) { bd = d; best = pr; } } return best; }
  function interact() {
    const pr = nearestProp(); if (!pr) return;
    if (pr.kind === 'beacon') { respawn(true); banner('REST', 'gold', 1400); toast('HP and tonics restored. The Brute is back on its feet.'); SFX.heal(); complete('rest'); }
    if (pr.kind === 'rack') { const all = CC.WEAPONS.map((w) => w.id); player.owned = [...new Set([...player.owned, ...all])]; toast(`You take every weapon from the rack. ${IN.device === 'pad' ? 'D-pad ← →' : 'Mouse wheel'} or Equipment (${IN.name(IN.binds.equipment.kb)}) to swap.`); renderEquip(); }
    if (pr.kind === 'bell') { if (!enemies.some((e) => e.alive)) { enemies.length = 0; spawnBrute(); toast('The bell tolls. The Brute returns.'); } else toast('The Brute is still out there.'); tone(330, 0.8, 'triangle', 0.06); tone(495, 0.8, 'triangle', 0.04, 0, 0.02); }
    if (pr.kind === 'sign') openMenu('quests');
  }

  // =============== ENEMY AI ===============
  function updateEnemy(e, dt) {
    const E = e.def, p = player;
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt; e.poiseT += dt;
    if (e.poiseT > E.poiseRegen) e.poise = Math.min(E.poise, e.poise + 30 * dt);
    if (!e.alive) { e.deadT += dt; return; }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    let mvx = 0, mvy = 0, sp = E.speed;
    switch (e.state) {
      case 'idle':
        e.wander -= dt; if (e.wander < 0) { e.wander = 2 + Math.random() * 2; e.wa = Math.random() * Math.PI * 2; e.wm = Math.random() < 0.5; }
        if (e.wm && Math.hypot(e.x - e.homeX, e.y - e.homeY) < 60) { mvx = Math.cos(e.wa); mvy = Math.sin(e.wa); sp *= 0.4; e.face = e.wa; }
        if (d < E.detect && p.state !== 'dead') { e.state = 'chase'; floater(e.x, e.y - 64, '!', '#ff5a4a', true); }
        break;
      case 'chase':
        if (p.state === 'dead' || d > E.detect * 1.8) { e.state = 'idle'; break; }
        e.face = toP;
        if (d > E.attackRange) { mvx = dx / d; mvy = dy / d; }
        else if (e.cd <= 0) { const heavy = Math.random() < 0.32; e.atk = heavy ? { name: 'slam', wu: E.windup * 1.55, act: E.active, rec: E.recover * 1.2, dmg: E.dmg * 1.6, stag: 60, reach: E.reach + 6, lunge: 26 } : { name: 'swing', wu: E.windup, act: E.active, rec: E.recover, dmg: E.dmg, stag: 30, reach: E.reach, lunge: 14 }; e.state = 'windup'; e.t = 0; e.hitDone = false; SFX.telegraph(); }
        else { mvx = -dy / d * 0.5; mvy = dx / d * 0.5; sp *= 0.5; } // circle while waiting
        break;
      case 'windup': if (e.t < e.atk.wu * 0.6) e.face = toP; if (e.t >= e.atk.wu) { e.state = 'attack'; e.t = 0; } break;
      case 'attack': {
        const a = e.atk; collide(e, e.x + Math.cos(e.face) * (a.lunge / a.act) * dt, e.y + Math.sin(e.face) * (a.lunge / a.act) * dt);
        if (!e.hitDone && d < a.reach + p.r && angDiff(toP, e.face) < (E.arc / 2) * Math.PI / 180) { e.hitDone = true; const r = hitPlayer(e, a.dmg, a.stag); if (r === 'parry') break; }
        if (e.state === 'attack' && e.t >= a.act) { e.state = 'recover'; e.t = 0; }
        break;
      }
      case 'recover': if (e.t >= e.atk.rec) { e.state = 'chase'; e.t = 0; e.cd = E.cooldown * (0.7 + Math.random() * 0.6); e.atk = null; } break;
      case 'stagger': if (e.t >= 1.0) { e.state = 'chase'; e.t = 0; e.cd = 0.4; } break;
      case 'parried': if (e.t >= CFG.parryStun) { e.state = 'chase'; e.t = 0; e.cd = 0.5; } break;
    }
    e.vx *= 0.82; e.vy *= 0.82;
    collide(e, e.x + (mvx * sp + e.vx) * dt, e.y + (mvy * sp + e.vy) * dt);
  }

  function updateProjectiles(dt) {
    for (const pr of projectiles) {
      const st = Math.hypot(pr.vx, pr.vy) * dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.left -= st;
      for (const t of targets()) { if (pr.hit.has(t)) continue; if (Math.hypot(t.x - pr.x, t.y - 22 - pr.y) < t.r + 6) { pr.hit.add(t); damageTarget(t, pr.m, Math.atan2(pr.vy, pr.vx), true); if (!pr.pierce) pr.left = 0; } }
      for (const o of obstacles) if (o.kind === 'rock' && Math.hypot(o.x - pr.x, o.y - 6 - pr.y) < o.r) { pr.left = 0; spark(pr.x, pr.y, '#bbb', 4, 30); }
    }
    for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].left <= 0) projectiles.splice(i, 1);
  }

  // =============== RENDER ===============
  const cv = $('#game'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const spr = document.createElement('canvas'); spr.width = 48; spr.height = 64; const sc = spr.getContext('2d');
  const cam = { x: player.x, y: player.y };
  const playerSprite = { gender: PC.identity.gender, body: PC.identity.body, age: PC.identity.age, race: PC.race, look: PC.look };
  const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * 0.9 ? (c > 0 ? 1 : 3) : (s > 0 ? 0 : 2); };
  function drawChar(s, x, y, o, fx = {}) {
    sc.clearRect(0, 0, 48, 64); PX.draw(sc, s, { ...o, x: 0, y: 0 });
    if (fx.tint) { sc.globalCompositeOperation = 'source-atop'; sc.fillStyle = fx.tint; sc.fillRect(0, 0, 48, 64); sc.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
    if (fx.rot) { ctx.translate(0, -18); ctx.rotate(fx.rot); ctx.translate(0, 18); }
    if (fx.squash) ctx.scale(1 + fx.squash, 1 - fx.squash);
    ctx.drawImage(spr, -24, -61); ctx.restore();
  }
  const attackT = (m, t) => { // map move phase to the sprite's 9-step attack cycle
    const s = t < m.wu ? (t / m.wu) * 2.5 : t < m.wu + m.act ? 2.5 + ((t - m.wu) / m.act) * 2 : 4.5 + ((t - m.wu - m.act) / m.rec) * 4.4;
    return s * 110;
  };
  function renderPlayer(now) {
    const p = player, s = { ...playerSprite, weapon: p.wb.w.kind, anim: p.move ? p.move.anim : p.wb.la };
    const dir = dirOf(p.face); let pose = 'idle', t = now, fx = {};
    const spd = Math.hypot(p.vx, p.vy);
    if (p.state === 'move' || p.state === 'heal' || p.state === 'dodgeRec') { pose = p.blocking ? 'guard' : spd > 8 ? 'walk' : 'idle'; t = pose === 'walk' ? p.walkT * (p.sprinting ? 7 : 6) : now; }
    if (p.state === 'attack') { pose = 'attack'; t = attackT(p.move, p.t); }
    if (p.state === 'parryWhiff') { pose = 'guard'; fx.tint = 'rgba(120,120,160,.25)'; }
    if (p.state === 'dodge') { pose = 'walk'; t = p.t * 3000; const k = p.t / CFG.dodgeTime; fx.rot = (p.dodgeX >= 0 ? 1 : -1) * k * Math.PI * 2; fx.squash = 0.12; }
    if (p.state === 'hurt' || p.state === 'stagger') { pose = 'idle'; t = 0; fx.tint = p.flash > 0 ? 'rgba(255,255,255,.8)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : null; }
    if (p.state === 'dead') { pose = 'idle'; t = 0; fx.rot = Math.min(1, p.t * 2) * Math.PI / 2; fx.alpha = Math.max(0.2, 1 - p.t / CFG.respawnTime); fx.tint = 'rgba(80,0,0,.3)'; }
    if (p.invuln > 0 && p.state === 'move' && Math.floor(now / 60) % 2) fx.alpha = 0.55;
    if (p.flash > 0 && !fx.tint) fx.tint = 'rgba(255,255,255,.7)';
    drawChar(s, p.x, p.y, { dir, pose, t }, fx);
    if (p.state === 'heal') { ctx.fillStyle = '#8a3a2a'; ctx.fillRect(Math.round(p.x + 6), Math.round(p.y - 34), 3, 5); ctx.fillStyle = '#e2cf9f'; ctx.fillRect(Math.round(p.x + 6), Math.round(p.y - 36), 3, 2); }
    if (p.state === 'stagger') stars(p.x, p.y - 50, now);
    if (p.parryT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(p.x + Math.cos(p.face) * 10, p.y - 22, 9, p.face - 1, p.face + 1); ctx.stroke(); }
  }
  function stars(x, y, now) { for (let i = 0; i < 3; i++) { const a = now / 200 + i * 2.1; ctx.fillStyle = '#ffd060'; ctx.fillRect(Math.round(x + Math.cos(a) * 8), Math.round(y + Math.sin(a) * 3), 2, 2); } }
  function renderEnemy(e, now) {
    const E = e.def; let pose = 'idle', t = now, fx = {};
    const dir = dirOf(e.face);
    if (!e.alive) { if (e.deadT > 2.5) return; fx.rot = Math.min(1, e.deadT * 2) * Math.PI / 2 * (Math.cos(e.face) > 0 ? -1 : 1); fx.alpha = Math.max(0, 1 - e.deadT / 2.5); }
    else if (e.state === 'chase' || e.state === 'idle') { const sp = Math.hypot(e.vx, e.vy); pose = 'walk'; t = now * 0.8; if (e.state === 'idle' && !e.wm) pose = 'idle'; }
    else if (e.state === 'windup') { pose = 'attack'; t = (e.t / e.atk.wu) * 2.4 * 110; const k = Math.floor(now / 80) % 2; fx.tint = e.atk.name === 'slam' ? (k ? 'rgba(255,140,30,.45)' : 'rgba(255,140,30,.2)') : (k ? 'rgba(255,40,40,.4)' : 'rgba(255,40,40,.15)'); }
    else if (e.state === 'attack') { pose = 'attack'; t = (2.5 + (e.t / e.atk.act) * 2) * 110; }
    else if (e.state === 'recover') { pose = 'attack'; t = (4.5 + (e.t / e.atk.rec) * 4.4) * 110; }
    else if (e.state === 'stagger' || e.state === 'parried') { pose = 'idle'; t = 0; fx.tint = 'rgba(255,220,120,.25)'; }
    if (e.flash > 0) fx.tint = 'rgba(255,255,255,.85)';
    drawChar({ ...E.sprite, anim: e.atk && e.atk.name === 'slam' ? 'heavy' : 'slash' }, e.x, e.y, { dir, pose, t }, fx);
    if (!e.alive) return;
    if (e.state === 'windup') { ctx.fillStyle = e.atk.name === 'slam' ? '#ffa030' : '#ff4a3a'; ctx.font = 'bold 14px "Pixelify Sans"'; ctx.textAlign = 'center'; ctx.fillText(e.atk.name === 'slam' ? '!!' : '!', Math.round(e.x), Math.round(e.y - 52)); }
    if (e.state === 'stagger' || e.state === 'parried') stars(e.x, e.y - 52, now);
    if (e.hp < e.maxHp || player.lock === e) { const w = 34; ctx.fillStyle = '#120c06'; ctx.fillRect(Math.round(e.x - w / 2 - 1), Math.round(e.y - 60), w + 2, 5); ctx.fillStyle = '#8a1e18'; ctx.fillRect(Math.round(e.x - w / 2), Math.round(e.y - 59), Math.round(w * e.hp / e.maxHp), 3); ctx.fillStyle = 'rgba(210,169,78,.9)'; ctx.fillRect(Math.round(e.x - w / 2), Math.round(e.y - 56), Math.round(w * Math.max(0, e.poise) / E.poise), 1); }
  }
  function renderProp(pr, now) {
    const x = Math.round(pr.x), y = Math.round(pr.y);
    if (pr.kind === 'beacon') {
      ctx.fillStyle = '#4a4a52'; ctx.fillRect(x - 6, y - 4, 12, 5); ctx.fillStyle = '#6a6a74'; ctx.fillRect(x - 4, y - 18, 8, 15); ctx.fillStyle = '#2a2a30'; ctx.fillRect(x - 3, y - 16, 6, 3);
      const f = Math.sin(now / 90) + Math.sin(now / 37);
      const g = ctx.createRadialGradient(x, y - 22, 1, x, y - 22, 30 + f * 2); g.addColorStop(0, 'rgba(255,190,90,.45)'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - 34, y - 56, 68, 68);
      ctx.fillStyle = '#ff8a2a'; ctx.fillRect(x - 3, y - 24, 6, 5); ctx.fillStyle = '#ffd36a'; ctx.fillRect(x - 2, y - 27 - (f > 0.8 ? 1 : 0), 4, 6); ctx.fillStyle = '#fff4c8'; ctx.fillRect(x - 1, y - 23, 2, 2);
    }
    if (pr.kind === 'rack') {
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 12, y - 22, 2, 23); ctx.fillRect(x + 10, y - 22, 2, 23); ctx.fillRect(x - 12, y - 20, 24, 2); ctx.fillRect(x - 12, y - 6, 24, 2);
      const cols = ['#d8dee8', '#b0a294', '#7a7e88', '#8e5a2a', '#c8ccd4']; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - 9 + i * 4, y - 26, 2, 22); });
    }
    if (pr.kind === 'bell') { ctx.fillStyle = '#4a2e1a'; ctx.fillRect(x - 8, y - 30, 2, 31); ctx.fillRect(x + 6, y - 30, 2, 31); ctx.fillRect(x - 8, y - 30, 16, 2); ctx.fillStyle = '#c8a030'; ctx.fillRect(x - 4, y - 27, 8, 8); ctx.fillRect(x - 5, y - 21, 10, 2); }
    if (pr.kind === 'sign') { ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 1, y - 14, 2, 15); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x - 9, y - 20, 18, 9); ctx.fillStyle = '#4a2e1a'; ctx.fillRect(x - 6, y - 17, 12, 1); ctx.fillRect(x - 6, y - 14, 9, 1); }
    if (pr.kind === 'dummy') {
      const sh = dummy.shake > 0 ? Math.sin(now / 20) * 2 : 0;
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 1, y - 30, 3, 31); ctx.fillStyle = '#c8a870'; ctx.fillRect(x - 6 + sh, y - 30, 12, 14); ctx.fillRect(x - 4 + sh, y - 40, 8, 9); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x - 10 + sh, y - 26, 20, 3);
      ctx.fillStyle = '#c03a2a'; ctx.fillRect(x - 2 + sh, y - 25, 4, 4);
      if (dummy.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 6 + sh, y - 40, 12, 24); }
    }
  }
  function renderObstacle(o, now) {
    const x = Math.round(o.x), y = Math.round(o.y);
    if (o.kind === 'rock') { ctx.fillStyle = '#3a3a42'; ctx.beginPath(); ctx.ellipse(x, y - o.r * 0.5, o.r + 1, o.r * 0.8 + 1, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#6a6a74'; ctx.beginPath(); ctx.ellipse(x, y - o.r * 0.6, o.r, o.r * 0.75, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a8a94'; ctx.fillRect(x - o.r * 0.5, y - o.r * 1.1, o.r * 0.6, 2); }
    if (o.kind === 'palm') {
      const sw = Math.sin(now / 900 + o.x) * 1.5;
      for (let i = 0; i < o.h; i += 2) { ctx.fillStyle = i % 4 ? '#8a5a2a' : '#6a4422'; ctx.fillRect(Math.round(x + Math.sin(i / 10) * 3 + (i / o.h) * sw), y - i, 3, 2); }
      const tx = Math.round(x + Math.sin(o.h / 10) * 3 + sw), ty = y - o.h;
      ctx.fillStyle = '#2f6a2a'; for (let a = 0; a < 6; a++) { const aa = a * 1.05 + 0.3; for (let r = 0; r < 14; r++) ctx.fillRect(Math.round(tx + Math.cos(aa) * r), Math.round(ty + Math.sin(aa) * r * 0.5 + r * r * 0.03), 3, 2); }
      ctx.fillStyle = '#4a8a3a'; ctx.fillRect(tx - 2, ty - 2, 6, 4); ctx.fillStyle = '#6a4a22'; ctx.fillRect(tx, ty + 2, 3, 3);
    }
  }
  function render(now) {
    const p = player;
    cam.x += (p.x - cam.x) * 0.12; cam.y += (p.y - 12 - cam.y) * 0.12;
    let cx = clamp(Math.round(cam.x - VW / 2), 0, WW - VW), cy = clamp(Math.round(cam.y - VH / 2), 0, WH - VH);
    if (shake > 0) { cx += Math.round((Math.random() - 0.5) * shake * 2); cy += Math.round((Math.random() - 0.5) * shake * 2); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(ground, cx, cy, VW, VH, 0, 0, VW, VH);
    ctx.translate(-cx, -cy);
    // water sparkle
    for (let i = 0; i < 60; i++) { const wx = cx + ((i * 97 + Math.floor(now / 50)) % VW), wy = cy + ((i * 53) % VH); if (tileAt(wx, wy) <= 1 && Math.sin(now / 400 + i) > 0.6) { ctx.fillStyle = 'rgba(200,225,255,.5)'; ctx.fillRect(wx, wy, 2, 1); } }
    // shadows
    const ents = [...obstacles.filter((o) => o.kind === 'rock' || o.kind === 'palm').map((o) => ({ y: o.y, f: () => renderObstacle(o, now) })), ...props.map((pr) => ({ y: pr.y, f: () => renderProp(pr, now) })),
      { y: p.y, f: () => renderPlayer(now) }, ...enemies.map((e) => ({ y: e.y, f: () => renderEnemy(e, now) }))];
    for (const c of [p, ...enemies.filter((e) => e.alive)]) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(Math.round(c.x), Math.round(c.y), 8, 3, 0, 0, 7); ctx.fill(); }
    ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    // projectiles
    for (const pr of projectiles) { ctx.fillStyle = pr.kind === 'slingshot' ? '#9a9a9a' : '#ffe08a'; ctx.fillRect(Math.round(pr.x) - 1, Math.round(pr.y) - 1, 3, 2); ctx.fillStyle = 'rgba(255,220,140,.4)'; ctx.fillRect(Math.round(pr.x - pr.vx * 0.015), Math.round(pr.y - pr.vy * 0.015), 2, 1); }
    // attack arc (subtle) during active frames
    if (p.state === 'attack' && p.move && !p.move.ranged && p.t >= p.move.wu && p.t < p.move.wu + p.move.act) {
      const r = p.move.radius || p.wb.range, arc = p.move.radius ? Math.PI : (p.wb.prof.arc / 2) * Math.PI / 180;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y - 8, r, p.face - arc, p.face + arc); ctx.stroke(); ctx.lineWidth = 1;
    }
    // lock reticle
    if (p.lock) { const t = p.lock, k = 3 + Math.sin(now / 150); ctx.fillStyle = '#fff'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillRect(Math.round(t.x + dx * (10 + k)) - 1, Math.round(t.y - 22 + dy * (10 + k)) - 1, 3, 3); ctx.fillStyle = '#d2a94e'; ctx.fillRect(Math.round(t.x) - 1, Math.round(t.y - 22) - 1, 2, 2); }
    // particles + floaters
    for (const q of particles) { ctx.fillStyle = q.c; ctx.globalAlpha = Math.max(0, 1 - q.t / q.life); ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); }
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
    for (const f of floaters) { ctx.font = `${f.big ? 'bold 13px' : '10px'} "Pixelify Sans"`; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1); ctx.fillStyle = '#000'; ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y - f.t * 18) + 1); ctx.fillStyle = f.c; ctx.fillText(f.text, Math.round(f.x), Math.round(f.y - f.t * 18)); }
    ctx.globalAlpha = 1;
    // dummy dps
    const recent = dummy.dps.filter((d) => now - d[0] < 3000); dummy.dps = recent;
    if (recent.length && Math.hypot(p.x - dummy.x, p.y - dummy.y) < 160) { const tot = recent.reduce((a, b) => a + b[1], 0); ctx.font = '10px "Pixelify Sans"'; ctx.fillStyle = '#e2cf9f'; ctx.fillText(`${tot} dmg / 3s`, Math.round(dummy.x), Math.round(dummy.y - 46)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // vignette
    const v = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.4, VW / 2, VH / 2, VH * 0.9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.45)'); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
    if (p.hp < p.maxHp * 0.25 && p.state !== 'dead') { ctx.fillStyle = `rgba(140,0,0,${0.12 + 0.08 * Math.sin(now / 200)})`; ctx.fillRect(0, 0, VW, VH); }
  }

  // =============== HUD ===============
  const hpEl = $('#hp'), stEl = $('#st');
  function fitCanvas() { const s = Math.max(1, Math.min(innerWidth / VW, innerHeight / VH)); cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px'; }
  addEventListener('resize', fitCanvas); fitCanvas();
  $('#pname').textContent = PC.name + (PC.missing ? ' (no saved pirate — using a test character)' : '');
  function renderHUD() {
    const p = player, base = 1.1;
    hpEl.style.width = Math.min(520, p.maxHp * 0.5) * base + 'px'; stEl.style.width = Math.min(420, p.maxSt * 2) * base + 'px';
    hpEl.querySelector('i').style.width = (100 * Math.max(0, p.hp) / p.maxHp) + '%'; hpEl.querySelector('b').style.width = (100 * Math.max(0, p.hp) / p.maxHp) + '%';
    stEl.querySelector('i').style.width = (100 * p.st / p.maxSt) + '%'; stEl.querySelector('b').style.width = (100 * p.st / p.maxSt) + '%';
    stEl.classList.toggle('ex', p.exhausted);
    $('#stlbl').textContent = p.exhausted ? 'EXHAUSTED — let your stamina recover' : `${Math.ceil(Math.max(0, p.hp))} / ${p.maxHp} HP`;
    $('#fcount').textContent = '×' + p.flasks;
    const pr = player.state === 'move' ? nearestProp() : null; const ie = $('#interact');
    if (pr) { ie.innerHTML = IN.prompt('interact', pr.label); ie.style.display = 'block'; } else ie.style.display = 'none';
  }
  function renderEquip() {
    const w = player.wb.w, ws = $('#wslot'); ws.innerHTML = ''; ws.appendChild(PX.weaponIcon(w.kind, 3));
    const fs = $('#fslot'); [...fs.querySelectorAll('canvas')].forEach((c) => c.remove()); fs.prepend(tonicIcon());
    $('#winfo').innerHTML = `<b>${esc(w.name)}</b><span>${esc(styleDef.name)} · ATK ${player.wb.atk}${player.owned.length > 1 ? ` · ${player.owned.indexOf(w.id) + 1}/${player.owned.length}` : ''}</span>`;
  }
  function tonicIcon() { const c = document.createElement('canvas'); c.width = 54; c.height = 54; c.className = 'pxi'; const x = c.getContext('2d'); const P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a * 6, b * 6, w * 6, h * 6); }; P(3, 0, 3, 1, '#8a6a3a'); P(3, 1, 3, 2, '#c8d8e8'); P(2, 3, 5, 5, '#c8d8e8'); P(2, 4, 5, 4, '#b03a2a'); P(3, 4, 1, 2, '#e87a6a'); c.style.imageRendering = 'pixelated'; return c; }
  function renderPrompts() {
    const L = [['light', 'Light attack'], ['heavy', 'Heavy attack'], ['dodge', 'Dodge / roll'], ['block', IN.device === 'pad' ? 'Block · tap to parry' : 'Hold: block · tap: parry'], ['lock', 'Lock-on'], ['skill', SP.skill.name], ['heal', 'Tonic'], ['sprint', 'Sprint'], ['pause', 'Menu']];
    $('#prompts').innerHTML = L.map(([a, t]) => IN.prompt(a, t)).filter(Boolean).join('');
    renderHUD();
  }
  function renderQuest() { $('#quest').innerHTML = '<h4>Test Island</h4>' + QUESTS.map((q) => `<div class="${done.has(q.id) ? 'ok' : ''}">${esc(q.text)}</div>`).join(''); }
  IN.onDevice(() => { renderPrompts(); if (menu.open) renderMenu(); });

  // =============== MENUS ===============
  const menu = { open: null, stack: [], cur: 0, tab: 0, draft: null, captureFor: null, pending: null };
  const menuEl = $('#menu'), mbody = $('#mbody');
  function openMenu(id, push) { if (push && menu.open) menu.stack.push([menu.open, menu.cur, menu.tab]); else menu.stack = []; menu.open = id; menu.cur = 0; menu.tab = 0; if (id === 'controls') menu.draft = JSON.parse(JSON.stringify(IN.binds)); menuEl.classList.add('on'); renderMenu(); }
  function closeMenu() { if (menu.stack.length) { const [id, c, t] = menu.stack.pop(); menu.open = id; menu.cur = c; menu.tab = t; renderMenu(); return; } menu.open = null; menuEl.classList.remove('on'); }
  const MI = (html, fn, cls = '') => ({ html, fn, cls });
  const CTABS = ['Movement', 'Combat', 'Interaction', 'Inventory and Menus', 'Controller'];
  function menuItems() {
    const p = player;
    switch (menu.open) {
      case 'pause': return { title: 'Paused', items: [
        MI('Resume', () => closeMenu()), MI(`Inventory <small>${IN.name(IN.binds.inventory.kb)}</small>`, () => openMenu('inventory', true)), MI(`Character <small>${IN.name(IN.binds.character.kb)}</small>`, () => openMenu('character', true)),
        MI(`Equipment <small>${IN.name(IN.binds.equipment.kb)}</small>`, () => openMenu('equipment', true)), MI(`Map <small>${IN.name(IN.binds.map.kb)}</small>`, () => openMenu('map', true)), MI(`Quest Log <small>${IN.name(IN.binds.quests.kb)}</small>`, () => openMenu('quests', true)),
        MI('Settings', () => openMenu('settings', true)), MI('Back to Character Creation', () => (location.href = 'index.html')) ] };
      case 'settings': return { title: 'Settings', items: [MI('Controls', () => openMenu('controls', true)), MI(`Sound: ${soundOn ? 'On' : 'Off'}`, () => { soundOn = !soundOn; renderMenu(); }), MI('Back', () => closeMenu())] };
      case 'inventory': return { title: 'Inventory', html: `<div class="kv"><div><span>Tonics</span><b>${p.flasks} / ${p.maxFlasks}</b></div><div><span>Doubloons</span><b>${PC.coin || 0}</b></div></div><div class="hint">Weapons</div>`,
        items: [...p.owned.map((id) => { const w = byId(CC.WEAPONS, id); return MI(`${esc(w.name)} <small>${w.id === p.wb.id ? 'equipped' : 'select to equip'}</small>`, () => { equip(id); renderMenu(); }); }), ...PC.inventory.filter((n) => !CC.WEAPONS.some((w) => w.name === n)).map((n) => MI(esc(n), null, 'dis'))] };
      case 'equipment': return { title: 'Equipment', html: `<div class="kv"><div><span>Body</span><b>${esc((CC.LOOK.clothes.find((c) => c[0] === PC.look.clothes) || ['', '—'])[1])}</b></div><div><span>Gift</span><b>${esc(PC.equipment.gift ? byId(CC.GIFTS, PC.equipment.gift).name : 'None')}</b></div></div><div class="hint">Right hand — pick a weapon (the rack on the island gives you all of them)</div>`,
        items: p.owned.map((id) => { const w = byId(CC.WEAPONS, id), b = weaponBuild(id); return MI(`<span>${esc(w.name)}<small>${esc(w.type)} · reach ${b.range} · ${b.prof.light.length}-hit combo${b.prof.ranged ? ' · ranged' : ''}</small></span><span class="bind">${id === p.wb.id ? 'EQUIPPED' : 'ATK ' + b.atk}</span>`, () => { equip(id); renderMenu(); }); }) };
      case 'character': { const A = PC.attributes; return { title: esc(PC.name), html: `<div class="kv">${CC.ATTRS.map((a) => `<div><span>${a.name}</span><b>${A[a.id]}</b></div>`).join('')}<div><span>HP</span><b>${Math.ceil(p.hp)} / ${p.maxHp}</b></div><div><span>Stamina</span><b>${p.maxSt}</b></div><div><span>Attack (${esc(p.wb.w.name)})</span><b>${p.wb.atk}</b></div><div><span>Defense</span><b>${p.def}</b></div><div><span>Poise</span><b>${p.poise}</b></div><div><span>Stamina regen</span><b>${p.regen}/s</b></div><div><span>Fighting style</span><b>${esc(styleDef.name)}</b></div><div><span>Weapon skill</span><b>${esc(SP.skill.name)}</b></div><div><span>Sea Fruit</span><b>NONE</b></div><div><span>Will Aura</span><b>NOT AWAKENED</b></div></div>`, items: [MI('Back', () => closeMenu())] }; }
      case 'map': return { title: 'Map', html: '<canvas id="mapc" width="180" height="120"></canvas><div class="hint">◆ you · red: enemy · gold: beacon, rack, bell</div>', items: [MI('Back', () => closeMenu())], after: drawMap };
      case 'quests': return { title: 'Quest Log', html: `<p style="font-size:18px">This blank island is for testing. Try everything here:</p>${QUESTS.map((q) => `<div style="font-size:18px;padding:3px 0;color:${done.has(q.id) ? 'var(--good)' : 'var(--txt)'}">${done.has(q.id) ? '◆' : '◇'} ${esc(q.text)}</div>`).join('')}`, items: [MI('Back', () => closeMenu())] };
      case 'controls': {
        const tab = CTABS[menu.tab], d = menu.draft, items = [];
        const tabs = CTABS.map((t, i) => `<button class="mi ${i === menu.tab ? 'on' : ''}" data-tab="${i}">${t}</button>`).join('');
        if (tab === 'Controller') {
          for (const a of IN.ACTIONS) { if (a.id === 'walk' || a.id === 'targetNext' || a.id === 'targetPrev' || ['up', 'down', 'left', 'right'].includes(a.id)) continue; const c = d[a.id].pad; items.push(MI(`<span>${esc(a.label)}${a.note ? `<small>${esc(a.note)}</small>` : ''}</span><span class="bind ${c ? '' : 'empty'}">${IN.name(c)}</span>`, () => beginCapture(a.id, 'pad'))); }
        } else {
          for (const a of IN.ACTIONS.filter((x) => x.group === tab)) { const c = d[a.id].kb, cf = IN.conflicts(d, a.id, 'kb', c); items.push(MI(`<span>${esc(a.label)}${a.note ? `<small>${esc(a.note)}</small>` : ''}${cf.length ? `<small style="color:var(--bad)">Conflicts with ${esc(cf.join(', '))}</small>` : ''}</span><span class="bind ${c ? '' : 'empty'} ${cf.length ? 'warn' : ''}">${IN.name(c)}</span>`, a.id === 'jump' ? null : () => beginCapture(a.id, 'kb'), a.id === 'jump' ? 'dis' : '')); }
        }
        items.push(MI('Apply Changes', () => { IN.save(menu.draft); toast('Controls saved.'); renderPrompts(); closeMenu(); }), MI('Cancel Changes', () => { closeMenu(); }), MI('Reset All to Default', () => { menu.draft = IN.defaults(); renderMenu(); toast('Defaults loaded — Apply to keep them.'); }),
          MI('Restore Previous Bindings', () => { const pv = IN.previous(); if (pv) { menu.draft = { ...IN.defaults(), ...pv }; renderMenu(); toast('Previous bindings loaded — Apply to keep them.'); } else toast('No previous bindings saved yet.'); }));
        const fixed = tab === 'Controller' ? `<div class="hint">${IN.FIXED_PAD.map(([k, v]) => `<b>${k}</b>: ${v}`).join(' · ')}</div>` : '';
        return { title: 'Controls', html: `<div class="tabs">${tabs}</div>${fixed}`, items, foot: `<div class="hint">${IN.device === 'pad' ? 'LB / RB' : 'Q / E or ← →'}: change tab · Enter / A: rebind · Esc / B: back. Wheel Up/Down are shared on purpose: they switch target while locked on, otherwise they cycle weapons.</div>` };
      }
    }
    return { title: '', items: [] };
  }
  function renderMenu() {
    const m = menuItems(); $('#mtitle').innerHTML = m.title; mbody.innerHTML = m.html || '';
    const list = el('div'); m.items.forEach((it, i) => { const b = el('button', 'mi ' + it.cls + (i === menu.cur ? ' cur' : ''), it.html); b.onclick = () => { menu.cur = i; if (it.fn) it.fn(); }; b.onmousemove = () => { if (menu.cur === i) return; menu.cur = i; [...list.children].forEach((c, j) => c.classList.toggle('cur', j === i)); }; list.appendChild(b); });
    mbody.appendChild(list); if (m.foot) mbody.appendChild(el('div', null, m.foot));
    mbody.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { menu.tab = +b.dataset.tab; menu.cur = 0; renderMenu(); }));
    menu.count = m.items.length; menu.items = m.items;
    const c = list.children[menu.cur]; if (c) c.scrollIntoView({ block: 'nearest' });
    if (m.after) m.after();
  }
  function drawMap() {
    const c = $('#mapc'); if (!c) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(ground, 0, 0, WW, WH, 0, 0, 180, 120);
    const S = 180 / WW; const dot = (px, py, col, s = 3) => { x.fillStyle = col; x.fillRect(Math.round(px * S - s / 2), Math.round(py * S - s / 2), s, s); };
    props.forEach((pr) => dot(pr.x, pr.y, '#d2a94e')); enemies.filter((e) => e.alive).forEach((e) => dot(e.x, e.y, '#e03a2a')); dot(player.x, player.y, '#ffffff', 4);
  }
  function beginCapture(id, slot) {
    menu.captureFor = { id, slot }; menu.pending = null;
    const a = IN.ACTIONS.find((q) => q.id === id);
    $('#capture').classList.add('on'); $('#ctitle').textContent = slot === 'pad' ? 'PRESS ANY BUTTON TO ASSIGN' : 'PRESS ANY KEY TO ASSIGN'; $('#cfor').textContent = a.label; $('#cwarn').textContent = '';
    const listen = () => IN.capture((code) => {
      if (code === 'Backspace') return endCapture();
      if (code === 'Delete') { menu.draft[id][slot] = ''; return endCapture(); }
      const isPad = code.startsWith('Pad'), isNav = code.startsWith('LS') || code.startsWith('RS');
      if (isNav || (slot === 'pad') !== isPad) { $('#cwarn').textContent = slot === 'pad' ? 'Use a controller button here (keyboard binds are in the other tabs).' : 'Use a key or mouse button here (controller binds are in the Controller tab).'; return listen(); }
      const cf = IN.conflicts(menu.draft, id, slot, code);
      if (cf.length && !(menu.pending && menu.pending === code)) { menu.pending = code; $('#cwarn').textContent = `${IN.name(code)} is already used by ${cf.join(', ')}. Press it again to assign anyway (the other action loses it), or press a different key.`; return listen(); }
      if (cf.length) for (const other of IN.ACTIONS) if (other.id !== id && menu.draft[other.id][slot] === code && other.id !== a.share) menu.draft[other.id][slot] = '';
      menu.draft[id][slot] = code; endCapture();
    });
    listen();
  }
  function endCapture() { IN.cancelCapture(); menu.captureFor = null; $('#capture').classList.remove('on'); renderMenu(); swallow = true; }
  let swallow = false;
  function menuInput() {
    if (menu.captureFor) return;
    if (swallow) { swallow = false; return; }
    const n = IN.nav();
    if (n.up || n.down) { menu.cur = (((menu.cur + n.down - n.up) % menu.count) + menu.count) % menu.count; renderMenu(); }
    if (menu.open === 'controls' && (n.left || n.right || n.tabL || n.tabR)) { menu.tab = (((menu.tab + n.right + n.tabR - n.left - n.tabL) % CTABS.length) + CTABS.length) % CTABS.length; menu.cur = 0; renderMenu(); }
    if (n.ok) { const it = menu.items[menu.cur]; if (it && it.fn) it.fn(); }
    else if (n.back || (menu.open !== 'controls' && IN.pressed('pause') && menu.open === 'pause')) closeMenu();
    else for (const k of ['inventory', 'character', 'equipment', 'map', 'quests']) if (IN.pressed(k) && menu.open === k && !menu.stack.length) closeMenu();
  }

  // =============== LOOP ===============
  let last = performance.now(), acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    IN.poll();
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (menu.open) menuInput();
    else {
      if (IN.pressed('pause')) openMenu('pause');
      else for (const k of ['inventory', 'character', 'equipment', 'map', 'quests']) if (IN.pressed(k)) { openMenu(k); break; }
    }
    if (!menu.open) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        if (hitStop > 0) { hitStop -= STEP; continue; }
        updatePlayer(STEP);
        for (const e of enemies) updateEnemy(e, STEP);
        dummy.flash = Math.max(0, dummy.flash - STEP); dummy.shake = Math.max(0, dummy.shake - STEP);
        updateProjectiles(STEP);
        for (const q of particles) { q.t += STEP; q.x += q.vx * STEP; q.y += q.vy * STEP; q.vy += 120 * STEP; }
        for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
        for (const f of floaters) f.t += STEP; for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > 1.1) floaters.splice(i, 1);
        shake = Math.max(0, shake - STEP * 12);
        IN.endFrame(); // edges are consumed by the first fixed step
      }
    } else { acc = 0; IN.endFrame(); }
    render(now); renderHUD();
    requestAnimationFrame(frame);
  }
  renderEquip(); renderPrompts(); renderQuest();
  if (PC.missing) toast('No saved pirate found — playing a test character. Create one in the character menu.');
  else toast(`Welcome to the test island, ${PC.name}. ${IN.device === 'pad' ? 'Menu' : 'Esc'} opens the menu.`);
  requestAnimationFrame(frame);
  window.__game = { player, enemies, dummy, CFG, INPUT: IN, menu, openMenu, spawnBrute, hitPlayer, done, equip, targets };
}
