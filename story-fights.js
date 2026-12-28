// The fights of the story. The enemies are the game's ordinary outlaws with other numbers, and the one who keeps the enemies of the place (game.js, keeps())
// brings them in: they travel to friends like any other enemy. A fight is over when all of them are down. Leaving, resting or a friend taking over never gets it stuck.
// FIGHTS in story-data.js: { place, at: [tile x, y], who: [kinds by size of crew], flag, pay, need: flags before a side fight can start, near: tiles }
'use strict';
window.STORYFIGHTS = (() => {
  const C = window.COMBAT, TS = 16;
  if (C && !C.ENEMIES.st_cut) {
    const like = (base, o) => ({ ...C.ENEMIES[base], story: true, bounty: 0, ...o, sprite: { ...C.ENEMIES[base].sprite, ...(o.sprite || {}), look: { ...C.ENEMIES[base].sprite.look, ...(o.look || {}) } } });
    Object.assign(C.ENEMIES, {
      st_cut: like('rogue', { name: 'Pirate', hp: 170, dmg: 28, evade: { cd: 3.4, see: 46, v: 400, t: .14 } }),
      st_heavy: like('thug', { name: 'Big Pirate', hp: 330, dmg: 46, loot: 'rogue', windup: .82, recover: .95 }),
      st_gun: like('rogue', { name: 'Pirate Gunner', hp: 130, dmg: 24, gun: 190, attackRange: 190, arc: 9, windup: .85, active: .1, recover: .7, cooldown: 2.4, speed: 56, sprite: { weapon: 'pistol', anim: 'shoot' }, look: { hair: 'ponytail', hairColor: 3, clothHex: '#3f6a5a', acc: 'wide' } }),
      st_thief: like('scamp', { name: 'Thief', hp: 110, dmg: 18, poison: 0, loot: 'rogue', speed: 74 }),
    });
    C.FOE.kinds.push('st_cut', 'st_heavy', 'st_gun', 'st_thief');
  }
  const RING = [[0, 0], [-46, 18], [44, -20], [-20, -40], [30, 38], [-60, -14], [64, 12]];
  let cur = null; // the fight of this place, as far as I run it: { id, spawned }
  const all = () => window.STORY_DATA.FIGHTS;
  // which fight of this place is waiting to be fought
  function wanted(S, here) {
    const st = window.STORYCORE.step(S);
    for (const [id, F] of Object.entries(all())) {
      if (F.place !== here) continue;
      if (st && st.fight === id) return id;
      if (F.need && F.need.every((f) => S.flags[f]) && !S.flags[F.flag]) return id;
    }
    return null;
  }
  function tick(H, S, won) {
    const here = H.place(), id = S.on ? wanted(S, here) : null;
    if (!id) { cur = null; return; }
    if (!cur || cur.id !== id) cur = { id, spawned: false, sent: 0 };
    if (!H.keeps()) { cur.spawned = false; return; }
    const F = all()[id], mine = H.enemies.filter((e) => e.def.story), now = performance.now();
    if (!mine.length) {
      cur.spawned = false; const x = F.at[0] * TS + 8, y = F.at[1] * TS + 8, crew = H.crew().filter((c) => c.place === here);
      if (!crew.some((c) => Math.hypot(c.x - x, c.y - y) < (F.near || 13) * TS)) return;
      const L = F.who[Math.max(0, Math.min(F.who.length - 1, H.crew().length - 1))].slice();
      // every other way in that was opened takes one of them away: a blade first, then the gunner. The big one always stays
      for (const f of F.less || []) if (S.flags[f] && L.length > 1) { let i = L.lastIndexOf('st_cut'); if (i < 0) i = L.lastIndexOf('st_gun'); if (i >= 0) L.splice(i, 1); }
      L.forEach((kind, i) => { const q = window.PLACES.settle(window.GAME.place(), x + RING[i][0], y + RING[i][1], 8) || { x, y }; H.spawn(kind, q.x, q.y); });
      cur.spawned = true;
    } else {
      cur.spawned = true;
      if (mine.every((e) => !e.alive) && now - cur.sent > 1500) { cur.sent = now; won(id); }
    }
  }
  // what you see of a gunner before and as they fire: the line they aim along, then the shot
  function lines(ctx, H, VW, VH) {
    const V = H.view(), k = VW / V.w;
    for (const e of H.enemies) {
      if (!e.alive || !e.def.gun || !e.atk || (e.state !== 'windup' && e.state !== 'attack')) continue;
      const fire = e.state === 'attack', a = e.face, x = e.x - V.x, y = e.y - V.y - 20; let len = 12;
      while (len < e.atk.reach && window.PLACES.clear(window.GAME.place(), e.x, e.y, e.x + Math.cos(a) * len, e.y + Math.sin(a) * len)) len += 8;
      const p = Math.min(1, e.t / e.atk.wu);
      for (let d = 12; d < len; d += fire ? 4 : 10) { const X = Math.round((x + Math.cos(a) * d) * k / 2) * 2, Y = Math.round((y + Math.sin(a) * d * 1) * k / 2) * 2; ctx.fillStyle = fire ? (d % 8 ? '#fff6c8' : '#ffb040') : `rgba(255,70,60,${.25 + p * .6})`; ctx.fillRect(X - (fire ? 2 : 1), Y - (fire ? 2 : 1), fire ? 6 : 2, fire ? 4 : 2); }
      if (fire && !e.shotN) H.shot(); e.shotN = fire ? 1 : 0;
    }
  }
  return { tick, lines, wanted };
})();
