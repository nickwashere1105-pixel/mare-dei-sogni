// Mare dei Sogni: the fruit registry. A new Devil Fruit lives in its own file (fruit-<id>.js): its numbers, moves, rules, pictures, sounds and messages.
// That file calls FRUITKIT.add once; game.js asks here at the few places where a fruit may have something of its own. A fruit with no kit changes nothing.
// What every hook gets and may return is written down in docs/fruits/STANDARD.md
'use strict';
window.FRUITKIT = (() => {
  // the number a friend is told for each fruit. Never reuse or change one
  const CODES = { bara: 1, gomu: 2, neko: 3, gura: 4, seiryu: 5, ope: 6, jiki: 7, hana: 8, zushi: 9, mochi: 10, hie: 11, nikyu: 12, ito: 13, doku: 14, magu: 15, ya: 17, bakotsu: 18, abyss: 19, tori: 20 };
  const BY_CODE = Object.fromEntries(Object.entries(CODES).map(([id, n]) => [n, id]));
  // STATUS = what a fruit can leave on an enemy, by name · RUN = the moves that run by themselves, by clip
  const KITS = {}, LIST = [], STATUS = {}, RUN = {};
  const FOR_BOSS = .55, AGAIN = 3; // strong enemies are held this share of the time · after a hold nobody can be held again for so many seconds

  // one ability, written like the ones in combat-data.js. x.parts = it runs by itself (kit.run), otherwise shot / zone / range / radius work as for every fruit
  const move = (name, info, cast, dmg, [wu, act, rec], stam, stag, cd, x = {}) => ({ name, info, cast, look: 'parts2', dmg, wu, act, rec, stam, stag, cd, ...x });

  function add(kit) {
    const id = kit.id; if (!CODES[id]) throw new Error('A fruit without a number: ' + id); if (KITS[id]) throw new Error('Added twice: ' + id);
    KITS[id] = kit; LIST.push(kit); const F = window.COMBAT.FRUITS;
    if (kit.fruit) F[id] = { awakening: null, moves: [], ...kit.fruit, id };
    else if (kit.moves) F[id] = { ...F[id], moves: [...F[id].moves, ...kit.moves] }; // more moves for a fruit that exists
    if (window.ANIMS) Object.assign(window.ANIMS.CASTS, kit.casts);
    if (window.PX) Object.assign(window.PX.ICONS, kit.icons);
    Object.assign(STATUS, kit.status);
    for (const clip in kit.run) RUN[clip] = { tick: kit.run[clip] };
  }

  const of = (p) => (p && p.fruit && KITS[p.fruit]) || null;
  // the kit of this pirate has this hook: call it, otherwise say nothing
  const ask = (p, hook, ...a) => { const K = of(p); return K && K[hook] ? K[hook](...a) : undefined; };
  // every kit that has this hook, whoever's fruit it is: what stays in the world, what friends left behind
  const each = (hook, ...a) => { for (const K of LIST) if (K[hook]) K[hook](...a); };

  // ---------- the body ----------
  // its own way of fighting is on (as for Gura: yes, until the technique key puts the weapon in your hand)
  const armed = (p, me) => { const K = of(p); if (!K || !K.attack) return false; return p === me ? p.claw !== 0 : !!p.claws; };
  const stat = (k, p) => { const v = ask(p, 'stat', k, p); return v === undefined ? 1 : v; };

  // ---------- what a fruit leaves on enemies ----------
  // st.k = the name of a status · st.time = seconds · st.v = a number of its own
  function mark(t, st, by) {
    const S = st && STATUS[st.k]; if (!S) return false; const strong = !t.def.weak, hold = !!S.hold;
    if (hold && t.holdCd > 0) return false;
    const time = Math.min(S.max || 6, st.time || 1) * (strong ? S.boss ?? FOR_BOSS : 1); if (!(time > 0)) return false;
    const M = t.marks || (t.marks = {}), old = M[st.k]; M[st.k] = { t: Math.max(time, old ? old.t : 0), v: st.v ?? 0, by };
    if (hold) { t.state = 'stagger'; t.t = 0; t.atk = null; t.stunFor = time; t.holdT = time; t.holdCd = time + AGAIN; }
    return true;
  }
  // every step, on the machine that runs the enemies and on the others (run = false there)
  function marksTick(e, dt, run, W) {
    if (e.holdT > 0) e.holdT = Math.max(0, e.holdT - dt); if (e.holdCd > 0) e.holdCd = Math.max(0, e.holdCd - dt);
    const M = e.marks; if (!M) return;
    for (const k in M) { const m = M[k], S = STATUS[k]; m.t -= dt; if (run && S.tick && e.alive) S.tick(W, e, dt, m); if (m.t <= 0 || !e.alive) delete M[k]; }
    for (const k in M) return; e.marks = null;
  }
  const onLight = (k) => !!(STATUS[k] && STATUS[k].light); // does this status hold on to the Admiral's body of light?
  const snuffed = (e) => { const M = e.marks; if (M) for (const k in M) if (STATUS[k].snuff) return true; return false; }; // is their power shut down? (a body of light turns solid)
  const status = (set) => Object.assign(STATUS, set); // kinds of status that come from elsewhere (a weapon)
  const slowOf = (e) => { let v = 1; const M = e.marks; if (M) for (const k in M) v = Math.min(v, STATUS[k].slow ?? 1); return v; };
  const tintOf = (e) => { const M = e.marks; if (M) for (const k in M) if (STATUS[k].tint) return STATUS[k].tint; return null; };
  // how a status changes the shape of the body it is on: { sx, sy, lift, rot }, as drawChar takes them
  const shapeOf = (e, now) => { const M = e.marks; let q = null; if (M) for (const k in M) if (STATUS[k].shape) q = Object.assign(q || {}, STATUS[k].shape(e, now, M[k])); return q; };
  const drawMarks = (g, e, now) => { const M = e.marks; if (M) for (const k in M) if (STATUS[k].draw) STATUS[k].draw(g, e, now, M[k]); };
  const packMarks = (e) => { const M = e.marks; if (!M) return 0; return Object.keys(M).map((k) => [k, Math.round(M[k].t * 100) / 100, M[k].v]); };
  const readMarks = (e, L, num) => { let M = null; if (Array.isArray(L)) for (const q of L.slice(0, 8)) if (Array.isArray(q) && Object.hasOwn(STATUS, q[0])) (M || (M = {}))[q[0]] = { t: num(q[1], 0, 9), v: num(q[2], -1e6, 1e6), by: 0 }; e.marks = M; };
  // what travels with a hit · what a light body (the Admiral) takes of it: it cannot be held, it loses posture instead
  const cleanSt = (q, o, num) => { if (Object.hasOwn(STATUS, q.k)) { o.k = q.k; o.v = num(q.v, -1e6, 1e6); } return o; };
  const forFigure = (st) => (st && st.k && STATUS[st.k] && STATUS[st.k].hold && !st.stun ? { ...st, stun: st.time || 1 } : st);

  return {
    CODES, move, add, of, ask, each, armed, stat, onLight, snuffed, status, mark, marksTick, slowOf, tintOf, shapeOf, drawMarks, packMarks, readMarks, cleanSt, forFigure,
    code: (id) => CODES[id] || 0, byCode: (n) => BY_CODE[n] || null, mover: (clip) => RUN[clip] || null, has: (id) => !!KITS[id],
    get ids() { return LIST.map((K) => K.id); },
  };
})();
