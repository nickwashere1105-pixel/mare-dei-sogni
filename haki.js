// Mare dei Sogni — the Haki skill tree: every skill, what it costs and what it gives. All numbers to balance are here.
// One point for each level after the first. The whole tree costs far more than the 99 points a pirate ever gets, so every pirate picks a build.
// The game only ever asks HAKITREE.stats(rec) for the sum of what was learned. rec = { skill id: rank }, saved with the pirate.
'use strict';
window.HAKITREE = (() => {
  const BRANCHES = [
    { id: 'obs', name: 'Observation', jp: 'Kenbunshoku', color: '#4fc3e8', paths: ['Evasion', 'Insight'] },
    { id: 'arm', name: 'Armament', jp: 'Busoshoku', color: '#a98aff', paths: ['Strike', 'Guard'] },
    { id: 'king', name: 'Conqueror’s', jp: 'Haoshoku', color: '#ff5a72', paths: ['Reach', 'Dominion'] },
  ];
  // [id, name, ranks, cost per rank, what one rank does, what it adds to stats (per rank)]
  const R = (id, name, ranks, cost, text, fx, big) => ({ id, name, ranks, cost, text, fx, big: !!big });
  const TREE = {
    obs: {
      root: R('sense', 'Sense', 1, 1, 'You see an enemy’s blow before it lands: its reach lights up red.', { sense: 1 }, true),
      paths: [
        [R('step', 'Light Step', 5, 1, 'The safe moment of a roll lasts a little longer.', { iframes: 0.012 }),
          R('breath', 'Calm Breath', 5, 1, 'A roll costs 4% less stamina.', { dodgeStam: 0.04 }),
          R('flurry', 'Read the Flurry', 1, 4, 'Against the Admiral, part of a fast flurry misses you by itself.', { flurry: 1 }, true),
          R('counter', 'Opening', 3, 2, 'After a dodge or a parry, your counter stays ready 0.15s longer and hits 15% harder.', { counter: 0.15, counterDmg: 0.15 }),
          R('future', 'Future Sight', 1, 8, 'Once every 20 seconds, a hit that would land simply misses.', { future: 20 }, true)],
        [R('far', 'Far Sense', 3, 1, 'You read enemies from further away.', { sight: 60 }),
          R('gap', 'Find the Gap', 5, 1, '4% more damage to an enemy that is winding up a blow.', { punish: 0.04 }),
          R('edge', 'Read the Blade', 1, 4, 'The moment to parry is longer.', { parry: 0.05 }, true),
          R('vital', 'Weak Point', 3, 2, 'Hits on a parried enemy do more damage (+0.15×).', { riposte: 0.15 }),
          R('truth', 'See the Truth', 1, 8, 'You tell the real one from its copies at any distance, and read flurries better.', { truth: 1 }, true)],
      ],
    },
    arm: {
      root: R('hard', 'Hardening', 1, 3, 'Black arms: +25% damage, enemy defense ignored, a body of light can be hit. 10s, every 30s.', { arm: 1 }, true),
      paths: [
        [R('iron', 'Iron Strikes', 5, 1, '3% more damage while hardened.', { hardDmg: 0.03 }),
          R('crush', 'Heavy Coat', 5, 1, '6% more stagger while hardened.', { hardStag: 0.06 }),
          R('emit', 'Emission', 1, 4, 'While hardened your blows throw enemies much further.', { push: 0.5 }, true),
          R('flow', 'Flowing Haki', 3, 2, 'While hardened, attacks cost 6% less stamina.', { flow: 0.06 }),
          R('inner', 'Internal Destruction', 1, 8, 'While hardened, heavy blows go straight through a raised guard.', { inner: 1 }, true)],
        [R('skin', 'Tough Skin', 5, 1, '3% less damage taken while hardened.', { tough: 0.03 }),
          R('long', 'Long Coating', 5, 1, 'Hardening lasts 1.2s longer.', { long: 1.2 }),
          R('wall', 'Iron Guard', 1, 4, 'While hardened, blocking costs half the stamina.', { wall: 1 }, true),
          R('again', 'Quick Coating', 3, 2, 'Hardening is ready again 3s sooner.', { rest: 3 }),
          R('body', 'Full Body', 1, 8, 'While hardened, hits no longer interrupt your attacks, except the very heaviest.', { fullbody: 1 }, true)],
      ],
    },
    king: {
      root: R('king', 'Supreme King', 1, 8, 'Your will bursts out: weak foes are all but knocked out, the strong are shaken. Its damage grows 1% with every level. A boss only once per fight.', { king: 1 }, true),
      paths: [
        [R('wide', 'Wider Will', 5, 1, 'The burst reaches further.', { radius: 14 }),
          R('dread', 'Dread', 5, 1, 'Whoever survives the burst is slowed for 1s more.', { dread: 1 }),
          R('over', 'Overwhelm', 1, 4, 'The burst knocks weak foes out completely.', { over: 1 }, true),
          R('will', 'Restless Will', 3, 2, 'The burst is ready again 4s sooner.', { kingRest: 4 }),
          R('hold', 'Unbroken Will', 1, 8, 'The burst no longer ends your Hardening.', { keep: 1 }, true)],
        [R('force', 'Iron Will', 5, 1, 'The burst does 15% more damage.', { power: 0.15 }),
          R('presence', 'Presence', 5, 1, '1% more damage, always.', { dmg: 0.01 }),
          R('shake', 'Shake the Strong', 1, 4, 'The burst leaves a boss reeling much longer.', { shake: 1 }, true),
          R('vigor', 'King’s Vigor', 3, 2, '+8 maximum stamina.', { vigor: 8 }),
          R('coat', 'Advanced Coating', 1, 8, 'Every close blow is coated in the King’s black lightning: +15% damage.', { coat: 0.15 }, true)],
      ],
    },
  };
  const NODES = {};
  for (const b of BRANCHES) {
    const T = TREE[b.id], add = (n, need, path, depth) => { NODES[n.id] = Object.assign(n, { branch: b.id, need, path, depth }); };
    add(T.root, null, -1, 0);
    // a skill opens once the one below it on the same path has at least one rank. The last one also asks for points in its branch
    T.paths.forEach((P, k) => P.forEach((n, i) => add(n, i ? P[i - 1].id : T.root.id, k, i + 1)));
    for (const P of T.paths) P[P.length - 1].spent = 18;
  }
  const MAX_POINTS = 99, pointsAt = (level) => Math.max(0, Math.min(MAX_POINTS, level - 1));
  const rankOf = (rec, id) => rec[id] || 0;
  const spentIn = (rec, branch) => Object.values(NODES).reduce((a, n) => a + (!branch || n.branch === branch ? rankOf(rec, n.id) * n.cost : 0), 0);
  // why one more rank can't be learned now ('' = it can)
  function why(rec, level, id) {
    const n = NODES[id];
    if (!n) return 'Unknown skill';
    if (rankOf(rec, id) >= n.ranks) return 'Learned';
    if (n.need && !rankOf(rec, n.need)) return `Learn ${NODES[n.need].name} first`;
    if (n.spent && spentIn(rec, n.branch) < n.spent) return `Needs ${n.spent} points in this Haki (you have ${spentIn(rec, n.branch)})`;
    if (pointsAt(level) - spentIn(rec) < n.cost) return 'Not enough points';
    return '';
  }
  function learn(rec, level, id) { const w = why(rec, level, id); if (!w) rec[id] = rankOf(rec, id) + 1; return w; }
  // a save is never trusted: whatever can't be learned in order with the points of this level is left out
  function sanitize(saved, level) {
    const out = {};
    if (!saved || typeof saved !== 'object') return out;
    if (window.MDSGATE && window.MDSGATE.isolated) { for (const n of Object.values(NODES)) { const r = Math.min(n.ranks, Math.floor(+saved[n.id]) || 0); if (r > 0) out[n.id] = r; } return out; }
    for (let pass = 0; pass < 8; pass++) for (const n of Object.values(NODES)) while (rankOf(out, n.id) < Math.min(n.ranks, Math.floor(+saved[n.id]) || 0) && !why(out, level, n.id)) out[n.id] = rankOf(out, n.id) + 1;
    return out;
  }
  const EMPTY = { sense: 0, iframes: 0, dodgeStam: 0, flurry: 0, counter: 0, counterDmg: 0, future: 0, sight: 0, punish: 0, parry: 0, riposte: 0, truth: 0, arm: 0, hardDmg: 0, hardStag: 0, push: 0, flow: 0, inner: 0, tough: 0, long: 0, wall: 0, rest: 0, fullbody: 0, king: 0, radius: 0, dread: 0, over: 0, kingRest: 0, keep: 0, power: 0, dmg: 0, shake: 0, vigor: 0, coat: 0 };
  function stats(rec) {
    const s = { ...EMPTY };
    for (const id in rec) { const n = NODES[id]; if (n) for (const k in n.fx) s[k] += n.fx[k] * rec[id]; }
    return s;
  }
  // the name of what has awakened, for the character sheet
  function name(rec) {
    const s = stats(rec), L = [s.sense && 'Observation', s.arm && 'Armament', s.king && 'Supreme King'].filter(Boolean);
    return L.length ? L.join(', ') : 'Asleep';
  }
  return { BRANCHES, TREE, NODES, MAX_POINTS, pointsAt, spentIn, why, learn, sanitize, stats, name };
})();
