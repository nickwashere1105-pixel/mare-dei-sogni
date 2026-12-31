// Mare dei Sogni — character progression: levels, attributes, derived-stat formulas.
// All balancing lives in CONFIG. Nothing here touches the game directly: game.js asks PROG for numbers.
'use strict';
window.PROG = (() => {
  const CONFIG = {
    startLevel: 1,
    attrMax: 60,               // hard cap per attribute
    levelMax: 100,             // no level can be bought past this
    levelAnywhere: true,       // test island: Level Up also opens from the Character screen (later: only at rest points / trainers)
    // cost of buying the next level when you are level L:  base + linear·(L-1) + quad·(L-1)²  (rounded to 5)
    // Nick 2026-12-31: much harder than before (it was 50/14/0.9, and quest 1 alone paid for level 17). Now quest 1 ends around level 4
    cost: { base: 1000, linear: 200, quad: 4 },
    oldCost: { base: 50, linear: 14, quad: 0.9 }, // what levels cost before, to give the Berry back once (fairReset)
    questReward: 40,           // Berry per finished test-island quest
    // soft caps: each attribute point is worth less after each threshold. [upToValue, gainPerPoint]
    curves: {
      hp:       { base: 300, from: { vit: [[20, 24], [40, 14], [60, 6]] } },
      stamina:  { base: 70,  from: { end: [[20, 4], [40, 2.5], [60, 1]] } },
      regen:    { base: 30,  from: { end: [[20, 1.2], [40, 0.6], [60, 0.2]] } },
      maxLoad:  { base: 20,  from: { end: [[20, 1.5], [40, 1], [60, 0.5]], str: [[20, 0.6], [40, 0.4], [60, 0.2]] } },
      defense:  { base: 30,  from: { vit: [[20, 1.5], [40, 1], [60, 0.5]], str: [[20, 1], [40, 0.6], [60, 0.3]], end: [[20, 0.5], [40, 0.3], [60, 0.1]] } },
      poise:    { base: 5,   from: { str: [[20, 0.6], [40, 0.35], [60, 0.15]], end: [[20, 0.4], [40, 0.2], [60, 0.1]], wil: [[20, 0.3], [40, 0.2], [60, 0.1]] } },
      // weapon scaling: "effective" attribute value used by weapon damage (full value to 20, then less)
      scaling:  { base: 0,   from: { self: [[20, 1], [40, 0.6], [60, 0.25]] } },
    },
    // secondary effects, linear above the base value of 8, each with a cap
    perks: {
      heavyDmg:     { attr: 'str', per: 0.008, max: 0.3, label: 'Heavy attack damage' },        // + fraction
      lightStam:    { attr: 'dex', per: 0.008, max: 0.25, label: 'Light attack stamina cost' },  // − fraction
      dodgeStam:    { attr: 'dex', per: 0.005, max: 0.15, label: 'Roll stamina cost' },          // − fraction
      skillDmg:     { attr: 'tec', per: 0.015, max: 0.5, label: 'Weapon skill damage' },         // + fraction
      critDmg:      { attr: 'tec', per: 0.03, max: 1.2, label: 'Critical (riposte) damage' },    // + to the multiplier
      poisonRes:    { attr: 'wil', per: 0.015, max: 0.6, label: 'Poison resistance' },           // fraction
      composure:    { attr: 'wil', per: 0.01, max: 0.3, label: 'Guard stamina cost' },           // − fraction when blocking
      staggerRes:   { attr: 'wil', per: 0.04, max: 1.5, label: 'Stagger resistance' },           // + to the stagger threshold
      regenTec:     { attr: 'tec', per: 0.004, max: 0.12, label: 'Stamina recovery' },           // + fraction
      // second jobs (Stage D). None of them counts in the Admiral's fight
      stagDealt:    { attr: 'str', per: 0.005, max: 0.25, label: 'Stagger dealt' },               // + fraction
      recover:      { attr: 'dex', per: 0.003, max: 0.12, label: 'Recovery after attacks and reloads' }, // − fraction of the time
      fruitCd:      { attr: 'tec', per: 0.0025, max: 0.12, label: 'Devil Fruit cooldowns' },      // − fraction
      kingDmg:      { attr: 'wil', per: 0.015, max: 0.78, label: "Conqueror's burst" },           // + fraction
      hardTime:     { attr: 'wil', per: 0.05, max: 2.6, label: 'Hardening time' },                // + seconds
    },
    // race body multipliers (applied in the stat formula, never stored, so they can't stack on load)
    raceMul: { seer: { hp: 0.95 }, cloud: { poise: 0.9 }, tide: { poise: 1.05 }, titan: { hp: 1.1, poise: 1.25 }, oni: { poise: 1.2 }, seraphim: { hp: 0.92 } },
    styleAdd: { heavy: { poise: 6 }, guardd: { poise: 4 } },
    critBase: 2.5,             // riposte multiplier before Technique
    staggerBase: 2.5,          // how much of your poise a hit must exceed (×) to stagger you
  };
  const BASE = 8;
  const ATTRS = window.CC.ATTRS;
  // what each attribute does, in plain words (shown in the menus)
  const INFO = {
    vit: { long: 'Your body\'s toughness. Raises maximum HP and a little defense.', effects: ['Max HP (+24 per point up to 20, then +14, then +6)', 'Defense'] },
    end: { long: 'Your wind and stamina. More stamina means more swings, rolls and blocks before you run dry.', effects: ['Max stamina', 'Stamina recovery', 'Equip load (carry heavier gear)', 'Poise and defense'] },
    str: { long: 'Raw physical power. Heavy weapons and fists hit harder, and you carry more.', effects: ['Damage of weapons that scale with STR', 'Heavy attack damage', 'Stagger dealt', 'Poise, defense and equip load'] },
    dex: { long: 'Speed and precision. Daggers, guns and katanas love it, and light attacks cost less stamina.', effects: ['Damage of weapons that scale with DEX', 'Light attack stamina cost', 'Roll stamina cost', 'Shorter recovery after attacks and reloads'] },
    tec: { long: 'Weapon mastery. Sharper weapon skills, deadlier ripostes and better breathing in a fight.', effects: ['Damage of weapons that scale with TEC', 'Weapon skill damage', 'Critical (riposte) damage', 'Stamina recovery', 'Shorter Devil Fruit cooldowns'] },
    wil: { long: 'Resolve and composure. Shrugs off poison and heavy blows. It also feeds Devil Fruit power. Haki is learned on its own tree: one point for every level.', effects: ["Conqueror's burst damage", 'Hardening lasts longer', 'Poison resistance', 'Stagger resistance', 'Guard stamina cost', 'Poise', 'Damage to a body of light', 'Devil Fruit damage'] },
  };
  const curve = (v, steps) => { let out = 0, prev = 0; for (const [upTo, g] of steps) { if (v <= prev) break; out += (Math.min(v, upTo) - prev) * g; prev = upTo; } return out; };
  const calc = (name, A) => { const c = CONFIG.curves[name]; let v = c.base; for (const [k, s] of Object.entries(c.from)) v += curve(A[k] || 0, s); return v; };
  const effective = (v) => curve(v, CONFIG.curves.scaling.from.self);
  const perk = (name, A) => { const p = CONFIG.perks[name]; return Math.max(0, Math.min(p.max, ((A[p.attr] || BASE) - BASE) * p.per)); };
  const price = (c, level) => { const n = level - 1; return Math.round((c.base + c.linear * n + c.quad * n * n) / 5) * 5; };
  const costFor = (level) => price(CONFIG.cost, level);
  const costRange = (fromLevel, count) => { let t = 0; for (let i = 0; i < count; i++) t += costFor(fromLevel + i); return t; };

  // creation attributes: base 8 + race + origin + background + style + points spent at creation.
  // They are stored once in the pirate (PC.attributes). We never add the bonuses again: we only add what you buy.
  function creationBreakdown(PC) {
    const CC = window.CC, by = (l, id) => l.find((x) => x.id === id) || {};
    const st = CC.STYLE_GROUPS.flatMap((g) => g.styles).find((s) => s.id === PC.style) || {};
    const src = { race: by(CC.RACES, PC.race).mods || {}, origin: by(CC.ORIGINS, PC.origin).mods || {}, background: by(CC.BACKGROUNDS, PC.background).mods || {}, style: st.mods || {} };
    const out = {};
    for (const a of ATTRS) {
      const bonus = { race: src.race[a.id] || 0, origin: src.origin[a.id] || 0, background: src.background[a.id] || 0, style: src.style[a.id] || 0 };
      const fixed = BASE + bonus.race + bonus.origin + bonus.background + bonus.style;
      const have = PC.attributes && Number.isFinite(+PC.attributes[a.id]) ? Math.round(+PC.attributes[a.id]) : fixed;
      out[a.id] = { base: BASE, ...bonus, points: Math.max(0, have - fixed), total: Math.max(1, Math.min(CONFIG.attrMax, have)) };
    }
    return out;
  }
  // progression record saved with the game: { v, bought: {vit: n, ...} }. v 2 = the dear prices; a record with v 1 was bought at the old ones. Level is always derived (never trusted from storage).
  function sanitize(rec, creation) {
    const bought = {};
    for (const a of ATTRS) { let n = rec && rec.bought ? Math.floor(+rec.bought[a.id]) : 0; if (!Number.isFinite(n) || n < 0) n = 0; bought[a.id] = Math.min(n, CONFIG.attrMax - creation[a.id].total); }
    return { v: 2, bought };
  }
  // Once, for a pirate who levelled at the old prices: down to the level their finished quests are worth, with the old price of the levels taken back.
  // The points kept are spread as the pirate had spread them. Changes rec (already sanitized) and returns { from, to, refund }, or null if nothing is too high
  const FAIR = { quest1: 4, quest2: 6 };
  function fairReset(rec, finished) {
    const from = levelOf(rec), fair = finished.quest2 ? FAIR.quest2 : finished.quest1 ? FAIR.quest1 : CONFIG.startLevel;
    if (from <= fair) return null;
    const had = { ...rec.bought }, keep = fair - CONFIG.startLevel;
    for (const a of ATTRS) rec.bought[a.id] = 0;
    for (let i = 0; i < keep; i++) { // one point at a time, to whoever is furthest behind their old share
      const next = ATTRS.filter((a) => rec.bought[a.id] < had[a.id]).sort((a, b) => had[b.id] / (rec.bought[b.id] + 1) - had[a.id] / (rec.bought[a.id] + 1))[0];
      rec.bought[next.id]++;
    }
    let refund = 0; for (let l = fair; l < from; l++) refund += price(CONFIG.oldCost, l);
    return { from, to: fair, refund };
  }
  const levelOf = (rec) => CONFIG.startLevel + Object.values(rec.bought).reduce((a, b) => a + b, 0);
  const attrsOf = (creation, rec, extra = {}) => { const o = {}; for (const a of ATTRS) o[a.id] = creation[a.id].total + rec.bought[a.id] + (extra[a.id] || 0); return o; };
  // a loose "what kind of build is this" label, from the two highest attributes (no classes: just a description)
  function buildLabel(A) {
    const s = [...ATTRS].sort((a, b) => A[b.id] - A[a.id]), top = s[0].id, second = s[1].id, spread = A[s[0].id] - A[s[5].id];
    if (spread <= 4) return 'Balanced';
    const n = { vit: 'Tank', end: 'Endurance', str: 'Strength', dex: 'Dexterity', tec: 'Technique', wil: 'Willpower' };
    return A[top] - A[second] <= 2 ? `${n[top]} / ${n[second]} hybrid` : `${n[top]} build`;
  }
  return { CONFIG, INFO, BASE, ATTRS, curve, calc, effective, perk, costFor, costRange, creationBreakdown, sanitize, fairReset, levelOf, attrsOf, buildLabel };
})();
