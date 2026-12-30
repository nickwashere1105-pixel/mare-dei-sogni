// Mare dei Sogni — what makes each weapon family and fighting style fight its own way (Stage C).
// Data only: game.js reads it. The damage of a plain blow (combat-data.js, RULES.balance) is not touched here: these are rewards for playing a family as it wants to be played.
// Nothing here applies to Devil Fruits, forms or Gears, and nothing applies while the Admiral's encounter runs. on = false puts every weapon back as before.
'use strict';
window.FAMILIES = {
  on: true,
  // weapon mastery: one rank for each family, from 1 to 5, earned by landing weapon blows. It adds no damage. Old saves start at rank 1
  // xp = landed blows needed for ranks 2 to 5 · run (rank 2) = the running attack: stag = stagger, stam = cost · stam (rank 4) = cost of every weapon attack
  // Rank 5 is the family's master move, built one family at a time
  mastery: {
    xp: [60, 180, 400, 700],
    run: { stag: 1.5, stam: 0.75 },
    stam: 0.92,
    // rank 3: a second finisher, a new move (family-moves.js). Press heavy during the last cut of the combo or within `within` seconds after it. Every family has one. A gun has no combo: it counts `after` shots, each within `gap` seconds of the last
    finisher: { katana: { move: 'katfin', within: 0.6 }, katana2: { move: 'kat2fin', within: 0.6 }, katana3: { move: 'kat3fin', within: 0.6 }, greatblade: { move: 'gbfin', within: 0.6 }, club: { move: 'clubfin', within: 0.6 }, spear: { move: 'spearfin', within: 0.6 }, staff: { move: 'stafffin', within: 0.6 }, cutlass: { move: 'cutfin', within: 0.6 }, daggers: { move: 'twinfin', within: 0.6 }, knuckles: { move: 'fistfin', within: 0.6 }, pistol: { move: 'pistolfin', within: 0.9, after: 3, gap: 2.5 }, rifle: { move: 'riflefin', within: 0.9, after: 3, gap: 3.2 }, slingshot: { move: 'slingfin', within: 0.9, after: 3, gap: 2 }, unarmed: { move: 'palmfin', within: 0.6 } },
    // rank 5: the family's master move. Press heavy again during the second finisher or within `within` seconds after it. So far the katana and two swords have one
    master: { katana: { move: 'katmaster', within: 0.6 }, katana2: { move: 'kat2master', within: 0.6 } },
    names: { katana: 'Katana', katana2: 'Two swords', katana3: 'Three swords', greatblade: 'Great swords', club: 'Clubs and hammers', spear: 'Spears', staff: 'Staffs', cutlass: 'Cutlasses', daggers: 'Twin weapons', knuckles: 'Knuckles', pistol: 'Pistols', rifle: 'Rifles', slingshot: 'Slingshot', unarmed: 'Bare hands' },
    says: { 2: 'Your running attack staggers more and costs less.', 5: { katana: 'After the Line Cut, heavy again for the Storm of Cuts.', katana2: 'After the Cross Cut, heavy again for the Crossing Waves.' }, 3: { katana: 'Finish your combo, then heavy, for the Line Cut.', katana2: 'Finish your combo, then heavy, for the Cross Cut.', katana3: 'Finish your combo, then heavy, for the Triple Wheel.', greatblade: 'Finish your combo, then heavy, for the Half Moon.', club: 'Finish your combo, then heavy, for the Ground Crack.', spear: 'Finish your combo, then heavy, for the Great Point.', staff: 'Finish your combo, then heavy, for the Long Reach.', cutlass: 'Finish your combo, then heavy, for the Rising Hook.', daggers: 'Finish your combo, then heavy, for the Darting Cut.', knuckles: 'Finish your combo, then heavy, for the Comet Blow.', pistol: 'Fire three shots in a row, then heavy, for the Spiral Shot.', rifle: 'Fire three shots in a row, then heavy, for the Rail Beam.', unarmed: 'Finish your combo, then heavy, for the Thunder Palm.', slingshot: 'Fire three shots in a row, then heavy, for the Fire Bird.' }, 4: 'Weapon attacks cost less stamina.' },
  },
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
    // cutlasses and whips: the answer to an attack. m = damage of the counter and of the attack out of a roll · back = px the counter steps back
    cutlass: { counter: { m: 1.2, back: 14 } },
    // twin weapons: more from behind. Tonfas are told apart by their class and guard cheaply instead (guard = share of the guard's stamina cost)
    daggers: { cls: { Tonfas: { guard: 0.75 }, other: { back: 1.25 } } },
    // knuckles: every `every`th light blow that lands throws the enemy
    knuckles: { launch: { every: 5, push: 3, stag: 2 } },
    // pistols: a roll loads the next shot at once
    pistol: { rollShot: true },
    // rifles: stand still for `still` seconds and the shot is aimed: it ignores part of the defence
    rifle: { aim: { still: 0.8, pierce: 0.5 } },
    // slingshot: every `every`th shot is a trick star: it stuns an ordinary enemy, or burns
    slingshot: { trick: { every: 4, stun: 0.6, burn: 8, time: 3 } },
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
    bare: { stam: 0.85, finisher: { push: 2, stag: 1.6 } }, // Pirate Brawler: cheap blows, and the last of the combo knocks them back
    boxer: { counterTime: 0.8 }, // Boxing: the blow out of a roll or a parry comes sooner (share of its time)
    bruiser: { firm: true, heavyRec: 1.1 }, // Giant Brawling: the heavy is not interrupted by a light hit, and takes longer to recover
    flow: { breaks: true }, // Ryusoken: goes through a raised guard
    counter: { parry: 0.05, m: 0.95, counterM: 1.25 }, // Kami-e: longer parry, strong counters, weaker otherwise
    guardd: { guard: 0.7 }, // Tekkai: guarding costs far less
    tidefist: { pierce: 0.35, wu: 1.1 }, // Fish-Man Karate: the water goes through armour, after a slower start
    flint: { near: { to: 70, m: 1.25 }, reload: 1.15 }, // Flintlock: one very strong close shot (to = px), slow to follow
    rifle: { far: { from: 150, m: 1.15 } }, // Marksman: more from far away (from = px)
    sling: { trickEvery: 3 }, // Sniper King: trick stars come sooner
    deadeye: { aim: { still: 1.2, m: 1.4 }, reload: 1.2 }, // Deadeye: a long aim for a weak-point shot, slow to load again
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
