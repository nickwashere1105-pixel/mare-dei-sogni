// Mare dei Sogni — what makes each weapon family and fighting style fight its own way (Stage C).
// Data only: game.js reads it. The damage of a plain blow (combat-data.js, RULES.balance) is not touched here: these are rewards for playing a family as it wants to be played.
// Nothing here applies to Devil Fruits, forms or Gears, and nothing applies while the Admiral's encounter runs. on = false puts every weapon back as before.
'use strict';
window.FAMILIES = {
  on: true,
  // a family = a weapon kind as it is held (katana = one sword)
  kinds: {
    // one katana: a parry, or a roll through a blow, sharpens the next cut. for = seconds it stays sharp · m = damage · pierce = share of the defence it ignores
    katana: { keen: { for: 4, m: 1.25, pierce: 1 } },
    // two swords: keep landing light blows on one enemy and the combo quickens. step = time saved per blow that lands after the first `from` · max = blows counted
    // for = seconds without landing before it is lost. A new enemy starts it again, so an ordinary enemy is not cut down any sooner
    katana2: { flow: { step: 0.05, from: 2, max: 5, for: 1.6 } },
    // three swords: the third cut of the combo and the heavy blow are not interrupted by a light hit. light = which cut of the combo, counted from 0
    katana3: { firm: { light: 2 } },
    // the great two-handed weapons are two families, told apart by the item's class (items.js): great swords, and clubs and hammers
    // spears, lances and tridents: strong with the point, weaker when the enemy is on top of you. from / to = share of your reach · m = damage
    spear: { tip: { from: 0.7, m: 1.15 }, close: { to: 0.45, m: 0.85 } },
    // staffs: the heavy blow sweeps the enemy back out to staff range. push = how much further it throws
    staff: { push: 1.8 },
    greatsword: {
      cls: {
        // a great blade: the heavy cleaves a crowd, each further enemy hit harder. each = damage added per enemy already cut · max = the most added
        Sword: { cleave: { each: 0.1, max: 0.3 } },
        // clubs, maces, hammers and bats: more stagger, a raised guard does not stop them, and `short` px less reach than a great blade
        other: { stag: 1.15, breaks: true, short: 3 },
      },
    },
  },
  // a fighting style, with the weapons it is made for
  styles: {
    oneblade: { parry: 0.04 }, // seconds added to the parry window
    katana: { draw: { after: 1.2, m: 1.45 } }, // Iai: the first cut after `after` seconds without attacking
    thrust: { tip: 1.08, close: 0.95 }, // Elbaph Spear: more from the point, less up close, on top of what the spear already has
    space: { push: 1.3, guard: 0.8 }, // Clima-Tact: keeps them away (push = how far they are thrown) and guards with less stamina
  },
  // the style technique on its own button while a weapon with moves of its own is in the hand. Bare-handed it stays on the weapon skill button too
  tech: { cd: 6 },
  // one small gift for a weapon whose story gives one. dmg, stag, pierce, stam (cost), tempo (time of its moves), take (damage you take),
  // hakiDmg = damage while Haki is on · hakiDrain = Haki runs out this much faster · slow = what its heavy blow leaves on the enemy
  weapons: {
    enma: { hakiDmg: 1.15, hakiDrain: 1.5, text: 'It drinks your Haki: +15% damage while Haki is on, and Haki runs out faster.' },
    kitetsu: { dmg: 1.1, take: 1.08, text: 'Cursed blade: +10% damage, but you take 8% more.' },
    shusui: { stag: 1.2, tempo: 1.04, text: 'Heavy black blade: 20% more stagger, slightly slower.' },
    habakiri: { pierce: 0.35, text: 'It cuts the heavens: ignores a third of the defence.' },
    yubashiri: { stam: 0.9, text: 'Light as running snow: attacks cost 10% less stamina.' },
    soulsolid: { slow: { slow: 0.7, time: 1.4 }, text: 'Cold of the soul: heavy attacks slow the enemy.' },
  },
};
for (const [id, P] of Object.entries(window.FAMILIES.weapons)) if (window.ITEMS.DB[id]) window.ITEMS.DB[id].passive = P.text;
