// Mare dei Sogni: the level pass. One reward for every level, paid once (docs/studio/specs/level-pass.md). All the tables live here.
// A reward is a list: a number is Berry, [id, n] is an item. game.js hands them out.
'use strict';
window.LEVELPASS = (() => {
  // even levels: the fighting style's group, in turn
  const STYLE = {
    swords: [['ironingot', 3], ['stamtonic', 2], ['steelplate', 1]],
    brawl: [['leather', 3], ['bonemeat', 2], ['medkit', 2]],
    martial: [['rope', 4], ['stamtonic', 2], ['herbtea', 2]],
    kick: [['leather', 3], ['stamtonic', 2], ['grillfish', 2]],
    pole: [['plank', 4], ['medkit', 2], ['ironingot', 3]],
    ranged: [['nails', 10], ['smoke', 2], ['glass', 1]],
  };
  // odd levels: the profession, in turn
  const ROLE = {
    sword: [['ironingot', 3], ['medkit', 2], ['steelplate', 1]],
    nav: [300, ['rope', 4], ['sailcloth', 3]],
    cook: [['rice', 5], ['rawmeat', 3], ['spice', 3]],
    doc: [['medkit', 3], ['antidote', 3], ['herbtea', 2]],
    wright: [['plank', 6], ['nails', 12], ['resin', 2]],
    sniper: [['nails', 8], ['smoke', 2], ['glass', 1]],
    helm: [['rope', 5], ['pitch', 3], ['sailcloth', 3]],
    arch: [300, ['glass', 1], 400],
    music: [300, ['spice', 2], 400],
    fight: [['stamtonic', 2], ['bonemeat', 2], ['medkit', 2]],
  };
  // every tenth level. By style group at 10 and 30 (at 30 a great blade has its own), by profession at 50
  const CLOTHES = { swords: 'bandana', brawl: 'wraps', martial: 'tunic', kick: 'dockpants', pole: 'vest', ranged: 'goggles' };
  const WEAPON = { swords: 'kitetsu', brawl: 'ironfist', martial: 'ironfist', kick: 'rootboots', pole: 'kalgaraspear', ranged: 'burnbazooka' };
  const STYLE_WEAPON = { heavy: 'alvidamace' };
  const CHARM = { wright: 'tidering', helm: 'tidering', cook: 'glassbreath', doc: 'glassbreath', music: 'rattle' };
  const plates = () => [4000, ['steelplate', 4]];
  const MILESTONE = {
    10: (w) => [1000, [CLOTHES[w.group], 1]],
    20: () => [2000, ['bigmedkit', 3]],
    30: (w) => [[STYLE_WEAPON[w.style] || WEAPON[w.group], 1]],
    40: plates, 60: plates, 80: plates,
    50: (w) => [[CHARM[w.prof] || 'firefly', 1]],
    70: () => [['bubblecoat', 1]],
    90: () => [['scalecoat', 1]],
    100: () => [['coralcrown', 1], 20000],
  };
  // who = { group, style, prof }
  function at(level, who) {
    if (level < 2 || level > 100) return [];
    if (level % 10 === 0) return MILESTONE[level](who);
    const track = level % 2 ? ROLE[who.prof] || ROLE.fight : STYLE[who.group] || STYLE.brawl;
    const turn = level % 2 ? (level - 3) / 2 : level / 2 - 1 - Math.floor(level / 10); // how many of this track came before
    return [track[turn % track.length]];
  }
  // everything owed after level `paid` up to `level`, added together
  function owed(paid, level, who) {
    let coins = 0; const items = new Map();
    for (let l = Math.max(1, paid) + 1; l <= level; l++) for (const r of at(l, who)) if (typeof r === 'number') coins += r; else items.set(r[0], (items.get(r[0]) || 0) + r[1]);
    return { coins, items: [...items] };
  }
  return { STYLE, ROLE, at, owed };
})();
